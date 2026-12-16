defmodule ProgRadioApi.SongProvider.Kifradio do
  require Logger
  alias ProgRadioApi.SongProvider

  @behaviour ProgRadioApi.SongProvider

  @url "https://www.kifradio.com/v2/titrage.php?n="

  # "xml" ids of the site's app.js (hits is 3, rock is 4)
  @stream_ids %{
    "kifradio_main" => "1",
    "kifradio_cool" => "2",
    "kifradio_hits" => "3",
    "kifradio_rock" => "4"
  }

  # During a DJ show no new title is sent and the last one stays in the feed: past its end plus
  # this margin it is not playing anymore (same rule as the site)
  @stale_margin_seconds 90

  # md5 of an empty string, in the image_uri of a title without cover
  @empty_cover_hash "d41d8cd98f00b204e9800998ecf8427e"

  @impl true
  def has_custom_refresh(_name), do: true

  @impl true
  def get_refresh(_name, nil, default_refresh), do: default_refresh

  # the feed's titre_fin is the same as titre_debut, the end comes from the duration
  @impl true
  def get_refresh(name, data, default_refresh) do
    case song_end_unix(data) do
      nil ->
        default_refresh

      end_unix ->
        case end_unix - SongProvider.now_unix() do
          end_nb when end_nb > 0 ->
            Logger.debug("Data provider - #{name} (kifradio) - next refresh: #{end_nb}")
            end_nb * 1000

          _ ->
            default_refresh
        end
    end
  end

  # the feed is xml: <flux><coms><com><titre>..</titre><artiste>..</artiste>...</com></coms></flux>
  @impl true
  def get_data(name, _last_data, _db_song_data) do
    try do
      id =
        name
        |> SongProvider.get_stream_code_name_from_channel()
        |> SongProvider.get_id_from_list(@stream_ids)

      {:ok, document} =
        "#{@url}#{id}"
        |> SongProvider.get()
        |> Floki.parse_document()

      field = fn tag ->
        document
        |> Floki.find(tag)
        |> Floki.text()
        |> String.trim()
      end

      %{
        title: field.("titre"),
        artist: field.("artiste"),
        cover: field.("image_uri"),
        start: to_integer(field.("titre_debut_strtotime")),
        duration: to_integer(field.("duration"))
      }
    rescue
      _ ->
        Logger.debug("Data provider - #{name} (kifradio): data error rescue")
        :error
    end
  end

  @impl true
  def get_song(name, data, _last_song) do
    try do
      Logger.debug("Data provider - #{name} (kifradio): data")

      artist = clean(data.artist)
      title = clean(data.title)

      if stale?(data) or (artist === nil and title === nil) do
        %{}
      else
        %{
          artist: artist,
          title: title,
          cover_url: cover_url(data.cover)
        }
      end
    rescue
      _ ->
        Logger.error("Data provider - #{name} (kifradio): song error rescue")
        :error
    end
  end

  defp song_end_unix(%{start: start, duration: duration})
       when is_integer(start) and is_integer(duration) and duration > 0,
       do: start + duration

  defp song_end_unix(_data), do: nil

  # without start or duration it can't be known, kept as playing
  defp stale?(data) do
    case song_end_unix(data) do
      nil -> false
      end_unix -> SongProvider.now_unix() > end_unix + @stale_margin_seconds
    end
  end

  # some separators are removed at the source, leaving double spaces ("Louie Vega  Anane  Tony Touch")
  defp clean(value) do
    case value |> String.replace(~r/\s+/u, " ") |> String.trim() do
      "" -> nil
      cleaned -> cleaned
    end
  end

  # covers are given in http, they are served in https too
  defp cover_url(""), do: nil

  defp cover_url(cover) do
    if String.contains?(cover, @empty_cover_hash),
      do: nil,
      else: String.replace_prefix(cover, "http://", "https://")
  end

  defp to_integer(value) do
    case Integer.parse(value) do
      {integer, _rest} -> integer
      :error -> nil
    end
  end
end
