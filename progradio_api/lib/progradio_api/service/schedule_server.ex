defmodule ProgRadioApi.ScheduleServer do
  use GenServer, restart: :transient
  require Logger
  alias ProgRadioApi.TaskSupervisor

  # ----- Client Interface -----

  def start_link({topic, sub_radio_code_name} = _arg) do
    name = {:via, Registry, {ScheduleProviderRegistry, topic}}

    GenServer.start_link(
      __MODULE__,
      %{
        name: topic,
        sub_radio_code_name: sub_radio_code_name
      },
      name: name
    )
  end

  # ----- Server callbacks -----

  @impl true
  def init(state), do: {:ok, state, {:continue, :setup}}

  @impl true
  def handle_continue(:setup, state) do
    Logger.debug("Data provider - #{state.name}: starting ...")


    {:noreply, state}
  end

  @impl true
  def handle_cast({:send_current_show_to, pid}, state) do
    data = %{
      sub_radio_code_name: nil,
      show: %{
        title: "dfsd dsf sdf sdfs df ",
        start_at:	"2026-11-30T09:00:00.000000Z",
        end_at:	"2026-11-30T10:00:00.000000Z"
      }
    }

    send(pid, {:push_show, "current_show", data})

    {:noreply, state}
  end
end
