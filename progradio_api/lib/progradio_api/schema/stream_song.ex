defmodule ProgRadioApi.StreamSong do
  use Ecto.Schema
  alias ProgRadioApi.Stream
  alias ProgRadioApi.Repo

  schema "stream_song" do
    field(:code_name, :string)
    field(:enabled, :boolean)
    has_many(:stream, Stream)
  end

  @spec update_retries_status(integer, boolean) :: any
  def update_retries_status(id, increment) do
    query =
      case increment do
        # no write when already at 0
        false -> "UPDATE stream_song SET retries = 0 WHERE id = $1 AND retries <> 0;"
        true -> "UPDATE stream_song SET retries = retries + 1 WHERE id = $1;"
      end

    Repo.query(query, [id])
  end
end
