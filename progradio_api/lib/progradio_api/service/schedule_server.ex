defmodule ProgRadioApi.ScheduleServer do
  use GenServer, restart: :transient
  import Ecto.Query, only: [from: 2]
  require Logger
  alias ProgRadioApi.TaskSupervisor
  alias ProgRadioApi.Repo
  alias ProgRadioApi.{Radio, ScheduleEntry, Stream}

  # the refresh happens a bit after a show starts / ends, so that the boundary is surely passed
  @refresh_delta 2_000
  # refresh at least this often: a schedule import can change the current or next show
  @refresh_max_interval 1_800_000

  # ----- Client Interface -----

  def start_link({topic, sub_radio_code_name} = _arg) do
    name = {:via, Registry, {ScheduleProviderRegistry, topic}}

    GenServer.start_link(
      __MODULE__,
      %{
        name: topic,
        sub_radio_code_name: sub_radio_code_name,
        current_show: nil
      },
      name: name
    )
  end

  # ----- Server callbacks -----

  @impl true
  def init(state), do: {:ok, state, {:continue, :setup}}

  @impl true
  def handle_continue(
        :setup,
        %{
          name: name,
          sub_radio_code_name: sub_radio_code_name
        } =
          state
      ) do
    Logger.debug("Data provider - #{name}: starting ...")

    {show, next_change_at} = get_current_show(sub_radio_code_name)

    broadcast_show(name, show)
    schedule_refresh(next_change_at)

    {:noreply, %{state | current_show: show}}
  end

  @impl true
  def handle_info(
        :refresh,
        %{
          name: name,
          sub_radio_code_name: sub_radio_code_name,
          current_show: current_show
        } =
          state
      ) do
    {show, next_change_at} = get_current_show(sub_radio_code_name)
    schedule_refresh(next_change_at)

    if show_changed?(current_show, show) do
      broadcast_show(name, show)
    else
      Logger.debug("Data provider - #{name}: show unchanged, no broadcast")
    end

    {:noreply, %{state | current_show: show}}
  end

  @impl true
  # same payload as broadcast_show/2: phoenix only pushes maps, so nil is wrapped too
  def handle_cast({:send_current_show_to, pid}, %{current_show: current_show} = state) do
    send(pid, {:push_show, "current_show", %{show: current_show}})

    {:noreply, state}
  end

  # ----- Private -----

  # the show on air now (or nil), and when that changes: the end of the current show or the start
  # of the next one, whichever comes first (nil when the schedule has nothing coming)
  @spec get_current_show(String.t()) :: {map() | nil, DateTime.t() | nil}
  defp get_current_show(sub_radio_code_name) do
    now = DateTime.utc_now()

    entries =
      from(se in ScheduleEntry,
        join: s in Stream,
        on: s.id == se.stream_id,
        where: s.radio_stream_code_name == ^sub_radio_code_name and s.is_sub_radio == true
      )

    # on overlapping entries the show that started last is the one on air
    # the radio is joined for the hash, computed the same way as the schedule's (ProgRadioApi.Schedule)
    show =
      from([se, s] in entries,
        join: r in Radio,
        on: r.id == se.radio_id,
        where: se.date_time_start <= ^now and se.date_time_end > ^now,
        order_by: [desc: se.date_time_start],
        limit: 1,
        select: %{
          id: se.id,
          title: se.title,
          host: se.host,
          picture_url: se.picture_url,
          start_at: se.date_time_start,
          end_at: se.date_time_end,
          hash:
            fragment(
              "MD5(CONCAT(?,?,?,?))",
              r.code_name,
              se.title,
              se.date_time_start,
              s.radio_stream_code_name
            )
        }
      )
      |> Repo.one()

    next_start =
      from([se, s] in entries,
        where: se.date_time_start > ^now,
        select: min(se.date_time_start)
      )
      |> Repo.one()

    next_change_at =
      [next_start, show && show.end_at]
      |> Enum.reject(&is_nil/1)
      |> Enum.min(DateTime, fn -> nil end)

    {show, next_change_at}
  end

  # an import can delete and insert again the entries of a day: the id changes but not the show,
  # an import can also change the current show (title, end ...): broadcast it again
  @spec show_changed?(map() | nil, map() | nil) :: boolean()
  defp show_changed?(nil, nil), do: false
  defp show_changed?(nil, _show), do: true
  defp show_changed?(_current_show, nil), do: true

  defp show_changed?(current_show, show),
    do: Map.delete(current_show, :id) != Map.delete(show, :id)

  @spec broadcast_show(String.t(), map() | nil) :: :ok
  defp broadcast_show(topic, show) do
    Logger.debug("Data provider - #{topic}: broadcasting show #{inspect(show && show.title)}")

    ProgRadioApiWeb.Endpoint.broadcast!(topic, "current_show", %{show: show})
  end

  # refresh when the show changes, but no later than @refresh_max_interval
  @spec schedule_refresh(DateTime.t() | nil) :: reference()
  defp schedule_refresh(next_change_at) do
    delay =
      case next_change_at do
        nil -> @refresh_max_interval
        at -> at |> DateTime.diff(DateTime.utc_now(), :millisecond) |> max(0)
      end
      |> min(@refresh_max_interval)

    Process.send_after(self(), :refresh, delay + @refresh_delta)
  end
end
