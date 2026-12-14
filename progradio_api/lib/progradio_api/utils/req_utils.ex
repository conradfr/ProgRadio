defmodule ProgRadioApi.Utils.ReqUtils do
  @default_timeout 15_000
  @max_redirects 5

  # ----- Pools started once with the application -----

  # when connect_options are given Req starts (or tries to start) a Finch pool at each request,
  # which is costly for the requests done all the time (live songs): these ones use pools started with the application
  # the connect timeout and the tls options are part of the pool, they can't be set per request anymore
  @pools %{
    # tls options are only valid for https, hence the two pools
    song_https: [name: ProgRadioApi.Finch.SongHttps, timeout: 5_000, tls_opts: true],
    song_http: [name: ProgRadioApi.Finch.SongHttp, timeout: 5_000, tls_opts: false],
    # certificates verified (see verified_tls_transport_opts/0), only possible for https: two pools
    hls_https: [name: ProgRadioApi.Finch.HlsHttps, timeout: 7_500, tls_opts: :verify],
    hls_http: [name: ProgRadioApi.Finch.HlsHttp, timeout: 7_500, tls_opts: false],
    # metadata read from the streams themselves (icecast library): thousands of hosts and no connection reuse
    # as the stream is never read entirely, so the pool of a host is stopped when it is not used anymore
    icecast_https: [
      name: ProgRadioApi.Finch.IcecastHttps,
      timeout: 5_000,
      tls_opts: true,
      max_idle_time: 60_000
    ],
    icecast_http: [
      name: ProgRadioApi.Finch.IcecastHttp,
      timeout: 5_000,
      tls_opts: false,
      max_idle_time: 60_000
    ]
  }

  # same pool options as the ones Req builds from connect_options
  def pool_child_specs() do
    for {_key, pool} <- @pools do
      transport_opts = [timeout: pool[:timeout]] ++ tls_transport_opts(pool[:tls_opts])

      pool_opts =
        [protocols: [:http1], conn_opts: [transport_opts: transport_opts]] ++
          if(pool[:max_idle_time], do: [pool_max_idle_time: pool[:max_idle_time]], else: [])

      Supervisor.child_spec({Finch, name: pool[:name], pools: %{default: pool_opts}},
        id: pool[:name]
      )
    end
  end

  # same as get_options/1 but for a pre-started pool instead of connect_options: the pool itself is
  # set by put_pools/2 (Req.new(...) |> ReqUtils.put_pools(:song))
  def get_song_options(opts \\ []) do
    [
      headers: [{"Cache-Control", "no-cache"}, {"Pragma", "no-cache"}],
      redirect: true,
      max_redirects: @max_redirects
    ]
    |> Keyword.merge(opts)
  end

  @pool_pairs %{
    song: {@pools.song_https[:name], @pools.song_http[:name]},
    hls: {@pools.hls_https[:name], @pools.hls_http[:name]},
    icecast: {@pools.icecast_https[:name], @pools.icecast_http[:name]}
  }

  # Pool picked per request by a step, not by the :finch option: Req runs the request steps
  # again for each redirect (Req.Steps.redirect/1 -> Req.Request.run_request/1), so a redirect to
  # the other scheme lands in the pool of that scheme (instead of :gen_tcp badarg for https -> http,
  # or a pool with Mint default options in the http instance for http -> https)
  def put_pools(%Req.Request{} = request, kind) when is_map_key(@pool_pairs, kind) do
    Req.Request.append_request_steps(request, named_pool: &put_pool(&1, kind))
  end

  defp put_pool(%Req.Request{url: url} = request, kind) do
    {https, http} = Map.fetch!(@pool_pairs, kind)
    name = if url.scheme == "https", do: https, else: http
    # other :finch options (pool_tag...) kept
    finch = request.options |> Map.get(:finch, []) |> Keyword.put(:name, name)
    Req.Request.put_option(request, :finch, finch)
  end

  # value of the :finch option of the Req adapter of the icecast library: the library calls Req.get/2
  # itself, no step can be added, a redirect to the other scheme stays in this pool
  def get_icecast_finch_for(url) do
    case URI.parse(url) do
      %URI{scheme: "https"} -> [name: @pools.icecast_https[:name]]
      _ -> [name: @pools.icecast_http[:name]]
    end
  end

  # tls only options, :gen_tcp exits with :badarg if they are given for a plain http url
  defp tls_transport_opts(true) do
    [
      middlebox_comp_mode: false,
      verify: :verify_none,
      ciphers: ciphers_with_rsa()
    ]
  end

  defp tls_transport_opts(:verify), do: verified_tls_transport_opts()
  defp tls_transport_opts(_), do: []

  # Same ciphers as Mint's defaults + the 4 AES ones with the old RSA key exchange, last in the list.
  # Some stream servers (flumotion...) only accept these: without them the tls handshake fails, even
  # with verify_none, while the stream plays fine in a browser.
  defp ciphers_with_rsa() do
    default =
      :ssl.filter_cipher_suites(:ssl.cipher_suites(:default, :"tlsv1.3"),
        key_exchange: &(&1 not in [:ecdh_ecdsa, :ecdh_rsa])
      )

    rsa =
      :ssl.filter_cipher_suites(:ssl.cipher_suites(:all, :"tlsv1.2"),
        key_exchange: &(&1 == :rsa),
        # no sha1, md5
        mac: &(&1 in [:aead, :sha256])
      )

    default ++ rsa
  end

  # Certificates verified, from the castore file instead of Mint's defaults (cacerts list + partial_chain
  # closure holding the decoded certificates): each tls connection process then kept its own decoded
  # copy of all the CA certificates (~200 KB), the file is loaded once in the ssl cache.
  # Runtime: the file path is the one of the release.
  def verified_tls_transport_opts() do
    [
      verify: :verify_peer,
      cacertfile: CAStore.file_path(),
      # given so Mint doesn't add its own (closure over the decoded certificates). No partial chain:
      # the default of :ssl, the chain has to end with one of the CA certificates
      partial_chain: &__MODULE__.no_partial_chain/1
    ]
  end

  @doc false
  def no_partial_chain(_certs), do: :unknown_ca

  # ----- Pool started by Req at each request -----

  # connect_options are merged with the defaults instead of replacing them
  def get_options(opts \\ []) do
    {connect_opts, opts} = Keyword.pop(opts, :connect_options, [])

    default_opts = [
      headers: [{"Cache-Control", "no-cache"}, {"Pragma", "no-cache"}],
      redirect: true,
      max_redirects: @max_redirects,
      connect_options: [
        timeout: @default_timeout,
        transport_opts: tls_transport_opts(true)
      ]
    ]

    default_opts
    |> Keyword.merge(opts)
    |> Keyword.update!(:connect_options, &Keyword.merge(&1, connect_opts))
  end

  # same as get_options/1 but drops the tls options when the url is plain http
  def get_options_for(url, opts \\ []) do
    options = get_options(opts)

    case URI.parse(url) do
      %URI{scheme: "https"} ->
        options

      _ ->
        update_in(options, [:connect_options, :transport_opts], fn transport_opts ->
          Keyword.drop(transport_opts || [], Keyword.keys(tls_transport_opts(true)))
        end)
    end
  end
end
