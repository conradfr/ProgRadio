defmodule ProgRadioApi.SongProvider.Radiobob do
  alias ProgRadioApi.SongProvider.GenericLoveradio
  alias ProgRadioApi.SongProvider

  @behaviour ProgRadioApi.SongProvider

  @stream_ids %{
    "radiobob_livestream" => 69,
    "radiobob_dab+" => 69,
    "radiobob_alternative" => 15,
    "radiobob_classic_rock" => 16,
    "radiobob_acdc" => 72,
    "radiobob_power_metal" => 664,
    "radiobob_symphonic_metal" => 510,
    "radiobob_progrock" => 566,
    "radiobob_rock_party" => 384,
    "radiobob_best_rock" => 96,
    "radiobob_70_rock" => 665,
    "radiobob_80_rock" => 97,
    "radiobob_90_rock" => 98,
    "radiobob_2000_rock" => 565,
    "radiobob_harte_saite" => 14,
    "radiobob_mittel_rock" => 234,
    "radiobob_wacken" => 135,
    "radiobob_metal" => 99,
    "radiobob_stoner" => 690,
    "radiobob_ska" => 682,
    "radiobob_punk" => 103,
    "radiobob_blues" => 557,
    "radiobob_deutschrock" => 81,
    "radiobob_nu_metal" => 745,
    "radiobob_mittel_alter" => 234,
    "radiobob_hardrock" => 101,
    "radiobob_rock_hits" => 95,
    "radiobob_grunge" => 102,
    "radiobob_metalcore" => 347,
    "radiobob_death_metal" => 511,
    "radiobob_roadtrip" => 688,
    "radiobob_folk" => 687,
    "radiobob_country" => 567,
    "radiobob_gothic" => 235,
    "radiobob_rockabilly" => 104,
    "radiobob_christmas" => 76,
    "radiobob_emo" => 644,
    "radiobob_queen" => 132,
    "radiobob_motorhead" => 670,
    "radiobob_festival" => 105,
    "radiobob_electrorock" => 744,
    "radiobob_gaming" => 842,
    "radiobob_women" => 746,
    "radiobob_southern" => 267,
    "radiobob_donots" => 615,
    "radiobob_hair" => 790,
    "radiobob_kuschel" => 106,
    "radiobob_newcomer" => 492,
    "radiobob_singer" => 100,
    "radiobob_woodstock" => 786,
    "radiobob_unplugged" => 73,
    "radiobob_livestream_hessen" => 9,
    "radiobob_livestream_sh" => 110,
    "radiobob_livestream_nrw" => 415,
    "radiobob_metallica" => 385,
    "radiobob_sammet" => 482,
    "radiobob_fury" => 498,
    "radiobob_college_rock" => 634,
    "radiobob_rock_oldies" => 675,
    "radiobob_summer_rock" => 689,
    "radiobob_britpop" => 695,
    "radiobob_rolling_stones" => 747,
    "radiobob_kiss" => 766,
    "radiobob_guitar_heroes" => 776,
    "radiobob_rock_am_ring" => 797,
    "radiobob_iron_maiden" => 825,
    "radiobob_ozzy" => 837,
    "radiobob_made_in_germany" => 838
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

    GenericLoveradio.get_data("bob", id)
  end

  @impl true
  defdelegate get_song(name, data, last_song), to: GenericLoveradio
end
