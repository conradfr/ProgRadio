defmodule ProgRadioApi.Songs do
  @moduledoc """
  Songs liked by the listeners (see ProgRadioApiWeb.SongChannel "like:song").
  """

  require Logger

  # last songs liked on all the streams (redis sorted set, score = last like time)
  @liked_songs_key "liked_songs"
  @liked_songs_max 100

  # ---------- DATA ----------

  # the liked songs, newest first: [%{song: "...", liked_at: unix seconds}].
  # A redis error only means no songs
  @spec get_popular() :: [%{song: String.t(), liked_at: integer()}]
  def get_popular() do
    case Redix.command(:redix, ["ZREVRANGE", @liked_songs_key, 0, -1, "WITHSCORES"]) do
      {:ok, entries} ->
        # flat list: member, score, member, score...
        entries
        |> Enum.chunk_every(2)
        |> Enum.map(fn [song, score] -> %{song: song, liked_at: parse_score(score)} end)

      {:error, error} ->
        Logger.warning("Songs - liked songs read failed: #{inspect(error)}")
        []
    end
  end

  # ---------- SAVE ----------

  # Sorted set: liking an already saved song only updates its score (dedup, moved to the newest),
  # then everything but the 100 newest is removed.
  # A redis error must not crash the caller (the channel would disconnect the user)
  @spec add_liked_song(String.t()) :: :ok
  def add_liked_song(song) when is_binary(song) do
    case Redix.transaction_pipeline(:redix, [
           ["ZADD", @liked_songs_key, System.system_time(:second), song],
           ["ZREMRANGEBYRANK", @liked_songs_key, 0, -(@liked_songs_max + 1)]
         ]) do
      {:ok, _} ->
        :ok

      {:error, error} ->
        Logger.warning("Songs - liked song save failed: #{inspect(error)}")
        :ok
    end
  end

  # ----- Internal -----

  # scores are integer unix seconds, returned as strings by redis
  @spec parse_score(String.t()) :: integer() | nil
  defp parse_score(score) do
    case Float.parse(score) do
      {value, _} -> trunc(value)
      :error -> nil
    end
  end
end
