defmodule ProgRadioApi.SongProvider.Nrjstreaming do
  require Logger
  alias ProgRadioApi.SongProvider
  alias ProgRadioApi.Cache

  @behaviour ProgRadioApi.SongProvider

  @urls %{
    "nrj" => "https://www.nrj.fr/onair.json",
    "nostalgie" => "https://www.nostalgie.fr/onair.json",
    "cherie" => "https://www.cheriefm.fr/onair.json",
    "rireetchansons" => "https://www.rireetchansons.fr/onair.json"
  }

  @minutes_max_delta 300
  @discarded_artist ["NRJ", "Nostalgie", "Chérie", "Rire & Chansons"]

  @cache_key_onair_prefix "nrjstreaming_onair"
  @cache_key_onair_ttl 30_0000
  @cache_key_stream_prefix "nrjstreaming_stream_"
  @cache_key_stream_ttl 3600_0000

  @impl true
  def has_custom_refresh(_name), do: true

  @impl true
  def get_refresh(_name, nil, default_refresh), do: default_refresh

  @impl true
  def get_refresh(_name, data, default_refresh) do
    now_unix = SongProvider.now_unix()

    end_unix =
      data
      |> Map.get("end_timestamp", now_unix)
      |> Kernel.trunc()

    case end_unix - now_unix do
      next_refresh when next_refresh > 0 -> next_refresh * 1000
      _ -> default_refresh
    end
  end

  @impl true
  def get_data(name, _last_data, _db_song_data) do
    try do
      "url:" <> url_full = name
      url = String.replace(url_full, ~r/\?.*/, "")

      now_unix = SongProvider.now_unix()
      regex = ~r/streaming\.nrjaudio\.fm\/([^?]+)/

      # nil, not an error: stream in none of the on-air feeds, or nothing playing in its entry
      with [_, id] <- Regex.run(regex, name),
           {str_radio, str_number} <- get_stream_number(id, url),
           %{} = item <- get_current_item(str_radio, str_number, now_unix) do
        item_end =
          item
          |> Map.get("end_timestamp", 0)
          |> Kernel.trunc()

        if item_end - @minutes_max_delta < now_unix do
          item
        else
          nil
        end
      else
        _ -> nil
      end
    rescue
      reason ->
        Logger.debug("Data provider - #{name} (nrj): caught error #{inspect(reason)}")
        :error
    end
  end

  # current item of the stream playlist, nil if none
  defp get_current_item(str_radio, str_number, now_unix) do
    @urls[str_radio]
    |> get_onair(str_radio)
    |> Enum.find(%{}, fn e -> Map.get(e, "id", "0") == str_number end)
    |> Map.get("playlist", %{})
    |> Enum.filter(fn e ->
      end_unix =
        e
        |> Map.get("end_timestamp", 0)
        |> Kernel.trunc()

      end_unix >= now_unix
    end)
    |> Enum.sort(fn first, last ->
      end_first =
        first
        |> Map.get("end_timestamp", 0)
        |> Kernel.trunc()

      end_last =
        last
        |> Map.get("end_timestamp", 0)
        |> Kernel.trunc()

      end_first <= end_last
    end)
    |> List.first()
  end

  @impl true
  def get_song(name, data, _last_song) do
    try do
      unless data["song"]["artist"] in @discarded_artist do
        artist =
          data
          |> Map.get("song", %{})
          |> Map.get("artist")

        title =
          data
          |> Map.get("song", %{})
          |> Map.get("title")

        cover =
          data
          |> Map.get("song", %{})
          |> Map.get("img_url")

        %{
          artist: SongProvider.recase(artist),
          title: SongProvider.recase(title),
          cover_url: cover
        }
      else
        %{}
      end
    rescue
      _ ->
        Logger.error("Data provider - #{name}: song error rescue")
        :error
    end
  end

  # Only a list (the feed) is cached: any other answer (error page...) is returned as is, the callers
  # see it's not a list, and the feed is fetched again on the next call
  defp get_onair(url, radio_id) do
    Cache.fetch_or_store(
      @cache_key_onair_prefix <> radio_id,
      fn ->
        # through the fetcher, as the nrj, cherie, nostalgie and rireetchansons modules: nrj.fr and
        # cheriefm.fr answer a cloudflare challenge page to a direct request
        case SongProvider.get_json_with_fetcher(url) do
          list when is_list(list) -> {:ok, list}
          other -> {:error, {:not_a_list, other}}
        end
      end,
      ttl: @cache_key_onair_ttl
    )
    |> case do
      {:ok, list} -> list
      {:error, %Nebulex.Error{reason: {:not_a_list, other}}} -> other
      {:error, error} -> raise error
    end
  end

  defp get_stream_number(id, stream_url) do
    # nil (stream in none of the feeds) is cached too. If a feed can't be read the stream may be in it:
    # raised, so nothing is cached and get_data/3 returns :error
    Cache.get_or_store!(
      @cache_key_stream_prefix <> id,
      fn ->
        @urls
        |> Enum.reduce_while(:not_found, fn {radio_id, url}, acc ->
          case get_onair(url, radio_id) do
            list when is_list(list) ->
              case find_stream_number(list, stream_url) do
                nil -> {:cont, acc}
                number -> {:halt, {radio_id, number}}
              end

            other ->
              {:cont, {:feed_error, radio_id, other}}
          end
        end)
        |> case do
          :not_found ->
            nil

          {:feed_error, radio_id, other} ->
            raise "#{radio_id} on-air feed not readable: #{inspect(other, printable_limit: 100)}"

          found ->
            found
        end
      end,
      ttl: @cache_key_stream_ttl
    )
  end

  defp find_stream_number(list, stream_url) do
    Enum.find_value(list, fn entry ->
      if Map.get(entry, "url_128k_mp3") == stream_url or
           Map.get(entry, "url_64k_aac") == stream_url or
           Map.get(entry, "url_hd_aac") == stream_url do
        entry["id"]
      end
    end)
  end
end
