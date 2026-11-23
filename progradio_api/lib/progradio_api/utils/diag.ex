defmodule ProgRadioDiag do
  @moduledoc false
  # Temporary diagnostics, to paste into the remote iex of the node. Read only, nothing is changed
  # (except the gc forced by zeno(n, gc: true)).
  #
  #   ProgRadioDiag.run()   memory: vm, per process type, per supervision tree, largest processes,
  #                         mailboxes, binaries, finch pools, song servers
  #   ProgRadioDiag.cpu()   cpu: scheduler utilization, reductions per process type, gc,
  #                         microstate accounting (~15 s)
  #   ProgRadioDiag.tls()   tls connections per owner, memory and data received (~5 s)
  #   ProgRadioDiag.zeno()  zeno song servers: hibernated or awake, heap / old heap, mailbox, and the
  #                         size of the tracker state copied by each Presence.list (per shard)
  #                         zeno(5, gc: true) also forces a gc of the 5 largest (what is garbage)
  #
  # When done: :code.purge(ProgRadioDiag); :code.delete(ProgRadioDiag)

  @mb 1_048_576
  @song_server_call {ProgRadioApi.SongServer, :init, 1}
  @persistent_topics_cache_key "song_manager_persistent_topics"
  @finch_names [
    Req.Finch,
    ProgRadioApi.Finch,
    ProgRadioApi.Finch.SongHttps,
    ProgRadioApi.Finch.SongHttp,
    ProgRadioApi.Finch.HlsHttps,
    ProgRadioApi.Finch.HlsHttp,
    ProgRadioApi.Finch.IcecastHttps,
    ProgRadioApi.Finch.IcecastHttp
  ]

  # ---------- entry points ----------

  def run(n \\ 15) do
    memory()
    by_type(n)
    by_tree(n)
    top(n)
    queues(10)
    binaries(10)
    finch()
    song_servers()
    :ok
  end

  def cpu(ms \\ 5_000, n \\ 20) do
    utilization(ms)
    reductions(ms, n)
    msacc(ms)
    :ok
  end

  # ---------- memory ----------

  def memory do
    header("vm memory")
    table(["kind", "MB"], for({k, v} <- :erlang.memory(), do: [k, mb(v)]))

    header("vm counts")

    table(["what", "value"], [
      ["processes", :erlang.system_info(:process_count)],
      ["process limit", :erlang.system_info(:process_limit)],
      ["ports", :erlang.system_info(:port_count)],
      ["ets tables", length(:ets.all())],
      ["schedulers online", :erlang.system_info(:schedulers_online)],
      ["dirty cpu schedulers online", :erlang.system_info(:dirty_cpu_schedulers_online)],
      [
        "logical processors available",
        inspect(:erlang.system_info(:logical_processors_available))
      ]
    ])
  end

  # memory summed per kind of process ($initial_call), whatever its name
  def by_type(n \\ 15) do
    header("memory per process type (top #{n})")

    infos()
    |> Enum.group_by(fn {_pid, info} -> label(info) end, fn {_pid, info} -> info[:memory] end)
    |> memory_table("type", n)
  end

  # memory summed per first named ancestor (supervision tree the process belongs to)
  def by_tree(n \\ 15) do
    header("memory per supervision tree (first named ancestor, top #{n})")

    infos()
    |> Enum.group_by(fn {_pid, info} -> tree(info) end, fn {_pid, info} -> info[:memory] end)
    |> memory_table("tree", n)
  end

  def top(n \\ 15) do
    header("largest processes (top #{n})")

    rows =
      infos()
      |> Enum.sort_by(fn {_pid, info} -> info[:memory] end, :desc)
      |> Enum.take(n)
      |> Enum.map(fn {pid, info} ->
        [inspect(pid), mb(info[:memory]), info[:message_queue_len], name(info), tree(info)]
      end)

    table(["pid", "MB", "mailbox", "name / type", "tree"], rows)
  end

  def queues(n \\ 10) do
    header("largest mailboxes (top #{n})")

    rows =
      infos()
      |> Enum.filter(fn {_pid, info} -> info[:message_queue_len] > 0 end)
      |> Enum.sort_by(fn {_pid, info} -> info[:message_queue_len] end, :desc)
      |> Enum.take(n)
      |> Enum.map(fn {pid, info} ->
        [inspect(pid), info[:message_queue_len], mb(info[:memory]), name(info), tree(info)]
      end)

    if rows == [],
      do: IO.puts("(no message waiting)"),
      else: table(["pid", "mailbox", "MB", "name / type", "tree"], rows)
  end

  # refc binaries referenced by the processes (not part of their own memory)
  def binaries(n \\ 10) do
    header("processes referencing the most binary memory (top #{n})")

    rows =
      for {pid, bytes, _attrs} <- :recon.proc_count(:binary_memory, n),
          info when info != nil <- [Process.info(pid, info_keys())] do
        [inspect(pid), mb(bytes), name(info), tree(info)]
      end

    table(["pid", "binary MB", "name / type", "tree"], rows)
  end

  def finch do
    header("finch instances")

    rows =
      for name <- @finch_names do
        sup = Module.concat(name, PoolSupervisor)

        [
          inspect(name),
          safe(fn -> Registry.count(name) end),
          safe(fn ->
            name |> Registry.select([{{:"$1", :_, :_}, [], [:"$1"]}]) |> Enum.uniq() |> length()
          end),
          safe(fn -> DynamicSupervisor.count_children(sup).active end),
          safe(fn -> sup |> Process.whereis() |> Process.info(:memory) |> elem(1) |> mb() end)
        ]
      end

    table(["finch", "pools", "hosts", "pool sups", "sup MB"], rows)

    IO.puts(
      "Req.FinchSupervisor children (finch instances started by Req for connect_options): " <>
        safe(fn -> DynamicSupervisor.count_children(Req.FinchSupervisor).active end)
    )
  end

  def song_servers(n \\ 5) do
    header("song servers")

    servers =
      for {pid, info} <- infos(), initial_call(info) == @song_server_call do
        {pid, info[:memory], Registry.keys(SongProviderRegistry, pid) |> List.first()}
      end

    if servers == [] do
      IO.puts("(none)")
    else
      mems = servers |> Enum.map(&elem(&1, 1)) |> Enum.sort()

      table(["count", "total MB", "min KB", "median KB", "p90 KB", "p99 KB", "max KB"], [
        [
          length(mems),
          mb(Enum.sum(mems)),
          kb(hd(mems)),
          kb(percentile(mems, 0.5)),
          kb(percentile(mems, 0.9)),
          kb(percentile(mems, 0.99)),
          kb(List.last(mems))
        ]
      ])

      persistent =
        case safe_value(fn ->
               :persistent_term.get({ProgRadioApi.SongManager, :persistent_topics}, nil)
             end) ||
               safe_value(fn -> ProgRadioApi.Cache.get!(@persistent_topics_cache_key) end) do
          %MapSet{} = topics -> topics
          _ -> MapSet.new()
        end

      IO.puts("")

      servers
      |> Enum.group_by(
        fn {_pid, _mem, topic} -> MapSet.member?(persistent, topic) end,
        &elem(&1, 1)
      )
      |> Enum.map(fn {persistent?, ms} ->
        [
          if(persistent?, do: "persistent", else: "not persistent"),
          length(ms),
          mb(Enum.sum(ms)),
          kb(div(Enum.sum(ms), length(ms)))
        ]
      end)
      |> then(&table(["kind", "count", "MB", "avg KB"], &1))

      # provider modules of the largest ones (state read with a timeout, only for those)
      largest =
        servers
        |> Enum.sort_by(&elem(&1, 1), :desc)
        |> Enum.take(200)
        |> Enum.flat_map(fn {pid, mem, topic} ->
          case get_state(pid) do
            %{} = state -> [{pid, mem, topic, state}]
            _ -> []
          end
        end)

      IO.puts("\nprovider modules of the #{length(largest)} largest:")

      largest
      |> Enum.group_by(fn {_, _, _, state} -> inspect(Map.get(state, :module)) end, &elem(&1, 1))
      |> memory_table("module", 15)

      IO.puts("\nstate fields of the #{n} largest (KB, flat size):")

      for {pid, mem, topic, state} <- Enum.take(largest, n) do
        fields =
          state
          |> Map.to_list()
          |> Enum.map(fn {k, v} ->
            {k, :erts_debug.flat_size(v) * :erlang.system_info(:wordsize)}
          end)
          |> Enum.sort_by(&elem(&1, 1), :desc)
          |> Enum.take(6)
          |> Enum.map_join(", ", fn {k, bytes} -> "#{k}=#{kb(bytes)}" end)

        IO.puts("#{inspect(pid)} #{mb(mem)} MB #{topic}\n    #{fields}")
      end
    end

    :ok
  end

  # Zeno song servers (push): hibernated or awake, heap / old heap, mailbox. gc: true also forces a
  # garbage collection of the n largest (the only change done by this module) to see what is garbage.
  def zeno(n \\ 5, opts \\ []) do
    header("zeno song servers")
    ws = :erlang.system_info(:wordsize)

    keys = [
      :memory,
      :heap_size,
      :total_heap_size,
      :message_queue_len,
      :current_function,
      :binary,
      :garbage_collection
    ]

    servers =
      for {topic, pid} <-
            Registry.select(SongProviderRegistry, [{{:"$1", :"$2", :_}, [], [{{:"$1", :"$2"}}]}]),
          String.contains?(topic, ["zeno.fm", "zenolive.com"]),
          info when info != nil <- [Process.info(pid, keys)],
          do: {topic, pid, Map.new(info)}

    if servers == [] do
      IO.puts("(none)")
    else
      mems = servers |> Enum.map(fn {_, _, i} -> i.memory end) |> Enum.sort()

      table(["count", "total MB", "min KB", "median KB", "p90 KB", "p99 KB", "max KB"], [
        [
          length(mems),
          mb(Enum.sum(mems)),
          kb(hd(mems)),
          kb(percentile(mems, 0.5)),
          kb(percentile(mems, 0.9)),
          kb(percentile(mems, 0.99)),
          kb(List.last(mems))
        ]
      ])

      IO.puts("")

      servers
      |> Enum.group_by(fn {_, _, i} -> {zeno_status(i), i.message_queue_len > 0} end, fn {_, _, i} ->
        i.memory
      end)
      |> Enum.sort_by(fn {_, ms} -> -Enum.sum(ms) end)
      |> Enum.map(fn {{status, mailbox?}, ms} ->
        [
          status,
          if(mailbox?, do: "yes", else: "no"),
          length(ms),
          mb(Enum.sum(ms)),
          kb(div(Enum.sum(ms), length(ms)))
        ]
      end)
      |> then(&table(["status", "mailbox not empty", "count", "MB", "avg KB"], &1))

      largest = servers |> Enum.sort_by(fn {_, _, i} -> -i.memory end) |> Enum.take(n)

      IO.puts("\nlargest (#{n}), old heap = total heap - heap:")

      largest
      |> Enum.map(fn {topic, pid, i} ->
        [
          pid,
          kb(i.memory),
          kb(i.heap_size * ws),
          kb((i.total_heap_size - i.heap_size) * ws),
          i.message_queue_len,
          kb(i.binary |> Enum.map(&elem(&1, 1)) |> Enum.sum()),
          i.garbage_collection[:minor_gcs],
          zeno_status(i),
          topic
        ]
      end)
      |> then(
        &table(
          [
            "pid",
            "memory KB",
            "heap KB",
            "old heap KB",
            "mailbox",
            "binaries KB",
            "minor gcs",
            "status",
            "topic"
          ],
          &1
        )
      )

      if opts[:gc] do
        IO.puts("\nafter a forced gc:")

        largest
        |> Enum.map(fn {topic, pid, i} ->
          :erlang.garbage_collect(pid)

          after_gc =
            case Process.info(pid, :memory) do
              {:memory, m} -> kb(m)
              nil -> "dead"
            end

          [pid, kb(i.memory), after_gc, topic]
        end)
        |> then(&table(["pid", "before KB", "after KB", "topic"], &1))
      end
    end

    # what each Presence.list/1 copies into the caller: the shard of the topic replies with its whole
    # state, so one call copies one shard row (Presence pool_size, see runtime.exs)
    header("tracker state copied by each Presence.list, per shard (KB, flat size)")
    presence_shards(ws)

    :ok
  end

  @tracker_fields [:context, :clouds, :delta, :range, :replicas]

  defp presence_shards(ws) do
    # the tracker stores its pool size in its ETS table (Phoenix.Tracker.pool_size/1 is private)
    case safe_value(fn -> :ets.lookup(ProgRadioApiWeb.Presence, :pool_size) end) do
      [{:pool_size, pool_size}] ->
        sizes =
          for n <- 0..(pool_size - 1) do
            shard = Phoenix.Tracker.Shard.name_for_number(ProgRadioApiWeb.Presence, n)

            case safe_value(fn -> :sys.get_state(shard, 5_000).presences end) do
              %{} = presences ->
                fields =
                  Enum.map(@tracker_fields, &(:erts_debug.flat_size(Map.get(presences, &1)) * ws))

                count = safe_value(fn -> :ets.info(presences.values, :size) end)
                {n, count, fields, :erts_debug.flat_size(presences) * ws}

              _ ->
                {n, nil, nil, nil}
            end
          end

        blanks = List.duplicate("", length(@tracker_fields))

        rows =
          Enum.map(sizes, fn
            {n, count, nil, nil} ->
              [n, count || "-"] ++ blanks ++ ["n/a"]

            {n, count, fields, total} ->
              [n, count || "-"] ++ Enum.map(fields, &kb/1) ++ [kb(total)]
          end)

        totals = for {_, _, _, t} <- sizes, is_integer(t), do: t

        summary =
          if totals == [],
            do: [],
            else: [
              ["max", ""] ++ blanks ++ [kb(Enum.max(totals))],
              ["all", ""] ++ blanks ++ [kb(Enum.sum(totals))]
            ]

        table(["shard", "presences"] ++ @tracker_fields ++ ["total"], rows ++ summary)
        IO.puts("pool size #{pool_size}: a Presence.list copies one shard (the row of its topic)")

      _ ->
        IO.puts("(tracker not available)")
    end
  end

  defp zeno_status(%{current_function: {:gen_server, :loop_hibernate, _}}), do: "hibernated"
  defp zeno_status(%{current_function: {:erlang, :hibernate, _}}), do: "hibernated"
  defp zeno_status(%{current_function: {:gen_server, :loop, _}}), do: "awake"
  defp zeno_status(%{current_function: other}), do: inspect(other)

  # ---------- cpu ----------

  def utilization(ms \\ 5_000) do
    seconds = max(div(ms, 1000), 1)
    header("scheduler utilization over #{seconds} s")
    util = :scheduler.utilization(seconds)

    rows =
      for({:total, v, _} <- util, do: ["total", pct(v), "", ""]) ++
        for({:weighted, v, _} <- util, do: ["weighted", pct(v), "", ""]) ++
        for type <- [:normal, :cpu, :io],
            values <- [for({^type, _id, v, _} <- util, do: v)],
            values != [] do
          [type, pct(Enum.sum(values) / length(values)), pct(Enum.max(values)), length(values)]
        end

    table(["schedulers", "avg", "max", "count"], rows)
  end

  # reductions done during the window, per process type. Processes that exited during the window
  # are not counted (short tasks): see the spawned / exited counts
  def reductions(ms \\ 5_000, n \\ 20) do
    header("reductions per process type over #{ms} ms (top #{n})")

    {gc_count1, gc_words1, _} = :erlang.statistics(:garbage_collection)
    before = Map.new(infos([:reductions]), fn {pid, info} -> {pid, info[:reductions]} end)
    Process.sleep(ms)
    now = infos([:reductions, :dictionary, :initial_call])
    {gc_count2, gc_words2, _} = :erlang.statistics(:garbage_collection)

    deltas =
      for {pid, info} <- now, do: {label(info), info[:reductions] - Map.get(before, pid, 0)}

    total = deltas |> Enum.map(&elem(&1, 1)) |> Enum.sum() |> max(1)

    rows =
      deltas
      |> Enum.group_by(&elem(&1, 0), &elem(&1, 1))
      |> Enum.map(fn {type, rs} -> {type, Enum.sum(rs), length(rs)} end)
      |> Enum.sort_by(&elem(&1, 1), :desc)
      |> Enum.take(n)
      |> Enum.map(fn {type, sum, count} -> [type, sum, pct(sum / total), count] end)

    table(["type", "reductions", "share", "processes"], rows)

    born = Enum.count(now, fn {pid, _} -> not Map.has_key?(before, pid) end)
    exited = map_size(before) - (length(now) - born)
    per_second = fn value -> round(value * 1000 / ms) end

    IO.puts("""

    total reductions/s: #{per_second.(total)}
    processes spawned during the window: #{born} (#{per_second.(born)}/s), exited: #{exited}
    gc/s: #{per_second.(gc_count2 - gc_count1)}, reclaimed MB/s: #{mb(per_second.(gc_words2 - gc_words1) * :erlang.system_info(:wordsize))}
    """)
  end

  def msacc(ms \\ 5_000) do
    header("microstate accounting over #{ms} ms (% of thread time, per thread type)")
    :msacc.start(ms)
    stats = :msacc.stats()

    try do
      per_type = :msacc.stats(:type, stats)

      states =
        per_type
        |> Enum.flat_map(&Map.keys(&1.counters))
        |> Enum.uniq()
        |> Enum.sort_by(&if(&1 == :sleep, do: 1, else: 0))

      rows =
        for thread <- per_type do
          total = thread.counters |> Map.values() |> Enum.sum() |> max(1)

          [
            Map.get(thread, :type)
            | for(state <- states, do: pct(Map.get(thread.counters, state, 0) / total))
          ]
        end

      table(["thread" | states], rows)
    rescue
      _ -> :msacc.print(stats)
    end
  end

  # ---------- tls ----------

  # tls connections grouped by the process using them (its owner), with what they receive:
  # an owner that is dead or a connection receiving all the time (audio) is a leak
  def tls(ms \\ 5_000, n \\ 15) do
    header("tls connections per owner over #{ms} ms")

    before =
      for {pid, info} <- infos([:links, :reductions, :dictionary, :initial_call]),
          initial_call(info) == {:ssl_gen_statem, :init, 1},
          into: %{} do
        port = Enum.find(info[:links], &is_port/1)
        {pid, %{port: port, input: port_input(port), reductions: info[:reductions]}}
      end

    Process.sleep(ms)
    seconds = ms / 1000

    conns =
      Enum.flat_map(before, fn {pid, b} ->
        case Process.info(pid, [:memory, :reductions, :monitors]) do
          nil ->
            []

          info ->
            owner =
              Enum.find_value(info[:monitors], fn
                {:process, p} when is_pid(p) -> p
                _ -> nil
              end)

            {owner_name, owner_tree, host} = owner_info(owner)

            [
              %{
                pid: pid,
                memory: info[:memory],
                reductions: info[:reductions] - b.reductions,
                rate: (port_input(b.port) - b.input) / seconds,
                owner: owner_name,
                tree: owner_tree,
                host: host,
                peer: peer(b.port)
              }
            ]
        end
      end)

    total_reductions = conns |> Enum.map(& &1.reductions) |> Enum.sum() |> max(1)

    conns
    |> Enum.group_by(&{&1.owner, &1.tree})
    |> Enum.map(fn {{owner, tree}, cs} ->
      {owner, tree, length(cs), Enum.sum(Enum.map(cs, & &1.memory)),
       Enum.sum(Enum.map(cs, & &1.rate)), Enum.sum(Enum.map(cs, & &1.reductions)),
       Enum.count(cs, &(&1.rate > 1024))}
    end)
    |> Enum.sort_by(&elem(&1, 3), :desc)
    |> Enum.map(fn {owner, tree, count, mem, rate, reds, receiving} ->
      [
        owner,
        tree,
        count,
        mb(mem),
        kb(div(mem, count)),
        kb(round(rate)),
        receiving,
        pct(reds / total_reductions)
      ]
    end)
    |> then(
      &table(
        [
          "owner",
          "owner tree",
          "count",
          "MB",
          "avg KB",
          "KB/s in",
          "receiving >1KB/s",
          "reductions"
        ],
        &1
      )
    )

    IO.puts("\nclosed during the window: #{map_size(before) - length(conns)}")
    IO.puts("\nreceiving the most (top #{n}):")

    conns
    |> Enum.sort_by(& &1.rate, :desc)
    |> Enum.take(n)
    |> Enum.map(fn c ->
      [inspect(c.pid), mb(c.memory), kb(round(c.rate)), c.owner, c.tree, c.host, c.peer]
    end)
    |> then(&table(["pid", "MB", "KB/s in", "owner", "owner tree", "finch pool", "peer"], &1))

    IO.puts("\nlargest (top #{n}):")

    conns
    |> Enum.sort_by(& &1.memory, :desc)
    |> Enum.take(n)
    |> Enum.map(fn c ->
      [inspect(c.pid), mb(c.memory), kb(round(c.rate)), c.owner, c.tree, c.host, c.peer]
    end)
    |> then(&table(["pid", "MB", "KB/s in", "owner", "owner tree", "finch pool", "peer"], &1))

    :ok
  end

  defp owner_info(nil), do: {"(no owner)", "-", "-"}

  defp owner_info(owner) do
    case Process.info(owner, info_keys()) do
      nil ->
        {"(dead owner)", "-", "-"}

      info ->
        # an idle finch connection is owned by its pool, registered under {scheme, host, port}
        host =
          Enum.find_value(@finch_names, "-", fn finch ->
            case safe_value(fn -> Registry.keys(finch, owner) end) do
              [key | _] -> "#{inspect(finch)} #{inspect(key)}"
              _ -> nil
            end
          end)

        {name(info), tree(info), host}
    end
  end

  defp port_input(nil), do: 0

  # bytes received by the socket (tcp level, encrypted)
  defp port_input(port) do
    case :inet.getstat(port, [:recv_oct]) do
      {:ok, [recv_oct: bytes]} -> bytes
      _ -> 0
    end
  end

  defp peer(nil), do: "-"

  defp peer(port) do
    case :inet.peername(port) do
      {:ok, {ip, port_number}} -> "#{:inet.ntoa(ip)}:#{port_number}"
      _ -> "-"
    end
  end

  # ---------- helpers ----------

  defp info_keys, do: [:memory, :message_queue_len, :registered_name, :dictionary, :initial_call]

  # processes that exited in between are skipped
  defp infos(keys \\ info_keys()) do
    Enum.flat_map(Process.list(), fn pid ->
      case Process.info(pid, keys) do
        nil -> []
        info -> [{pid, info}]
      end
    end)
  end

  defp initial_call(info), do: (info[:dictionary] || [])[:"$initial_call"] || info[:initial_call]

  defp label(info) do
    case initial_call(info) do
      {m, f, a} -> String.slice("#{inspect(m)}.#{f}/#{a}", 0, 90)
      other -> inspect(other)
    end
  end

  defp name(info) do
    case info[:registered_name] do
      name when is_atom(name) and name not in [nil, []] -> inspect(name)
      _ -> label(info)
    end
  end

  defp tree(info) do
    ancestors = (info[:dictionary] || [])[:"$ancestors"] || []

    case Enum.find(ancestors, &is_atom/1) do
      nil -> if ancestors == [], do: "-", else: "(unnamed ancestors)"
      name -> inspect(name)
    end
  end

  defp memory_table(groups, title, n) do
    rows =
      groups
      |> Enum.map(fn {key, ms} -> {key, Enum.sum(ms), length(ms), Enum.max(ms)} end)
      |> Enum.sort_by(&elem(&1, 1), :desc)
      |> Enum.take(n)
      |> Enum.map(fn {key, sum, count, max} ->
        [key, mb(sum), count, kb(div(sum, count)), kb(max)]
      end)

    table([title, "MB", "count", "avg KB", "max KB"], rows)
  end

  defp get_state(pid) do
    :sys.get_state(pid, 2_000)
  catch
    _, _ -> nil
  end

  defp safe(fun), do: to_string(safe_value(fun) || "-")

  defp safe_value(fun) do
    fun.()
  rescue
    _ -> nil
  catch
    _, _ -> nil
  end

  defp percentile(sorted, p),
    do: Enum.at(sorted, min(length(sorted) - 1, trunc(p * length(sorted))))

  defp mb(bytes), do: :erlang.float_to_binary(bytes / @mb, decimals: 1)
  defp kb(bytes), do: :erlang.float_to_binary(bytes / 1024, decimals: 1)
  defp pct(ratio), do: :erlang.float_to_binary(ratio * 100.0, decimals: 1) <> "%"

  defp header(title), do: IO.puts("\n== #{title} ==")

  # first column left aligned, the others right aligned
  defp table(head, rows) do
    rows = Enum.map([head | rows], fn row -> Enum.map(row, &cell/1) end)

    widths =
      rows
      |> Enum.zip_with(& &1)
      |> Enum.map(fn column -> column |> Enum.map(&String.length/1) |> Enum.max() end)

    Enum.each(rows, fn [first | rest] ->
      [w | ws] = widths

      [String.pad_trailing(first, w) | Enum.zip_with(rest, ws, &String.pad_leading/2)]
      |> Enum.join("  ")
      |> String.trim_trailing()
      |> IO.puts()
    end)
  end

  defp cell(value) when is_binary(value), do: value
  defp cell(value) when is_atom(value) or is_number(value), do: to_string(value)
  defp cell(value), do: inspect(value)
end
