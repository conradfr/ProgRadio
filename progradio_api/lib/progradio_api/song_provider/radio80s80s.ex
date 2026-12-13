defmodule ProgRadioApi.SongProvider.Radio80s80s do
  alias ProgRadioApi.SongProvider
  alias ProgRadioApi.SongProvider.GenericLoveradio

  @behaviour ProgRadioApi.SongProvider

  @stream_ids %{
    "radio80s80s_livestream" => 62,
    "radio80s80s_inthemix" => 558,
    "radio80s80s_love" => 85,
    "radio80s80s_italo_disco" => 283,
    "radio80s80s_italo_disco_mix" => 834,
    "radio80s80s_wave" => 284,
    "radio80s80s_dm" => 87,
    "radio80s80s_romantic_rock" => 792,
    "radio80s80s_maxis" => 596,
    "radio80s80s_funk_soul" => 517,
    "radio80s80s_soul_ballads" => 840,
    "radio80s80s_rock" => 440,
    "radio80s80s_yacht_rock" => 846,
    "radio80s80s_party" => 252,
    "radio80s80s_deutsch" => 618,
    "radio80s80s_dark_wave" => 672,
    "radio80s80s_alternative" => 788,
    "radio80s80s_dance" => 673,
    "radio80s80s_ndw" => 137,
    "radio80s80s_dinnerparty" => 660,
    "radio80s80s_live" => 635,
    "radio80s80s_jackson" => 156,
    "radio80s80s_ebm" => 718,
    "radio80s80s_hip_hop" => 647,
    "radio80s80s_techno" => 780,
    "radio80s80s_wgt" => 773,
    "radio80s80s_neo" => 616,
    "radio80s80s_breakdance" => 659,
    "radio80s80s_reggae" => 777,
    "radio80s80s_queen" => 617,
    "radio80s80s_bowie" => 84,
    "radio80s80s_prince" => 111,
    "radio80s80s_pop_stories" => 772,
    "radio80s80s_summer" => 569,
    "radio80s80s_mv" => 568,
    "radio80s80s_synthiepop" => 852,
    "radio80s80s_dab+" => 61,
    "radio80s80s_christmas" => 75,
    "radio80s80s_nrw" => 721,
    "radio80s80s_nds" => 782,
    "radio80s80s_bayern" => 784,
    "radio80s80s_bw" => 785,
    "radio80s80s_dirk" => 794,
    "radio80s80s_freestyle" => 800,
    "radio80s80s_hessen" => 828,
    "radio80s80s_collins" => 839,
    "radio80s80s_games" => 851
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

    GenericLoveradio.get_data("80s80s", id)
  end

  @impl true
  defdelegate get_song(name, data, last_song), to: GenericLoveradio
end
