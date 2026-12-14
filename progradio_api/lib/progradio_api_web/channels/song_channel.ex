defmodule ProgRadioApiWeb.SongChannel do
  import Ecto.Query, only: [from: 2]
  use Phoenix.Channel, log_join: :debug
  use Nebulex.Caching

  alias ProgRadioApiWeb.{ChatChannel, Presence}
  alias ProgRadioApi.Repo
  alias ProgRadioApi.Utils.ChatUtils
  alias ProgRadioApi.Cache
  alias ProgRadioApi.{Songs, StreamSong, Stream}

  @cache_prefix_stream_song "channel_stream_song_"
  # 1h
  @cache_ttl_ms 3_600_000

  # last songs liked by a socket, a song in it can't be liked (broadcast) again
  @liked_songs_max 10

  def join("song:" <> stream_id, _params, socket) do
    case get_stream_data(stream_id) do
      nil ->
        {:error, "not available"}

      data
      when not is_nil(data.stream_song_code_name) and
             not is_nil(data.stream_song_stream_code_name) ->
        send(
          self(),
          {:after_join, "song:#{data.stream_song_code_name}_#{data.stream_song_stream_code_name}",
           data}
        )

        {:ok, socket}

      data ->
        send(self(), {:after_join, "url:" <> data.stream_url, data})
        {:ok, socket}
    end
  end

  def handle_info({:after_join, song_topic, stream_data}, socket) do
    {:ok, _} =
      Presence.track(self(), song_topic, :rand.uniform(), %{
        stream_id: List.first(stream_data.stream_ids),
        online_at: inspect(System.system_time(:second))
      })

    ProgRadioApi.SongManager.join(song_topic, stream_data, self())
    {:noreply, socket}
  end

  # sent by song server (if already exists) when user join channel
  def handle_info({:push_song, event, song_data}, socket) do
    push(socket, event, song_data)
    {:noreply, socket}
  end

  # The stream id is taken from the channel topic, not from the payload,
  # so a client can only like songs into the chat of the stream it has joined
  def handle_in("like:song", %{"song" => song, "name" => name, "ctrl" => ctrl}, socket)
      when is_binary(song) and is_integer(ctrl) do
    "song:" <> stream_id = socket.topic
    song = String.trim(song)
    liked_songs = Map.get(socket.assigns, :liked_songs, [])

    # already liked checked before the rate limit, so a repeated like doesn't count in it
    with true <- ChatUtils.valid_msg?(song),
         false <- ChatUtils.contains_link?(song),
         false <- song in liked_songs,
         {:ok, like_times} <-
           ChatUtils.check_rate_limit(Map.get(socket.assigns, :like_times, [])) do
      ChatChannel.broadcast_song_like(stream_id, song, name, ctrl)
      Songs.add_liked_song(song)

      socket =
        socket
        |> assign(:like_times, like_times)
        # newest first
        |> assign(:liked_songs, Enum.take([song | liked_songs], @liked_songs_max))

      {:reply, :ok, socket}
    else
      {:error, like_times} -> {:reply, :error, assign(socket, :like_times, like_times)}
      _ -> {:reply, :error, socket}
    end
  end

  # malformed payload
  def handle_in("like:song", _payload, socket), do: {:reply, :error, socket}

  intercept ["presence_diff"]

  # we don't need to send presence_diff as it's only used by internal service
  def handle_out("presence_diff", _msg, socket) do
    {:noreply, socket}
  end

  # ----- Internal -----

  @spec get_stream_data(String.t()) :: any()
  @decorate cacheable(
              cache: Cache,
              key: "#{@cache_prefix_stream_song}#{stream_id}",
              opts: [ttl: @cache_ttl_ms]
            )
  defp get_stream_data(stream_id) when is_binary(stream_id) do
    query =
      from(s in Stream,
        left_join: ss in StreamSong,
        on: ss.id == s.stream_song_id and ss.enabled == true,
        select: %{
          stream_ids: [s.id],
          stream_url: s.stream_url,
          stream_song_id: ss.id,
          stream_song_code_name: ss.code_name,
          stream_song_stream_code_name: s.stream_song_code_name,
          song_data: s.song_data,

          # compat layer
          # TODO remove once transition done
          radio_code_name: ss.code_name
        },
        where: s.banned != true and s.id == ^stream_id,
        limit: 1
      )

    Repo.one(query)
  end
end
