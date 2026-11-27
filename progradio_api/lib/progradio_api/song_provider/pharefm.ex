defmodule ProgRadioApi.SongProvider.Pharefm do
  require Logger
  alias ProgRadioApi.SongProvider

  # 5mn
  @minutes_max 300

  @stream_ids %{
    "pharefm_national" => "pharefm",
    "pharefm_grenoble" => "pharefm",
    "pharefm_mulhouse" => "pharefm",
    "pharefm_montauban" => "pharefm",
    "pharefm_lyon" => "pharefm",
    "pharefm_nordalsace" => "pharefm",
    "pharefm_worship" => "worship",
    "pharefm_louange" => "louange",
    "pharefm_event" => "event",
  }

  def has_custom_refresh(_name), do: false

  def get_refresh(_name, _data, _default_refresh), do: nil

  def get_data(name, _last_data, _db_song_data) do
    id =
      name
      |> SongProvider.get_stream_code_name_from_channel()
      |> SongProvider.get_id_from_list(@stream_ids)

    now_unix = SongProvider.now_unix()
    full_url = "https://pharefm.com/api/v2/history-#{id}.json?cachebust=#{now_unix}"

    try do
      full_url
      |> SongProvider.get_json_with_fetcher()
      |> Enum.find(nil, fn e ->
        try do
          # starttime is Paris local time without offset, e.g. "2026-11-27 11:32:48"
          time_start =
            e
            |> Map.get("starttime")
            |> NaiveDateTime.from_iso8601!()
            |> DateTime.from_naive!("Europe/Paris")

          time_start_iso = DateTime.to_unix(time_start)

          # We don't have the end time so we put a time limit to check against
          time_end = time_start_iso + @minutes_max
          now_unix >= time_start_iso and now_unix <= time_end
        rescue
          _ -> false
        end
      end)
    rescue
      _ -> :error
    end
  end

  def get_song(name, data, _last_song) do
    try do
      %{
        artist: Map.get(data, "artist") |> SongProvider.recase(),
        title: Map.get(data, "title"),
        cover_url: Map.get(data, "coverUrl")
      }
    rescue
      _ ->
        Logger.error("Data provider - #{name}: song error rescue")
        :error
    end
  end
end
