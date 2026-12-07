defmodule ProgRadioApi.SongManager do
  import Ecto.Query, only: [from: 2, subquery: 1]
  require Logger

  alias ProgRadioApi.Repo
  alias ProgRadioApi.{Stream, StreamSong}

  @most_popular_number_of_server 25_000
  @most_popular_number_of_server_per_country 96

  # :persistent_term, not the cache: a cache read copies the whole set (thousands of topics)
  # into the heap of the caller, every song server at each refresh and presence check
  @persistent_topics_key {__MODULE__, :persistent_topics}

  @spec join(String.t(), map(), pid() | nil) :: any()
  def join(song_topic, radio_stream_data, caller_pid \\ nil)

  def join("url:" <> url = song_topic, stream_data, caller_pid) do
    # check if process already exist
    case Registry.lookup(SongProviderRegistry, song_topic) do
      [] ->
        Logger.debug("server for url #{url} created")

        DynamicSupervisor.start_child(
          ProgRadioApi.SongDynamicSupervisor,
          %{
            id: song_topic,
            start: {ProgRadioApi.SongServer, :start_link, [{song_topic, nil, stream_data}]},
            restart: :temporary
          }
        )
        |> join_if_already_started(stream_data, caller_pid)

      [{pid, _value}] ->
        Logger.debug("server for url #{url} already exists")
        join_existing_server(pid, stream_data, caller_pid)
    end
  end

  def join(song_topic, radio_stream_data, caller_pid) do
    # check if process already exist
    case Registry.lookup(SongProviderRegistry, song_topic) do
      [] ->
        Logger.debug("server for topic #{song_topic} created")

        DynamicSupervisor.start_child(
          ProgRadioApi.SongDynamicSupervisor,
          {ProgRadioApi.SongServer,
           {song_topic, radio_stream_data.radio_code_name, radio_stream_data}}
        )
        |> join_if_already_started(radio_stream_data, caller_pid)

      [{pid, _value}] ->
        Logger.debug("server for topic #{song_topic} already exists")
        join_existing_server(pid, radio_stream_data, caller_pid)
    end
  end

  # another join started the server between the registry lookup and start_child
  defp join_if_already_started({:error, {:already_started, pid}}, stream_data, caller_pid),
    do: join_existing_server(pid, stream_data, caller_pid)

  # started for a channel: the server counts it as a listener right away (it keeps the count of
  # its last presence check, see SongServer.handle_info(:presence, _))
  defp join_if_already_started({:ok, pid} = result, _stream_data, caller_pid)
       when is_pid(caller_pid) do
    GenServer.cast(pid, :listener_joined)
    result
  end

  defp join_if_already_started(result, _stream_data, _caller_pid), do: result

  # stream data is nil for the old "url:" channel
  @spec join_existing_server(pid(), map() | nil, pid() | nil) :: :ok
  defp join_existing_server(pid, stream_data, caller_pid) do
    stream_ids = (stream_data || %{}) |> Map.get(:stream_ids) |> List.wrap()

    # the server may have been started by another stream sharing the same topic
    Enum.each(stream_ids, &GenServer.cast(pid, {:add_stream_id, &1}))

    if caller_pid != nil,
      do: GenServer.cast(pid, {:send_last_song_to, caller_pid, List.first(stream_ids)})

    :ok
  end

  # Pre-warms the SongServer for the most popular streams
  def launch_most_popular_streams_song_server() do
    topics_and_data =
      most_popular_streams()
      |> Enum.map(&build_topic_and_data/1)
      |> Enum.reject(&is_nil/1)

    # Store the topics first so the servers are marked persistent before they run
    # their first presence check.
    topics_and_data
    |> Enum.map(fn {topic, _data} -> topic end)
    |> MapSet.new()
    |> (&:persistent_term.put(@persistent_topics_key, &1)).()

    Enum.each(topics_and_data, fn {topic, data} -> join(topic, data) end)

    Logger.info(
      "SongManager: launched #{length(topics_and_data)} most popular streams song servers"
    )
  end

  @spec persistent_topic?(String.t()) :: boolean()
  def persistent_topic?(song_topic) do
    @persistent_topics_key
    |> :persistent_term.get(MapSet.new())
    |> MapSet.member?(song_topic)
  end

  @spec most_popular_streams() :: [map()]
  defp most_popular_streams() do
    # global rank and rank within the country, a stream in both tops is selected once
    ranked =
      from(s in Stream,
        where:
          s.enabled == true and s.banned == false and s.closed == false and is_nil(s.redirect_to),
        select: %{
          id: s.id,
          global_rank: over(row_number(), order_by: [desc: s.score]),
          country_rank:
            over(row_number(), partition_by: s.country_code, order_by: [desc: s.score])
        }
      )

    query =
      from(s in Stream,
        join: r in subquery(ranked),
        on: r.id == s.id,
        left_join: ss in StreamSong,
        on: ss.id == s.stream_song_id,
        where:
          r.global_rank <= ^@most_popular_number_of_server or
            r.country_rank <= ^@most_popular_number_of_server_per_country,
        order_by: [desc: s.score],
        select: %{
          stream_ids: [s.id],
          stream_url: s.stream_url,
          stream_song_code_name: s.stream_song_code_name,
          song_data: s.song_data,
          song_enabled: ss.enabled,
          song_code_name: ss.code_name,
          song_id: ss.id
        }
      )

    Repo.all(query)
  end

  @spec build_topic_and_data(map()) :: {String.t(), map() | nil} | nil
  defp build_topic_and_data(%{
         song_enabled: true,
         song_code_name: song_code_name,
         stream_ids: stream_ids,
         stream_song_code_name: stream_song_code_name,
         song_id: song_id
       })
       when is_binary(song_code_name) and is_binary(stream_song_code_name) do
    topic = "song:" <> song_code_name <> "_" <> stream_song_code_name

    data = %{
      stream_ids: stream_ids,
      radio_code_name: song_code_name,
      radio_stream_code_name: stream_song_code_name,
      id: song_id,
      type: "stream_song"
    }

    {topic, data}
  end

  # Fallback -> "url:" topic (reads the stream metadata directly)
  defp build_topic_and_data(%{stream_url: stream_url} = data) when is_binary(stream_url) do
    {"url:" <> stream_url, data}
  end

  defp build_topic_and_data(_), do: nil
end
