defmodule ProgRadioApiWeb.SongController do
  import ProgRadioApiWeb.Utils.Controller, only: [send_error: 1]
  use ProgRadioApiWeb, :controller

  alias ProgRadioApi.Songs

  # ---------- GET ----------

  def popular(%{params: conn_params} = conn, _params) do
    songs = Songs.get_popular()

    render(conn, "popular.json",
      songs: songs,
      timestamp: System.os_time(:microsecond)
    )
  end
end
