defmodule ProgRadioApi.SongProvider.SunshineLive do
  alias ProgRadioApi.SongProvider
  alias ProgRadioApi.SongProvider.GenericLoveradio

  @behaviour ProgRadioApi.SongProvider

  @stream_ids %{
    "sunshine_live_livestream" => 3,
    "sunshine_live_house" => 4,
    "sunshine_live_edm" => 5,
    "sunshine_live_classics" => 6,
    "sunshine_live_trance" => 7,
    "sunshine_live_techno" => 9,
    "sunshine_live_lounge" => 10,
    "sunshine_live_90s" => 11,
    "sunshine_live_festival" => 12,
    "sunshine_live_mayday" => 14,
    "sunshine_live_nature_one" => 15,
    "sunshine_live_drum_and_bass" => 16,
    "sunshine_live_time_warp" => 17,
    "sunshine_live_clubsound_berlin" => 18,
    "sunshine_live_summer_beats" => 19,
    "sunshine_live_tech_house" => 20,
    "sunshine_live_chillout" => 22,
    "sunshine_live_afterhour" => 23,
    "sunshine_live_workout" => 32,
    "sunshine_live_mix_mission" => 34,
    "sunshine_live_ibiza" => 35,
    "sunshine_live_80s" => 39,
    "sunshine_live_women_of_techno" => 48,
    "sunshine_live_peaceful_beats" => 49,
    "sunshine_live_2000s" => 52,
    "sunshine_live_melodic_techno" => 58,
    "sunshine_live_vocal_trance" => 64,
    "sunshine_live_classic_vocal_house" => 70,
    "sunshine_live_eurodance" => 71,
    "sunshine_live_focus" => 74,
    "sunshine_live_melodic_beats" => 83,
    "sunshine_live_schweiz" => 87,
    "sunshine_live_hardstyle" => 88,
    "sunshine_live_blue" => 89,
    "sunshine_live_hardtechno" => 90,
    "sunshine_live_hardcore" => 91,
    "sunshine_live_electrique_cafe" => 92,
    "sunshine_live_2010s" => 94,
    "sunshine_live_afro_house" => 95,
    "sunshine_live_xmas_beats" => 96,
    "sunshine_live_calm_flow" => 97,
    "sunshine_live_schranz" => 98,
    "sunshine_live_bounce" => 101,
    "sunshine_live_most_wanted" => 104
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

    GenericLoveradio.get_data("sunshinelive", id)
  end

  @impl true
  defdelegate get_song(name, data, last_song), to: GenericLoveradio
end
