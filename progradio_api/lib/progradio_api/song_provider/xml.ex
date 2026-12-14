defmodule ProgRadioApi.SongProvider.Xml do
  require Logger
  alias ProgRadioApi.SongProvider

  @behaviour ProgRadioApi.SongProvider

  # Generic provider for the streams having their current song in a xml document, described by their song_data:
  # %{"type" => "xml", "url" => url, "artist" => artist, "title" => title, "cover_url" => cover_url}
  # artist, title and cover_url are the names of the elements in the xml, by default "artist", "title" and "cover_url",
  # or of attributes prefixed by "-" (XmlToMap.naive_map/1): "-artist" for <song artist="...">
  # "main_property" => name is optional, for the fields inside an element: <name><artist>...</artist></name>
  # it can be a deeper one, "level1.level2": <level1><level2><artist>...</artist></level2></level1>
  # The root element is the first level: <nowplaying><artist>...</artist></nowplaying> needs "nowplaying"
  # A repeated element is a list, its first item is used.

  @impl true
  def has_custom_refresh(_name), do: false

  @impl true
  def get_refresh(_name, _data, default_refresh), do: default_refresh

  # the fields are read here and not in get_song, which doesn't have the db song data
  @impl true
  def get_data(name, _last_data, db_song_data) do
    try do
      xml =
        db_song_data
        |> Map.fetch!("url")
        |> SongProvider.get()
        |> XmlToMap.naive_map()
        |> get_main_property(db_song_data)
        |> get_first_item()

      %{
        artist: get_field(xml, db_song_data, "artist"),
        title: get_field(xml, db_song_data, "title"),
        cover_url: get_field(xml, db_song_data, "cover_url")
      }
    rescue
      _ ->
        Logger.debug("Data provider - #{name} (xml): data error rescue")
        :error
    catch
      # erlsom throws on an invalid document
      {:error, reason} ->
        Logger.debug("Data provider - #{name} (xml): caught error #{inspect(reason)}")
        :error

      :exit, _ ->
        Logger.debug("Data provider - #{name} (xml): data error catch")
        :error
    end
  end

  # title and cover_url are optional, not the artist
  @impl true
  def get_song(name, %{artist: nil, title: nil}, _last_song) do
    Logger.debug("Data provider - #{name} (xml): no artist or title")
    nil
  end

  def get_song(name, %{artist: nil, title: title} = data, _last_song) do
    Logger.debug("Data provider - #{name} (xml): data - #{title}")
    %{data | artist: title, title: nil}
  end

  def get_song(name, %{artist: artist, title: title} = data, _last_song) do
    Logger.debug("Data provider - #{name} (xml): data - #{artist} - #{title}")
    data
  end

  # ----- utils -----

  # an empty or missing property is no song, not an error
  defp get_main_property(xml, %{"main_property" => property}) when is_binary(property) do
    property
    |> String.split(".")
    |> Enum.reduce(xml, fn level, data ->
      data
      |> get_first_item()
      |> get_child(level) || %{}
    end)
  end

  defp get_main_property(xml, _db_song_data), do: xml

  # a list of songs: the first one is the current one, an empty list is no song
  defp get_first_item(xml) when is_list(xml), do: List.first(xml) || %{}
  defp get_first_item(xml), do: xml

  # an element with attributes has its children in "#content" and its attributes as "-name":
  # <song id="1"><artist>...</artist></song> => %{"#content" => %{"artist" => ...}, "-id" => "1"}
  defp get_child(%{"#content" => %{} = content} = element, name) do
    Map.get(element, name) || Map.get(content, name)
  end

  defp get_child(element, name), do: Map.get(element, name)

  defp get_field(xml, db_song_data, field) do
    xml_field = Map.get(db_song_data, field) || field

    xml
    |> get_child(xml_field)
    |> first()
    |> text()
    |> clean()
  end

  # a list (several artists ...): its first item
  defp first([head | _tail]), do: head
  defp first(value), do: value

  # an element with attributes has its text in "#content": <artist id="1">...</artist>
  defp text(%{"#content" => content}), do: content
  defp text(value), do: value

  defp clean(value) when is_binary(value) do
    case String.trim(value) do
      "" -> nil
      trimmed -> trimmed
    end
  end

  defp clean(_value), do: nil
end
