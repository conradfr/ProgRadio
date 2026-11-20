defmodule ProgRadioApi.AutoUpdater.Streams do
  require Logger
  import Ecto.Query, only: [from: 2]
  alias ProgRadioApi.Repo
  alias ProgRadioApi.{Stream, StreamAutoUpdate}

  def auto_update() do
    Logger.info("Streams auto-updater: task starting ...")

    get_streams()
    |> Enum.each(fn stream ->
      ProgRadioApi.AutoUpdater.Streams.Producer.sync_notify(stream)
    end)

    :ok
  end

  # util
  def auto_update_stream(stream_id) when is_binary(stream_id) do
    query =
      from(s in Stream,
        where: s.id == ^stream_id,
        preload: [:stream_auto_update]
      )

    query
    |> Repo.all()
    |> Enum.each(fn stream ->
      ProgRadioApi.AutoUpdater.Streams.Producer.sync_notify(stream)
    end)

    :ok
  end

  defp get_streams() do
    # todo set columns
    query =
      from(s in Stream,
        join: su in StreamAutoUpdate,
        on: s.id == su.stream_id,
        where:
          s.enabled == true and s.banned == false and s.closed == false and is_nil(s.redirect_to) and
            not is_nil(su.id),
        preload: [:stream_auto_update]
      )

    streams = Repo.all(query)

    # radio12345
    query =
      from(s in Stream,
        where:
          s.enabled == true and s.banned == false and s.closed == false and is_nil(s.redirect_to) and
            (fragment("? ilike '%.radio12345.com%'", s.website) or
               fragment("? ilike '%.radio12345.com%'", s.update_url)),
        preload: [:stream_auto_update]
      )

    radio12345_streams = Repo.all(query)

    # zeno
    query =
      from(s in Stream,
        where:
          s.enabled == true and s.banned == false and s.closed == false and is_nil(s.redirect_to) and
            (fragment("? ilike '%zeno.fm/radio/%'", s.website) or
               fragment("? ilike '%zeno.fm/radio/%'", s.update_url)) and s.playing_error > 0,
        preload: [:stream_auto_update]
      )

    zeno_streams = Repo.all(query)

    streams ++ radio12345_streams ++ zeno_streams
  end
end
