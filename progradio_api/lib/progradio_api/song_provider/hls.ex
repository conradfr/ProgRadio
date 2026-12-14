defmodule ProgRadioApi.SongProvider.Hls do
  require Logger

  alias ProgRadioApi.SongProvider
  alias ProgRadioApi.Utils.ReqUtils

  @behaviour ProgRadioApi.SongProvider

  @req_timeout 7500
  @max_iteration 10

  @impl true
  def has_custom_refresh(_name), do: false

  @impl true
  def get_refresh(_name, _data, _default_refresh), do: nil

  @impl true
  def get_data(name, _last_data, _db_song_data) do
    url = SongProvider.get_stream_code_name_from_channel(name)

    try do
      url
      |> get_hls_data()
      |> keep_song_line_only()
    rescue
      e ->
        IO.puts("#{inspect(e)}")
        Logger.debug("Data provider - #{name} (hls): data error rescue")
        :error
    catch
      :exit, _ ->
        Logger.debug("Data provider - #{name} (hls): data error catch")
        :error
    end
  end

  @impl true
  def get_song(name, data, _last_song) do
    try do
      data
      |> Map.get(:lines, %{})
      |> Enum.find_value(%{}, &line_song/1)
    rescue
      _ ->
        Logger.debug("Data provider - #{name} (hls): error fetching song data or empty")
        :error
    end
  end

  # ---------- INTERNAL ----------

  # song of a playlist line, false if none (EXTINF lines only)
  defp line_song(%{tag_name: "EXTINF"} = line) do
    case extract_info(line.value) do
      %{} = artist_title when map_size(artist_title) > 0 ->
        artist =
          artist_title
          |> Map.get("artist")
          |> then(fn val -> if is_binary(val), do: String.trim(val), else: val end)
          |> then(fn t ->
            if t == nil or t in SongProvider.get_forbidden_titles(), do: nil, else: t
          end)

        title =
          artist_title
          |> Map.get("title")
          |> then(fn val -> if is_binary(val), do: String.trim(val), else: val end)
          |> then(fn t ->
            if t == nil or t in SongProvider.get_forbidden_titles(), do: nil, else: t
          end)

        case artist do
          nil when not is_nil(title) -> %{artist: title}
          nil -> false
          "" when not is_nil(title) -> %{artist: title}
          "" -> false
          _ -> %{artist: artist, title: title}
        end

      _ ->
        false
    end
  end

  # custom tag of some servers (liveradio.timesa.pl...), one per segment, the title in base64:
  # #EXT-X-ZPR:{"data":{"title":"QkVCRSBSRVhIQSAm...","encoding":"base64","timeout":174446},"duration":92483,...}
  # the whole "artist - title" text as artist, as the EXTINF lines and icecast
  defp line_song(%{tag_name: "EXT-X-ZPR", value: value}) do
    with {:ok, %{"data" => %{"title" => title} = zpr_data}} when is_binary(title) <-
           JSON.decode(value),
         {:ok, text} <- decode_zpr_title(title, Map.get(zpr_data, "encoding")),
         true <- String.valid?(text),
         text = String.trim(text),
         true <- text != "" and text not in SongProvider.get_forbidden_titles() do
      %{artist: text, title: nil}
    else
      _ -> false
    end
  end

  defp line_song(_line), do: false

  defp decode_zpr_title(title, "base64"), do: Base.decode64(title, ignore: :whitespace)
  defp decode_zpr_title(title, nil), do: {:ok, title}
  defp decode_zpr_title(_title, _encoding), do: :error

  # The data is kept by the song server (last_data) and some live playlists have hours of segments
  # (several MB parsed, lines + segments): only the line get_song/3 uses is kept, in a plain map.
  # Then deep copied: the parsed strings are parts of the response body and would keep it in memory
  defp keep_song_line_only(%{lines: lines} = data) when is_list(lines) do
    %{type: Map.get(data, :type), lines: lines |> Enum.find(&line_song/1) |> List.wrap()}
    |> :erlang.term_to_binary()
    |> :erlang.binary_to_term()
  end

  defp keep_song_line_only(data), do: data

  defp extract_info(value) do
    patterns = [
      # Format with artist - title (generic alphanumeric extraction)
      ~r/^[\d.]+,(?<artist>(?![^,]*=)[^,]+)/,

      # Format with quoted title and optional artist
      ~r/^[\d.]+,(?:title="(?<title>(?:[^"\\]|\-\\.)*)")?,?(?:artist="(?<artist>(?:[^"\\]|\\.)*)")?/
    ]

    Enum.find_value(patterns, %{}, fn pattern ->
      case Regex.named_captures(pattern, value) do
        %{} = captures when map_size(captures) > 0 ->
          # Clean up captures, removing nil or empty strings
          captures
          |> Enum.filter(fn {_, v} -> v != nil and v != "" end)
          |> Enum.into(%{})

        _ ->
          nil
      end
    end)
  end

  defp get_hls_data(url, iteration \\ 0) do
    # connect timeout: the one of the pool
    # the request returned is the last one done: its url is the one after the redirects
    {request, response} =
      [url: url, receive_timeout: @req_timeout, retry: false]
      |> Req.new()
      |> ReqUtils.put_pools(:hls)
      |> Req.run!()

    case response do
      %Req.Response{status: 200, body: body} ->
        body |> parse_playlist() |> follow_master(request.url, iteration)

      # error page, not a playlist
      %Req.Response{status: status} ->
        Logger.debug("Data provider - #{url} (hls): http status #{status}")
        :error
    end
  end

  # The library raises on the tags it can't parse, like the custom #EXT-X-ZPR:{"data":{...}} (json is
  # not an attribute list): the playlist is then parsed again without those lines. The ZPR ones hold
  # the song (see line_song/1): added back after the parsed lines, as tags without attributes
  defp parse_playlist(body) do
    HLS.parse(body)
  rescue
    MatchError ->
      {parsable, unparsable} =
        body
        |> String.split(~r/\r?\n/)
        |> Enum.split_with(&parsable_line?/1)

      manifest = parsable |> Enum.join("\n") |> HLS.parse()

      zpr_lines =
        for "#EXT-X-ZPR:" <> value = raw <- unparsable do
          %HLS.M3ULine{type: :tag, tag_name: "EXT-X-ZPR", value: value, attributes: %{}, raw: raw}
        end

      %{manifest | lines: manifest.lines ++ zpr_lines}
  end

  defp parsable_line?(line) do
    HLS.M3ULine.build(line)
    true
  rescue
    _ -> false
  end

  # master playlist: the songs are in the playlist it links to
  defp follow_master(data, playlist_url, iteration) do
    case Map.get(data, :type) do
      :master ->
        next_url =
          data
          |> Map.get(:lines, %{})
          |> Enum.find(%{}, fn line ->
            case URI.new(line.value) do
              {:ok, _} ->
                if String.contains?(line.value, ".m3u8"), do: true, else: false

              _ ->
                false
            end
          end)
          |> Map.get(:value)

        case next_url do
          _ when is_binary(next_url) and next_url != "" ->
            case iteration do
              @max_iteration ->
                nil

              _ ->
                # absolute, root relative ("/path") or relative, "../" included
                playlist_url
                |> URI.merge(next_url)
                |> URI.to_string()
                |> get_hls_data(iteration + 1)
            end

          _ ->
            data
        end

      _ ->
        data
    end
  end
end
