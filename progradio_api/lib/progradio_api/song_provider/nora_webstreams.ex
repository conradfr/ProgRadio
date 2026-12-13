defmodule ProgRadioApi.SongProvider.NoraWebstreams do
  alias ProgRadioApi.SongProvider
  alias ProgRadioApi.SongProvider.GenericLoveradio

  @behaviour ProgRadioApi.SongProvider

  @stream_ids %{
    "nora_webstreams_livestream" => 117,
    "nora_webstreams_oldies" => 33,
    "nora_webstreams_80er" => 32,
    "nora_webstreams_oldie_party" => 259,
    "nora_webstreams_christmas" => 78
  }

  @impl true
  defdelegate has_custom_refresh(name), to: GenericLoveradio

  @impl true
  defdelegate get_refresh(name, data, default_refresh), to: GenericLoveradio

  @impl true
  def get_data(name, _last_data, _db_song_data) do
    id =
      name
      |> SongProvider.get_stream_code_name_from_channel()
      |> SongProvider.get_id_from_list(@stream_ids)

    GenericLoveradio.get_data("norawebstreams", id)
  end

  @impl true
  defdelegate get_song(name, data, last_song), to: GenericLoveradio
end
