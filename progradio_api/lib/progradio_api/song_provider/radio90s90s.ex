defmodule ProgRadioApi.SongProvider.Radio90s90s do
  alias ProgRadioApi.SongProvider
  alias ProgRadioApi.SongProvider.GenericLoveradio

  @behaviour ProgRadioApi.SongProvider

  @stream_ids %{
    "radio90s90s_livestream" => 141,
    "radio90s90s_inthemix" => 389,
    "radio90s90s_dance" => 692,
    "radio90s90s_millenium" => 791,
    "radio90s90s_eurodance" => 188,
    "radio90s90s_hiphop" => 265,
    "radio90s90s_soul_rnb" => 266,
    "radio90s90s_techno" => 261,
    "radio90s90s_grunge" => 253,
    "radio90s90s_clubhits" => 140,
    "radio90s90s_trance" => 704,
    "radio90s90s_lovesongs" => 527,
    "radio90s90s_rock" => 652,
    "radio90s90s_sommerhits" => 505,
    "radio90s90s_loveparade" => 707,
    "radio90s90s_boygroups" => 149,
    "radio90s90s_house" => 655,
    "radio90s90s_hiphop_deutsch" => 439,
    "radio90s90s_rave" => 705,
    "radio90s90s_dinnerparty" => 743,
    "radio90s90s_mayday" => 706,
    "radio90s90s_reggae" => 778,
    "radio90s90s_britpop" => 787,
    "radio90s90s_sachsen" => 779,
    "radio90s90s_nrw" => 783,
    "radio90s90s_chillout" => 796,
    "radio90s90s_hessen" => 826,
    "radio90s90s_dab+" => 683,
    "radio90s90s_ibiza" => 847,
    "radio90s90s_christmas" => 438,
    "radio90s90s_bw" => 827,
    "radio90s90s_techno_essentials" => 835,
    "radio90s90s_rnb_ballads" => 841,
    "radio90s90s_hiphop_essentials" => 853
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

    GenericLoveradio.get_data("90s90s", id)
  end

  @impl true
  defdelegate get_song(name, data, last_song), to: GenericLoveradio
end
