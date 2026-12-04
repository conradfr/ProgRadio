defmodule ProgRadioApi.ScheduleManager do
  import Ecto.Query, only: [from: 2]
  require Logger

  alias ProgRadioApi.Repo

  # launch all sub_radio servers
  # note: currently adding new sub_radios (rare) need the api to be restarted or this function to be called manually
  def launch_schedule_servers() do
    sub_radio_code_names = ["nrj"]
    Enum.each(sub_radio_code_names, fn sub_radio_code_name -> join("schedule:" <> sub_radio_code_name, sub_radio_code_name) end)

    Logger.info(
      "ScheduleManager: launched #{length(sub_radio_code_names)} servers"
    )
  end

  # there's no really dynamic join like for songs but we keep the implementation for consistency

  def join(topic, sub_radio_code_name, caller_pid \\ nil) do
    # check if process already exist
    case Registry.lookup(ScheduleProviderRegistry, topic) do
      [] ->
        Logger.debug("server for sub_radio #{sub_radio_code_name} created")

        DynamicSupervisor.start_child(
          ProgRadioApi.ScheduleDynamicSupervisor,
          {ProgRadioApi.ScheduleServer,
            {topic, sub_radio_code_name}}
        )

      [{pid, _value}] ->
        Logger.debug("server for sub_radio #{sub_radio_code_name} already exists")

        if caller_pid != nil,
           do: GenServer.cast(pid, {:send_current_show_to, caller_pid})
    end
  end
end
