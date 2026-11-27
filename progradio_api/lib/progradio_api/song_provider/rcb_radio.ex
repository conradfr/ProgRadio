defmodule ProgRadioApi.SongProvider.RcbRadio do
  alias ProgRadioApi.SongProvider.GenericLesIndes
  alias ProgRadioApi.SongProvider

  @behaviour ProgRadioApi.SongProvider

  @stream_ids %{
    "rcb_radio_main" => "https://www.rcbradio.net/players/index/gettitrageplayer/idplayers/4",
    "rcb_radio_musette" => "https://www.rcbradio.net/players/index/gettitrageplayer/idplayers/8",
    "rcb_radio_country" => "https://www.rcbradio.net/players/index/gettitrageplayer/idplayers/7"
  }

  @impl true
  defdelegate has_custom_refresh(name), to: GenericLesIndes

  @impl true
  defdelegate get_refresh(name, data, default_refresh), to: GenericLesIndes

  @impl true
  def get_data(name, last_data, _db_song_data) do
    url =
      name
      |> SongProvider.get_stream_code_name_from_channel()
      |> SongProvider.get_id_from_list(@stream_ids)

    GenericLesIndes.get_data(url, name, last_data)
  end

  @impl true
  defdelegate get_song(name, data, last_song), to: GenericLesIndes
end
