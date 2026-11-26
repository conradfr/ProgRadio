defmodule ProgRadioApi.SongProvider.Frequenceplus do
  require Logger
  alias ProgRadioApi.SongProvider

  @behaviour ProgRadioApi.SongProvider

  @url "https://www.frequenceplus.fr/testjson/onair_sidebar.php"
  @cache_ttl_seconds 10

  @default_cover "_pochette_defaut"

  @impl true
  def has_custom_refresh(_name), do: true

  @impl true
  def get_refresh(_name, nil, default_refresh), do: default_refresh

  # "remaining" is the number of seconds left for the song at "timestamp" (negative when outdated),
  # 10s added as the site does for the stream delay
  @impl true
  def get_refresh(_name, data, default_refresh) do
    try do
      end_unix = Map.get(data, "timestamp", 0) + Map.get(data, "remaining", 0)

      case end_unix - SongProvider.now_unix() do
        next_refresh when next_refresh > 0 -> (next_refresh + 10) * 1000
        _ -> default_refresh
      end
    rescue
      _ -> default_refresh
    end
  end

  @impl true
  def get_data(name, _last_data, _db_song_data) do
    try do
      SongProvider.get_json_cached(@url, @cache_ttl_seconds)
    rescue
      _ ->
        Logger.debug("Data provider - #{name}: data error rescue")
        :error
    end
  end

  @impl true
  def get_song(name, data, _last_song) do
    try do
      title = data |> Map.get("key1", "") |> to_string() |> String.trim()
      artist = data |> Map.get("key2", "") |> to_string() |> String.trim()
      cover = Map.get(data, "key3")

      if title != "" or artist != "" do
        %{
          artist: artist,
          title: title,
          cover_url:
            if(is_binary(cover) and cover != "" and not String.contains?(cover, @default_cover),
              do: cover,
              else: nil
            )
        }
      else
        nil
      end
    rescue
      _ ->
        Logger.error("Data provider - #{name}: song error rescue")
        :error
    end
  end
end
