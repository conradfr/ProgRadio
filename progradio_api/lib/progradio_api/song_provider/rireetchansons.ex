defmodule ProgRadioApi.SongProvider.Rireetchansons do
  require Logger
  alias ProgRadioApi.SongProvider

  @behaviour ProgRadioApi.SongProvider

  @url "https://www.rireetchansons.fr/onair.json"
  @minutes_max_delta 300
  @discarded_artist "RIRE & CHANSONS"

  @stream_ids %{
    "rireetchansons_main" => "200",
    "rireetchansons_blagues" => "42",
    "rireetchansons_canulars" => "43",
    "rireetchansons_chansons_droles" => "1311",
    "rireetchansons_duos" => "925",
    "rireetchansons_collectors" => "41",
    "rireetchansons_nouvelle_generation" => "40",
    "rireetchansons_one_woman_show" => "907"
  }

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
    id =
      name
      |> SongProvider.get_stream_code_name_from_channel()
      |> SongProvider.get_id_from_list(@stream_ids)

    now_unix = SongProvider.now_unix()

    try do
      # stream not in @stream_ids: no metadata, not an error (and no fetch)
      if is_nil(id) do
        nil
      else
        case SongProvider.get_json_with_fetcher(@url) do
          list when is_list(list) -> get_current_item(list, id, now_unix)
          # error page...: an error, unlike a stream missing from the feed
          _ -> :error
        end
      end
    rescue
      _ -> :error
    end
  end

  # nil, not an error: stream missing from the feed, or nothing playing in its entry
  defp get_current_item(list, id, now_unix) do
    with %{} = entry <- Enum.find(list, fn e -> Map.get(e, "id", 0) == id end),
         %{} = item <- entry |> Map.get("playlist") |> Kernel.||([]) |> next_item(now_unix) do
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
  end

  # the item of the playlist ending first, among the ones not ended yet
  defp next_item(playlist, now_unix) do
    playlist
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
      unless data["song"]["artist"] === @discarded_artist do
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
end
