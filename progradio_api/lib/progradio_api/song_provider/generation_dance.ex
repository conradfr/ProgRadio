defmodule ProgRadioApi.SongProvider.GenerationDance do
  require Logger
  alias ProgRadioApi.SongProvider

  @behaviour ProgRadioApi.SongProvider

  @impl true
  def has_custom_refresh(_name), do: false

  @impl true
  def get_refresh(_name, nil, default_refresh), do: default_refresh

  @impl true
  def get_data(name, _last_data, _db_song_data) do
    url = "https://generation.dance/wp-json/generation-dance/v1/radio?lang=fr"

    try do
      url
      |> SongProvider.get_json_with_fetcher()
      |> Map.get("nowPlaying", %{})
    rescue
      _ ->
        Logger.error("Data provider - #{name}: data error rescue")
        :error
    end
  end

  @impl true
  def get_song(name, data, _last_song) do
    try do
      artist = Map.get(data, "artistFull")
      title = Map.get(data, "title")
      picture = Map.get(data, "coverCard")
      picture_large = Map.get(data, "cover")

      if artist != nil or title != nil do
        %{
          artist: artist,
          title: title,
          cover_url: picture,
          cover_large_url: picture_large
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
