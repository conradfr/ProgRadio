defmodule ProgRadioApiWeb.SongJSON do
  def popular(%{songs: songs, timestamp: timestamp}) do
    %{songs: songs, timestamp: timestamp}
  end
end
