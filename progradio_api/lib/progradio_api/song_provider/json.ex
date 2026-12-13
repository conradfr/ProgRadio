defmodule ProgRadioApi.SongProvider.Json do
  require Logger
  alias ProgRadioApi.SongProvider

  @behaviour ProgRadioApi.SongProvider

  # Generic provider for the streams having their current song in a json document, described by their song_data:
  # %{"type" => "json", "url" => url, "artist" => artist, "title" => title, "cover_url" => cover_url}
  # artist, title and cover_url are the names of the fields in the json, by default "artist", "title" and "cover_url"

  @impl true
  def has_custom_refresh(_name), do: false

  @impl true
  def get_refresh(_name, _data, default_refresh), do: default_refresh

  # the fields are read here and not in get_song, which doesn't have the db song data
  @impl true
  def get_data(name, _last_data, db_song_data) do
    try do
      json =
        db_song_data
        |> Map.fetch!("url")
        |> SongProvider.get_json()

      %{
        artist: get_field(json, db_song_data, "artist"),
        title: get_field(json, db_song_data, "title"),
        cover_url: get_field(json, db_song_data, "cover_url")
      }
    rescue
      _ ->
        Logger.debug("Data provider - #{name} (json): data error rescue")
        :error
    catch
      :exit, _ ->
        Logger.debug("Data provider - #{name} (json): data error catch")
        :error
    end
  end

  # title and cover_url are optional, not the artist
  @impl true
  def get_song(name, %{artist: nil}, _last_song) do
    Logger.debug("Data provider - #{name} (json): no artist")
    nil
  end

  def get_song(name, %{artist: artist, title: title} = data, _last_song) do
    Logger.debug("Data provider - #{name} (json): data - #{artist} - #{title}")
    data
  end

  # ----- utils -----

  defp get_field(json, db_song_data, field) do
    json_field = Map.get(db_song_data, field) || field

    json
    |> Map.get(json_field)
    |> clean()
  end

  defp clean(value) when is_binary(value) do
    case String.trim(value) do
      "" -> nil
      trimmed -> trimmed
    end
  end

  defp clean(_value), do: nil
end
