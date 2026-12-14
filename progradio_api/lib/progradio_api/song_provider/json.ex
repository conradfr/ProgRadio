defmodule ProgRadioApi.SongProvider.Json do
  require Logger
  alias ProgRadioApi.SongProvider

  @behaviour ProgRadioApi.SongProvider

  # Generic provider for the streams having their current song in a json document, described by their song_data:
  # %{"type" => "json", "url" => url, "artist" => artist, "title" => title, "cover_url" => cover_url}
  # artist, title and cover_url are the names of the fields in the json, by default "artist", "title" and "cover_url"
  # "main_property" => name is optional, for the fields inside a property of the json: {"name": {"artist": ...}}
  # it can be a deeper one, "level1.level2": {"level1": {"level2": {"artist": ...}}}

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
        |> get_main_property(db_song_data)
        |> get_first_item()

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
  def get_song(name, %{artist: nil, title: nil}, _last_song) do
    Logger.debug("Data provider - #{name} (json): no artist or title")
    nil
  end

  def get_song(name, %{artist: nil, title: title} = data, _last_song) do
    Logger.debug("Data provider - #{name} (json): data - #{title}")
    %{data | artist: title, title: nil}
  end

  def get_song(name, %{artist: artist, title: title} = data, _last_song) do
    Logger.debug("Data provider - #{name} (json): data - #{artist} - #{title}")
    data
  end

  # ----- utils -----

  # an empty or missing property is no song, not an error
  defp get_main_property(json, %{"main_property" => property}) when is_binary(property) do
    property
    |> String.split(".")
    |> Enum.reduce(json, fn level, data ->
      data
      |> get_first_item()
      |> Map.get(level) || %{}
    end)
  end

  defp get_main_property(json, _db_song_data), do: json

  # a list of songs: the first one is the current one, an empty list is no song
  defp get_first_item(json) when is_list(json), do: List.first(json) || %{}
  defp get_first_item(json), do: json

  defp get_field(json, db_song_data, field) do
    json_field = Map.get(db_song_data, field) || field

    json
    |> Map.get(json_field)
    |> first()
    |> clean()
  end

  # a list (several artists ...): its first item
  defp first([head | _tail]), do: head
  defp first(value), do: value

  defp clean(value) when is_binary(value) do
    case String.trim(value) do
      "" -> nil
      trimmed -> trimmed
    end
  end

  defp clean(_value), do: nil
end
