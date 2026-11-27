defmodule ProgRadioApiWeb.SongController do
  use ProgRadioApiWeb, :controller

  alias ProgRadioApi.Songs

  # ---------- GET ----------

  def popular(%{params: _conn_params} = conn, _params) do
    songs = Songs.get_popular()

    render(conn, "popular.json",
      songs: songs,
      timestamp: System.os_time(:microsecond)
    )
  end
end
