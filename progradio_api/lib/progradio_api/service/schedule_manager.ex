defmodule ProgRadioApi.ScheduleManager do
  import Ecto.Query, only: [from: 2]
  require Logger

  alias ProgRadioApi.Repo
  alias ProgRadioApi.{Collection, Radio, Stream}

  # in dev only the radios of this collection get a server
  @dev_collection "nationwide"

  # launch all sub_radio servers
  # note: currently adding new sub_radios (rare) need the api to be restarted or this function to be called manually
  def launch_schedule_servers() do
    sub_radio_code_names = list_sub_radio_code_names()

    Enum.each(sub_radio_code_names, fn sub_radio_code_name ->
      join("schedule:" <> sub_radio_code_name, sub_radio_code_name)
    end)

    Logger.info("ScheduleManager: launched #{length(sub_radio_code_names)} servers")
  end

  # enabled sub radios of active radios
  @spec list_sub_radio_code_names() :: [String.t()]
  defp list_sub_radio_code_names() do
    query =
      from(s in Stream,
        join: r in Radio,
        on: r.id == s.radio_id,
        where:
          s.is_sub_radio == true and s.enabled == true and r.active == true and
            not is_nil(s.radio_stream_code_name),
        distinct: true,
        select: s.radio_stream_code_name
      )

    query =
      if Application.get_env(:progradio_api, :env) == :dev do
        from([s, r] in query,
          join: c in Collection,
          on: c.id == r.collection_id,
          where: c.code_name == ^@dev_collection
        )
      else
        query
      end

    Repo.all(query)
  end

  # there's no really dynamic join like for songs but we keep the implementation for consistency

  def join(topic, sub_radio_code_name, caller_pid \\ nil) do
    # check if process already exist
    case Registry.lookup(ScheduleProviderRegistry, topic) do
      [] ->
        Logger.debug("server for sub_radio #{sub_radio_code_name} created")

        DynamicSupervisor.start_child(
          ProgRadioApi.ScheduleDynamicSupervisor,
          {ProgRadioApi.ScheduleServer, {topic, sub_radio_code_name}}
        )

      [{pid, _value}] ->
        Logger.debug("server for sub_radio #{sub_radio_code_name} already exists")

        if caller_pid != nil,
          do: GenServer.cast(pid, {:send_current_show_to, caller_pid})
    end
  end
end
