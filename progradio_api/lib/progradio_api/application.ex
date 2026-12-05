defmodule ProgRadioApi.Application do
  # See https://hexdocs.pm/elixir/Application.html
  # for more information on OTP Applications
  @moduledoc false

  use Application

  @impl true
  def start(_type, _args) do
    :logger.add_handler(:my_sentry_handler, Sentry.LoggerHandler, %{
      config: %{
        #        capture_log_messages: true,
        #        level: :error,
        #        metadata: [:file, :line],
        #        rate_limiting: [max_events: 10, interval: _1_second = 1_000],
        #        capture_log_messages: true,
        excluded_domains: [:bandit, :thousand_island]
      }
    })

    children = [
      ProgRadioApi.Cache,
      {DNSCluster, query: Application.get_env(:progradio_api, :dns_cluster_query) || :ignore},
      {Redix,
       host: Application.get_env(:progradio_api, :redis_host),
       database: Application.get_env(:progradio_api, :redis_db),
       password: Application.get_env(:progradio_api, :redis_password),
       name: :redix},

      # Start the Finch HTTP client for sending emails
      {Finch, name: ProgRadioApi.Finch}
    ]

    # http pools of the frequent requests (live songs)
    children =
      children ++
        ProgRadioApi.Utils.ReqUtils.pool_child_specs() ++
        [
          ProgRadioApi.Repo,
          ProgRadioApiWeb.Telemetry,
          {Task.Supervisor, name: ProgRadioApi.TaskSupervisor},

          # Broadway
          {ProgRadioApi.Importer.ScheduleImporter, []},

          # Start the PubSub system (options from config :progradio_api, ProgRadioApi.PubSub in runtime.exs)
          {Phoenix.PubSub,
           [name: ProgRadioApi.PubSub] ++
             Application.get_env(:progradio_api, ProgRadioApi.PubSub, [])},
          ProgRadioApiWeb.Presence,
          {Registry, [keys: :unique, name: SongProviderRegistry]},
          {Registry, [keys: :unique, name: ScheduleProviderRegistry]},
          {DynamicSupervisor,
           strategy: :one_for_one,
           max_restarts: 20,
           max_seconds: 1,
           name: ProgRadioApi.SongDynamicSupervisor},
          {DynamicSupervisor,
           strategy: :one_for_one,
           max_restarts: 20,
           max_seconds: 1,
           name: ProgRadioApi.ScheduleDynamicSupervisor},
          ProgRadioApi.ListenersCounter,
          {Meilisearch,
           name: :search,
           endpoint: Application.get_env(:progradio_api, :meilisearch_url),
           key: Application.get_env(:progradio_api, :meilisearch_api_key),
           finch: ProgRadioApi.Finch},
          # Start a worker by calling: ProgRadioApi.Worker.start_link(arg)
          # {ProgRadioApi.Worker, arg}
          # Start to serve requests, typically the last entry

          # cron tasks
          ProgRadioApi.Scheduler,
          {Oban, Application.fetch_env!(:progradio_api, Oban)},
#          Supervisor.child_spec(
#            {Task, &ProgRadioApi.ScheduleManager.launch_schedule_servers/0},
#            id: :launch_schedule_servers
#          ),
          ProgRadioApi.Checker.CheckerSupervisor,
          ProgRadioApi.AutoUpdater.AutoUpdaterSupervisor,
          ProgRadioApiWeb.Endpoint
        ]

    children =
      children ++
        if Application.get_env(:progradio_api, :env) == :prod do
          # pre-warm the song servers of the most popular streams (prod only)
          [
            Supervisor.child_spec(
              {Task, &ProgRadioApi.SongManager.launch_most_popular_streams_song_server/0},
              id: :launch_most_popular_streams_song_server
            )
          ]
        else
          []
        end

    # See https://hexdocs.pm/elixir/Supervisor.html
    # for other strategies and supported options
    opts = [strategy: :one_for_one, name: ProgRadioApi.Supervisor]
    Supervisor.start_link(children, opts)
  end

  # Tell Phoenix to update the endpoint configuration
  # whenever the application is updated.
  @impl true
  def config_change(changed, _new, removed) do
    ProgRadioApiWeb.Endpoint.config_change(changed, removed)
    :ok
  end
end
