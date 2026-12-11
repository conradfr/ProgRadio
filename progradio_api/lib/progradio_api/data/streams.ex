defmodule ProgRadioApi.Streams do
  @moduledoc """
  The Streams context.
  """

  # TODO : refactor to different files as this is getting big

  require Logger
  import Ecto.Query
  use Nebulex.Caching
  alias Stream, as: StreamStd
  alias Ecto.Multi

  alias ProgRadioApi.Repo

  alias ProgRadioApi.Cache
  alias ProgRadioApi.Search
  alias ProgRadioApi.Importer.ImageImporter
  alias ProgRadioApi.{Radio, Stream, StreamOverloading, StreamCheck, StreamSong}

  @default_limit 48

  @check_batch_size 20
  @check_timeout 60_000
  @check_task_timeout 90_000

  @thumbnail_stream_path "media/stream/"
  @img_placeholder "img/stream-placeholder.png"
  @radio_path "img/radio/page/"

  @redis_ttl 172_800
  @text_key "searches"

  @source_progradio "progradio"

  @error_random_cutoff 3
  # how many streams of a search the random pick is done among (the most meilisearch gives)
  @search_random_limit 1000

  # ---------- SCORE ----------
  # Score = sum of listeners' points over a recent window + points per user favorite.
  # Each session is valued by its duration (favoring longer listens, capped) and
  # decayed by recency (exponential, defined by a half-life). A listener's (ip address)
  # sessions are summed then dampened, so many distinct listeners rank higher than
  # a few listening a lot.

  @score_window_days 7
  # a session's recency weight halves every this many days
  @score_half_life_days 7
  # duration is capped at this length to avoid very long sessions outliers
  @score_duration_cap_seconds 7200
  # session duration is divided by this to convert seconds into duration points
  @score_duration_divisor 300
  # a listener's summed session points are raised to this power (< 1 = diminishing returns,
  # 0.5: 4x the listening from the same ip only doubles its points)
  @score_listener_exponent 0.5
  # points added per user having the stream in their favorites
  # (1 = same as a listener with one short session today)
  @score_favorite_points 1

  # 5mn
  @cache_ttl_stream 300_000
  # 15s
  @cache_ttl_stream_last 15_000
  # 1d
  @cache_ttl_countries 86_400_000
  # 90s
  @cache_ttl_stream_error 90_000

  @cache_prefix_stream "stream_"
  @cache_prefix_stream_count "stream_count_"
  @cache_prefix_countries "countries_"

  # ---------- DATA ----------

  @decorate cacheable(
              cache: Cache,
              key: "#{@cache_prefix_stream}#{id}",
              opts: [ttl: @cache_ttl_stream]
            )
  def get_one(id) do
    base_query()
    |> where([s], s.id == ^id)
    |> Repo.one()
    |> img_to_full_url()
  end

  @decorate cacheable(
              cache: Cache,
              key: "#{@cache_prefix_stream}_preload#{id}",
              opts: [ttl: @cache_ttl_stream]
            )
  def get_one_preload(id) do
    query =
      from s in Stream,
        where: s.id == ^id,
        preload: [:stream_song]

    query
    |> Repo.one()
    |> img_to_full_url()
  end

  # Returns the streams, or {streams, total} when the total is already known (search).

  # special case : search + random
  # as we need to use meilisearch (same streams as the other sorts) but it has no random pick:
  # it gives the streams of the search and the database picks randomly among them
  def get(%{:sort => "random", :text => text} = params) when is_binary(text) do
    try do
      {:ok, %Meilisearch.Search{} = results} =
        params
        |> Map.delete(:sort)
        |> Map.merge(%{offset: 0, limit: @search_random_limit})
        |> Search.search()

      ids =
        results.hits
        |> Enum.map(fn e -> e["id"] end)

      streams =
        base_query()
        |> add_ids(ids)
        |> add_limit(params)
        |> add_sort(params)
        |> Repo.all()
        |> Enum.map(&img_to_full_url/1)

      {streams, results.estimatedTotalHits}
    rescue
      _ -> build_query(params) |> Enum.map(&img_to_full_url/1)
    end
  end

  # avoid caching random sort
  def get(%{:sort => "random"} = params), do: build_query(params) |> Enum.map(&img_to_full_url/1)

  @decorate cacheable(
              cache: Cache,
              key: {@cache_prefix_stream, params},
              opts: [ttl: @cache_ttl_stream_last]
            )
  def get(%{:sort => "last"} = params), do: build_query(params) |> Enum.map(&img_to_full_url/1)

  # when there is a search text and supported sort we use meilisearch
  #  @decorate cacheable(
  #              cache: Cache,
  #              key: {@cache_prefix_stream, params},
  #              opts: [ttl: @cache_ttl_stream]
  #            )
  def get(%{:text => text} = params) when is_binary(text) do
    try do
      {:ok, %Meilisearch.Search{} = results} =
        Search.search(Map.put_new(params, :limit, @default_limit))

      ids =
        results.hits
        |> Enum.map(fn e -> e["id"] end)

      streams =
        base_query()
        |> add_ids(ids)
        |> add_sort(params)
        |> Repo.all()
        |> Enum.map(&img_to_full_url/1)

      {streams, results.estimatedTotalHits}
    rescue
      _ -> build_query(params) |> Enum.map(&img_to_full_url/1)
    end
  end

  @decorate cacheable(
              cache: Cache,
              key: {@cache_prefix_stream, params},
              opts: [ttl: @cache_ttl_stream]
            )
  def get(params), do: build_query(params) |> Enum.map(&img_to_full_url/1)

  @decorate cacheable(
              cache: Cache,
              key: {@cache_prefix_stream_count, params},
              opts: [ttl: @cache_ttl_stream]
            )
  def count(params) do
    base_count_query()
    |> add_country(params)
    |> add_text(params)
    |> Repo.one()
  end

  @decorate cacheable(
              cache: Cache,
              key: "#{@cache_prefix_countries}#{locale}",
              opts: [ttl: @cache_ttl_countries]
            )
  def get_countries(locale) when is_binary(locale) do
    query =
      from s in Stream,
        distinct: s.country_code,
        select: fragment("upper(?)", s.country_code),
        where: not is_nil(s.country_code),
        where: s.country_code != "",
        order_by: [asc: s.country_code]

    result =
      query
      |> Repo.all()

    # Process:
    # 1. a map of country_name => country_code
    # 2. sort a country_name list by the country name based on locale rules
    # 3. reconstruct a list of (sorted) tuple {map country_code, country_name}

    result_with_names =
      result
      |> Enum.reduce(%{}, fn country_code, acc ->
        case ProgRadioApi.Cldr.Territory.from_territory_code(country_code, locale: locale) do
          {:ok, country_name} ->
            Map.put(acc, country_name, country_code)

          _ ->
            acc
        end
      end)

    result_with_names
    |> Map.keys()
    |> Cldr.Collation.sort(casing: :insensitive)
    |> Enum.reverse()
    |> Enum.reduce([], fn country_name, acc ->
      country_code = Map.get(result_with_names, country_name)
      [{country_code, country_name} | acc]
    end)
  end

  # ---------- ERROR ----------

  def register_streaming_error(stream_id, reason \\ nil) when is_binary(stream_id) do
    with {:ok, stream_id} <- Ecto.UUID.cast(stream_id),
         %Stream{} = stream <- Repo.get(Stream, stream_id),
         true <- stream.enabled do
      # we insert a new entry or increase the count if already set for this stream
      on_conflict = [
        set: [
          playing_error_reason: reason,
          playing_error: dynamic([s], fragment("? + ?", s.playing_error, 1))
        ]
      ]

      stream
      |> Map.put(:playing_error, 1)
      |> Map.put(:playing_error_reason, reason)
      |> Repo.insert(
        on_conflict: on_conflict,
        conflict_target: [:id]
      )
    else
      _ -> {:ok, nil}
    end
  end

  def reset_streaming_error(stream_id) when is_binary(stream_id) do
    stream_data =
      if value = Cache.get!(@cache_prefix_stream <> "error_" <> stream_id) do
        value
      else
        stream_db = Repo.get(Stream, stream_id)

        Cache.put(@cache_prefix_stream <> "error_" <> stream_id, stream_db,
          ttl: @cache_ttl_stream_error
        )

        stream_db
      end

    with %Stream{} = stream <- stream_data,
         true <- stream.playing_error > 0,
         {:ok, updated_stream} <-
           stream
           |> Stream.changeset_playing_error(%{
             "playing_error" => 0,
             "playing_error_reason" => nil
           })
           |> Repo.update() do
      # we update the cached entry, or the reset would be done again at each call until it expires
      Cache.put(@cache_prefix_stream <> "error_" <> stream_id, updated_stream,
        ttl: @cache_ttl_stream_error
      )

      {:ok, updated_stream}
    else
      _ -> {:ok, nil}
    end
  end

  def reset_streaming_error(_stream_id), do: {:ok, nil}

  # ---------- UTILS ----------

  def get_recently_overload_updated_ids() do
    date_time =
      DateTime.utc_now()
      # 30mn
      |> DateTime.add(-1800)

    query =
      from so in StreamOverloading,
        select: so.id,
        where: so.updated_at > ^date_time

    Repo.all(query)
  end

  def get_recently_modified_progradio() do
    date_time =
      DateTime.utc_now()
      # 1h
      |> DateTime.add(-3602)

    query =
      from s in Stream,
        select: s.id,
        where:
          s.updated_at > ^date_time and not is_nil(s.original_img) and
            s.source == @source_progradio

    Repo.all(query)
  end

  # todo find why
  def img_to_full_url(nil), do: nil

  def img_to_full_url(%{} = stream) do
    img_url =
      cond do
        is_map_key(stream, :internal_use_img) and stream.internal_use_img == true and
          is_map_key(stream, :img) and not is_nil(stream.img) ->
          @thumbnail_stream_path <> stream.img

        is_map_key(stream, :img_alt) and not is_nil(stream.img_alt) ->
          @radio_path <> stream.img_alt <> ".png"

        is_map_key(stream, :radio_code_name) and not is_nil(stream.radio_code_name) ->
          @radio_path <> stream.radio_code_name <> ".png"

        is_map_key(stream, :img) and not is_nil(stream.img) ->
          @thumbnail_stream_path <> stream.img

        true ->
          @img_placeholder
      end

    stream
    |> Map.put(:img, Application.get_env(:progradio_api, :cdn_base_url) <> img_url)
  end

  # ---------- INTERNAL ----------

  defp build_query(params) do
    base_query()
    |> add_country(params)
    |> add_text(params)
    |> add_offset(params)
    |> add_limit(params)
    |> add_sort(params)
    |> Repo.all()
  end

  defp base_query() do
    from s in Stream,
      left_join: r in Radio,
      on: r.id == s.radio_id,
      left_join: ss in StreamSong,
      on: ss.id == s.stream_song_id,
      where:
        s.enabled == true and s.banned == false and s.closed == false and s.closed == false and
          is_nil(s.redirect_to),
      limit: @default_limit,
      select: %{
        id: s.id,
        code_name: s.id,
        name: s.name,
        img: s.img,
        stream_url: s.stream_url,
        force_hls: s.force_hls,
        force_mpd: s.force_mpd,
        force_proxy: s.force_proxy,
        tags: s.tags,
        genres: s.genres,
        country_code: s.country_code,
        language: s.language,
        website: s.website,
        description: s.description,
        slogan: s.slogan,
        score: s.score,
        source: s.source,
        popup: s.popup,
        type: "stream",
        internal_use_img: s.internal_use_img,
        playing_error: s.playing_error,
        is_stream_url_generated: not is_nil(s.stream_data),
        radio_code_name: fragment("COALESCE(?)", r.code_name),
        radio_stream_code_name:
          fragment(
            "CASE WHEN(? IS NOT NULL and ? = TRUE AND COALESCE(?, ?) IS NOT NULL) THEN CONCAT(?, '_', COALESCE(?,?)) ELSE ? END",
            ss.code_name,
            ss.enabled,
            s.stream_song_code_name,
            s.stream_url,
            ss.code_name,
            s.stream_song_code_name,
            s.stream_url,
            s.radio_stream_code_name
          ),
        img_alt:
          fragment(
            "COALESCE(CASE WHEN ? is TRUE THEN ? ELSE null END, ?)",
            s.own_logo,
            s.radio_stream_code_name,
            r.code_name
          ),
        current_song:
          fragment(
            "CASE WHEN(? IS NOT NULL and ? = TRUE) THEN TRUE ELSE FALSE END",
            ss.code_name,
            ss.enabled
          )
      }
  end

  defp base_count_query() do
    from s in Stream,
      where:
        s.enabled == true and s.banned == false and s.closed == false and s.closed == false and
          is_nil(s.redirect_to),
      select: count()
  end

  defp add_country(query, %{:country => country_code}) when is_binary(country_code) do
    with country_code_upper when is_binary(country_code_upper) <- String.upcase(country_code) do
      query
      |> where([s], s.country_code == ^country_code_upper)
    else
      _ -> query
    end
  end

  defp add_country(query, _) do
    query
  end

  defp add_offset(query, %{:offset => offset}) when is_integer(offset) do
    query
    |> offset(^offset)
  end

  defp add_offset(query, _) do
    query
  end

  defp add_limit(query, %{:limit => limit}) when is_integer(limit) do
    query
    |> limit(^limit)
  end

  defp add_limit(query, _) do
    query
  end

  # no group_by: every join of base_query is to-one, and grouping would prevent the sorts
  # from using the indexes (the whole table was aggregated then sorted to keep a page)
  defp add_sort(query, %{:sort => sort}) when is_binary(sort) do
    case sort do
      "name" ->
        query
        |> order_by([s], asc: s.name)

      "popularity" ->
        # id as tie-breaker: many streams share a score, without it the paging can repeat or skip some
        query
        |> order_by([s], desc: s.score, asc: s.id)

      "last" ->
        # the never listened streams (null) come after, by popularity: they are still listed,
        # and the pages match the total of count/1 (which includes them).
        # id as tie-breaker: the null ones share the same key, without it the paging can repeat or skip some.
        # Same order as the stream_active_last_listening_idx index, otherwise every page sorts the whole table
        query
        |> where(
          [s, r, ss],
          is_nil(s.last_listening_at) or
            fragment("? < now() at time zone 'utc' + interval '120 second'", s.last_listening_at)
        )
        |> order_by([s, r, ss], desc_nulls_last: s.last_listening_at, desc: s.score, asc: s.id)

      "random" ->
        query
        |> where(
          [s],
          s.playing_error < @error_random_cutoff and (is_nil(s.popup) or s.popup == false)
        )
        |> order_by(fragment("RANDOM()"))

      _ ->
        query
    end
  end

  defp add_sort(query, _) do
    query
  end

  defp add_text(query, %{:text => text}) when is_binary(text) do
    text_search =
      text
      |> String.trim()
      |> String.downcase()

    text_search_like =
      text_search
      |> String.replace(" ", "%")
      |> then(fn t -> "%" <> t <> "%" end)

    query
    |> where(
      [s],
      fragment(
        "? % ? or ? % ? or ? % ? or lower(?) LIKE ? or lower(?) LIKE ? or lower(?) LIKE ?",
        s.name,
        ^text_search,
        s.tags,
        ^text_search,
        s.genres,
        ^text_search,
        s.name,
        ^text_search_like,
        s.tags,
        ^text_search_like,
        s.genres,
        ^text_search_like
      )
    )

    #    search_text = "*:" <> text <> ":*"
    #
    #    query
    #    |> where(
    #      [s],
    #      fragment(
    #        "to_tsvector('progradio_unaccent', ? || ' ' || ?) @@ plainto_tsquery('progradio_unaccent', ?)",
    #        s.name,
    #        s.tags,
    #        ^search_text
    #      )
    #    )
  end

  defp add_text(query, _) do
    query
  end

  defp add_ids(query, ids) when is_list(ids) do
    query
    |> where([s], s.id in ^ids)
  end

  defp add_ids(query, _) do
    query
  end

  # ---------- STATS ----------

  def switch_search_terms_day() do
    date_string = Date.utc_today() |> Date.add(-1) |> Date.to_iso8601()
    redis_key = "#{date_string}-#{@text_key}"

    if Redix.command!(:redix, ["EXISTS", redis_key]) == 1 do
      Redix.command!(:redix, ["COPY", redis_key, @text_key, "REPLACE"])
    end
  end

  def add_search_term(term) when is_binary(term) do
    date_string = Date.utc_today() |> Date.to_iso8601()
    redis_key = "#{date_string}-#{@text_key}"

    cleaned_term =
      term
      |> String.downcase()
      |> String.trim()

    # we store term for a day and use it next day, while still incrementing both for some dynamic

    Redix.command!(:redix, ["ZINCRBY", @text_key, 1, cleaned_term])

    Redix.command!(:redix, ["ZINCRBY", redis_key, 1, cleaned_term])
    Redix.command!(:redix, ["EXPIRE", redis_key, @redis_ttl, "NX"])
  end

  # Update score of streams based on their listening sessions over a recent window
  # and their favorites count.
  # Each session is weighted by its (capped) duration and decayed by recency, so
  # streams that hold listeners longer and more recently rank higher. Sessions are
  # grouped per listener (ip address) with diminishing returns, so distinct listeners
  # weigh more than repeated listens. Each user favorite adds fixed points.
  def update_stats() do
    Repo.transaction(
      fn ->
        # reset all scores (as the next query only updates streams w/ listening session in the last n days or favorites)
        Ecto.Adapters.SQL.query!(
          Repo,
          "UPDATE stream SET score = 0 where score > 0",
          []
        )

        # duration floored at 0 as a negative listener sum would make POWER() fail
        Ecto.Adapters.SQL.query!(
          Repo,
          """
          UPDATE stream s
          SET score = ROUND(sub.score)::int
          FROM (
            SELECT stream_id, SUM(points) AS score
            FROM (
              SELECT
                stream_id,
                POWER(SUM(
                  POWER(0.5, GREATEST(EXTRACT(EPOCH FROM (now() - date_time_end)), 0) / 86400.0 / $1)
                  * (1 + LEAST(GREATEST(EXTRACT(EPOCH FROM (date_time_end - date_time_start)), 0), $2) / $3)
                ), $5::float8) AS points
              FROM listening_session
              WHERE date_time_end >= now() - make_interval(days => $4)
              GROUP BY stream_id, ip_address
              UNION ALL
              SELECT stream_id, $6::float8 AS points
              FROM users_streams
            ) listener_and_favorite_points
            GROUP BY stream_id
          ) sub
          WHERE s.id = sub.stream_id
            AND s.enabled = true AND s.redirect_to IS NULL AND s.banned = false AND s.closed = false
          """,
          [
            @score_half_life_days,
            @score_duration_cap_seconds,
            @score_duration_divisor,
            @score_window_days,
            @score_listener_exponent,
            @score_favorite_points
          ]
        )
      end,
      timeout: :infinity
    )

    Search.index_all()
    :ok
  end

  # ---------- CLEAN ----------

  @doc """
  Deletes the image files of redirected streams (duplicates) and sets their img to nil.
  Only executed manually, from iex: `ProgRadioApi.Streams.delete_img_of_duplicates()`.
  Prints its progress, `dry_run: true` only reports what would be deleted.
  """
  def delete_img_of_duplicates(opts \\ []) do
    dry_run = Keyword.get(opts, :dry_run, false)
    folder = "#{Application.get_env(:progradio_api, :image_path)}stream/"

    ids =
      from(s in Stream, select: s.id, where: not is_nil(s.redirect_to) and not is_nil(s.img))
      |> Repo.all()

    total = length(ids)

    # fresh listing, not the cached one of ImageImporter.list_stream_files/1 (6 hours ttl).
    # Files are named "<stream id>_<hash>_<name>" or "<stream id>.<ext>", ids are uuids (36 chars)
    files = File.ls!(folder)
    files_by_id = Enum.group_by(files, &String.slice(&1, 0, 36))

    IO.puts(
      "#{if dry_run, do: "[dry run] ", else: ""}#{total} redirected streams with an image, " <>
        "#{length(files)} files in #{folder}"
    )

    progress_every = max(div(total, 20), 1)
    initial = %{streams_with_files: 0, files: 0, bytes: 0, errors: 0}

    stats =
      ids
      |> Enum.with_index(1)
      |> Enum.reduce(initial, fn {id, index}, acc ->
        acc =
          case Map.get(files_by_id, id) do
            nil ->
              acc

            stream_files ->
              acc = %{acc | streams_with_files: acc.streams_with_files + 1}
              Enum.reduce(stream_files, acc, &delete_stream_file(folder <> &1, dry_run, &2))
          end

        if rem(index, progress_every) == 0 or index == total do
          IO.puts(
            "  #{index}/#{total} streams (#{div(index * 100, total)}%): #{acc.files} files, " <>
              "#{format_bytes(acc.bytes)}, #{acc.errors} errors"
          )
        end

        acc
      end)

    # the files are gone, img would otherwise point to a 404 instead of the placeholder
    {updated, _} =
      if dry_run or total == 0 do
        {0, nil}
      else
        ImageImporter.clear_stream_files_cache()
        from(s in Stream, where: s.id in ^ids) |> Repo.update_all(set: [img: nil])
      end

    IO.puts(
      "#{if dry_run, do: "[dry run] would have deleted", else: "Deleted"} #{stats.files} files " <>
        "(#{format_bytes(stats.bytes)}) of #{stats.streams_with_files}/#{total} streams, " <>
        "#{stats.errors} errors, #{updated} streams img set to nil"
    )

    Map.merge(stats, %{streams: total, updated: updated})
  end

  defp delete_stream_file(path, dry_run, acc) do
    size =
      case File.stat(path) do
        {:ok, %File.Stat{size: size}} -> size
        _ -> 0
      end

    case if(dry_run, do: :ok, else: File.rm(path)) do
      :ok ->
        %{acc | files: acc.files + 1, bytes: acc.bytes + size}

      {:error, reason} ->
        IO.puts("  error deleting #{path}: #{inspect(reason)}")
        %{acc | errors: acc.errors + 1}
    end
  end

  defp format_bytes(bytes) when bytes >= 1_048_576, do: "#{Float.round(bytes / 1_048_576, 1)} MB"
  defp format_bytes(bytes), do: "#{Float.round(bytes / 1024, 1)} KB"

  # ---------- CHECK ----------

  def check_disabled() do
    batch_size = 100

    query =
      from s in Stream,
        select: s,
        where:
          is_nil(s.redirect_to) and s.enabled == false and s.banned == false and s.closed == false

    Repo.transaction(
      fn ->
        query
        |> Repo.stream(max_rows: 100)
        |> StreamStd.chunk_every(batch_size)
        |> StreamStd.each(fn batch ->
          process_batch(batch)
        end)
        |> StreamStd.run()
      end,
      timeout: :infinity
    )
  end

  defp process_batch(batch) do
    changesets =
      batch
      |> Enum.map(fn stream_record ->
        {stream_record, check_working(stream_record)}
      end)
      |> Enum.filter(fn {_record, working} -> working == :ok end)
      |> Enum.map(fn {record, _working} ->
        #          changeset = Stream.changeset_enabled(record, %{enabled: true})
        #          case Repo.get(StreamOverloading, record.id) do
        #            nil -> changeset
        #            overloading -> [changeset, StreamOverloading.changeset_enabled(overloading, %{enabled: true})]
        #          end
        Stream.changeset_enabled(record, %{enabled: true})
      end)

    case update_batch(changesets) do
      {:ok, count} ->
        Logger.info("Successfully updated #{count} records in batch")

      {:error, reason} ->
        Logger.error("Failed to update batch: #{inspect(reason)}")
    end
  end

  defp update_batch(changesets) when changesets == [], do: {:ok, 0}

  defp update_batch(changesets) do
    multi =
      changesets
      |> Enum.with_index()
      |> Enum.reduce(Multi.new(), fn {changeset, idx}, multi ->
        Multi.update(multi, {:stream, idx}, changeset)
      end)

    case Repo.transaction(multi) do
      {:ok, results} ->
        {:ok, map_size(results)}

      {:error, _name, changeset, _changes} ->
        {:error, changeset}
    end
  end

  defp check_working(e) do
    try do
      task = Task.async(fn -> ProgRadioApi.Checker.Streams.StreamTask.check(e) end)

      # long enough for the hls playlist(s) + the stream requests
      case Task.await(task, 30_000) do
        :ok -> :ok
        _ -> :error
      end
    rescue
      _ -> :error
    catch
      :exit, _ -> :error
    end
  end

  def check(initial_offset \\ 0) do
    total = count_streams_to_check()

    Logger.info("Streams to check: #{total}")

    Range.new(initial_offset, total - initial_offset, @check_batch_size)
    |> Enum.each(fn r ->
      Logger.info("Checking: #{r} to #{r + @check_batch_size}")

      @check_batch_size
      |> get_streams_to_check(r)
      |> Enum.each(fn s ->
        check_stream(s)
      end)
    end)
  end

  defp get_streams_to_check(how_many, offset) do
    query =
      from s in Stream,
        select: s,
        left_join: so in StreamOverloading,
        on: so.id == s.id,
        # where: is_nil(so.id) and s.enabled == true and s.banned == false and is_nil(s.redirect_to),
        where:
          (is_nil(so.enabled) or so.enabled != false) and s.banned == false and s.closed == false and
            is_nil(s.redirect_to),
        #        where: s.enabled == true and s.banned == false and is_nil(s.redirect_to),
        order_by: [desc: s.score],
        limit: ^how_many,
        offset: ^offset

    Repo.all(query)
  end

  defp count_streams_to_check() do
    query =
      from s in Stream,
        select: count(),
        left_join: so in StreamOverloading,
        on: so.id == s.id,
        #        where: is_nil(so.id) and s.enabled == true and s.banned == false and is_nil(s.redirect_to)
        where:
          (is_nil(so.enabled) or so.enabled != false) and s.banned == false and s.closed == false and
            is_nil(s.redirect_to)

    Repo.one(query)
  end

  defp check_stream(stream) do
    stream_check = Repo.get(StreamCheck, stream.id) || %StreamCheck{id: stream.id}

    params = %{
      checked_at: DateTime.utc_now() |> DateTime.truncate(:second)
    }

    params =
      if stream.img != nil do
        status =
          File.exists?("#{Application.get_env(:progradio_api, :image_path)}stream/#{stream.img}")

        Map.put(params, :img, status)
      else
        params
      end

    params =
      if stream.website != nil do
        status =
          try do
            # We put it in a task to mitigate websites that are actually audio streams
            task =
              Task.async(fn ->
                Logger.info("checking #{stream.website}")

                try do
                  stream.website
                  |> Req.get!(receive_timeout: @check_timeout)
                  |> Map.get(:status)
                rescue
                  _ -> 666
                end
              end)

            Task.await(task, @check_task_timeout)
          rescue
            _ -> 666
          catch
            :exit, _ ->
              666
          end

        Map.put(params, :website, status == 200)
      else
        params
      end

    params =
      if stream.website != nil and String.starts_with?(stream.website, "http://") do
        status =
          try do
            # We put it in a task to mitigate websites that are actually audio streams
            task =
              Task.async(fn ->
                Logger.info("checking ssl #{stream.website}")

                try do
                  stream.website
                  |> String.replace("http://", "https://", global: false)
                  |> Req.get!(receive_timeout: @check_timeout)
                  |> Map.get(:status)
                rescue
                  _ -> 666
                end
              end)

            Task.await(task, @check_task_timeout)
          rescue
            _ -> 666
          catch
            :exit, _ ->
              666

            _ ->
              666
          end

        Map.put(params, :website_ssl, status == 200)
      else
        params
      end

    params =
      if stream.stream_url != nil do
        status =
          try do
            # We put it in a task to not really dealing with streams
            task =
              Task.async(fn ->
                Logger.info("checking stream #{stream.stream_url}")

                try do
                  stream.website
                  |> Req.get!(receive_timeout: @check_timeout)
                  |> Map.get(:status)
                rescue
                  _ -> 666
                end
              end)

            Task.await(task)
          rescue
            _ -> 666
          catch
            :exit, _ ->
              666
          end

        # for now, we only check 404 for simplicity
        if status == 404 do
          Map.put(params, :stream_url, false)
        else
          Map.put(params, :stream_url, nil)
        end
      else
        params
      end

    stream_check
    |> StreamCheck.changeset(params)
    |> Repo.insert_or_update()
  end

  # ---------- TAGS CLASSIFICATION ----------

  @doc """
  Splits the tags of every stream into its genres and its other tags, dropping the
  useless ones (see ProgRadioApi.Importer.Classifiers.TagsClassifier). Run manually:

      ProgRadioApi.Streams.classify_all_tags()

  Re-runnable: the current genres are classified again along with the tags, so a
  second run does not lose them. Returns the number of updated streams.
  """
  def classify_all_tags(batch_size \\ 1000) do
    classify_tags_batch(nil, batch_size, 0)
  end

  defp classify_tags_batch(last_id, batch_size, count) do
    query =
      from(s in Stream,
        select: {s.id, s.tags, s.genres},
        order_by: s.id,
        limit: ^batch_size
      )

    query = if last_id, do: where(query, [s], s.id > ^last_id), else: query

    case Repo.all(query) do
      [] ->
        Logger.info("Tags classification done, #{count} streams updated")
        count

      rows ->
        changes =
          rows
          |> Enum.map(fn {id, tags, genres} ->
            {new_genres, new_tags} =
              [genres, tags]
              |> Enum.reject(&is_nil/1)
              |> Enum.join(",")
              |> ProgRadioApi.Importer.Classifiers.TagsClassifier.classify()

            {id, tags, genres, new_tags, new_genres}
          end)
          |> Enum.reject(fn {_id, tags, genres, new_tags, new_genres} ->
            tags == new_tags and genres == new_genres
          end)

        if changes != [] do
          Repo.query!(
            """
            UPDATE stream AS s SET tags = v.tags, genres = v.genres
            FROM unnest($1::uuid[], $2::text[], $3::text[]) AS v(id, tags, genres)
            WHERE s.id = v.id
            """,
            [
              Enum.map(changes, fn {id, _, _, _, _} -> Ecto.UUID.dump!(id) end),
              Enum.map(changes, fn {_, _, _, new_tags, _} -> new_tags end),
              Enum.map(changes, fn {_, _, _, _, new_genres} -> new_genres end)
            ]
          )
        end

        count = count + length(changes)
        Logger.info("Tags classification: #{count} streams updated so far")

        {last_id, _tags, _genres} = List.last(rows)
        classify_tags_batch(last_id, batch_size, count)
    end
  end
end
