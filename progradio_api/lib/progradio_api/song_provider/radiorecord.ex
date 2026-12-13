defmodule ProgRadioApi.SongProvider.Radiorecord do
  require Logger
  alias ProgRadioApi.SongProvider

  @behaviour ProgRadioApi.SongProvider

  @url "https://www.radiorecord.ru/api/stations/now/"

  # the endpoint returns the data of every Radio Record stream at once
  # and rate limits us, so we share one call between all of them
  @cache_ttl_seconds 7

  @stream_ids %{
    "radiorecord_none" => 15016,
    "radiorecord_ambient" => 42650,
    "radiorecord_beachparty" => 44331,
    "radiorecord_bighits" => 501,
    "radiorecord_breaks" => 544,
    "radiorecord_cadillac" => 513,
    "radiorecord_chillouse" => 515,
    "radiorecord_chillout" => 534,
    "radiorecord_chil" => 534,
    "radiorecord_christmas" => 42375,
    "radiorecord_club" => 44188,
    "radiorecord_complextro" => 517,
    "radiorecord_darkside" => 503,
    "radiorecord_deep" => 528,
    "radiorecord_dream" => 502,
    "radiorecord_dreampop" => 42602,
    "radiorecord_discofunk" => 527,
    "radiorecord_electro" => 496,
    "radiorecord_eurodance" => 525,
    "radiorecord_fbass" => 549,
    "radiorecord_jackin" => 541,
    "radiorecord_goa" => 531,
    "radiorecord_gold" => 493,
    "radiorecord_groovetribal" => 518,
    "radiorecord_hbass" => 551,
    "radiorecord_houseclss" => 505,
    "radiorecord_househits" => 500,
    "radiorecord_hypno" => 543,
    "radiorecord_jungle" => 521,
    "radiorecord_liquidfunk" => 522,
    "radiorecord_lofi" => 42532,
    "radiorecord_megamix" => 520,
    "radiorecord_mix" => 520,
    "radiorecord_mini" => 535,
    "radiorecord_neurofunk" => 507,
    "radiorecord_nudance" => 43926,
    "radiorecord_organic" => 42715,
    "radiorecord_phonk" => 43174,
    "radiorecord_progr" => 498,
    "radiorecord_rap" => 511,
    "radiorecord_record" => 15016,
    "radiorecord_reggae" => 43338,
    "radiorecord_remix" => 548,
    "radiorecord_rmx" => 548,
    "radiorecord_rock" => 554,
    "radiorecord_rus" => 537,
    "radiorecord_russiangold" => 524,
    "radiorecord_russianhits" => 519,
    "radiorecord_russianmix" => 537,
    "radiorecord_sd90" => 539,
    "radiorecord_summerlounge" => 43337,
    "radiorecord_synth" => 499,
    "radiorecord_techno" => 547,
    "radiorecord_technopop" => 526,
    "radiorecord_trancehouse" => 542,
    "radiorecord_tm" => 533,
    "radiorecord_trap" => 552,
    "radiorecord_trop" => 530,
    "radiorecord_uplift" => 504,
    "radiorecord_vip" => 538,
    "radiorecord_workout" => 43339,
    "radiorecord_naft" => 561,
    "radiorecord_basshouse" => 541,
    "radiorecord_1970" => 516,
    "radiorecord_1980" => 514,
    "radiorecord_2000" => 43264,
    "radiorecord_2010" => 43451,
    "radiorecord_2step" => 509,
    "radiorecord_afro" => 43927,
    "radiorecord_alltimers" => 44905,
    "radiorecord_armin" => 43697,
    "radiorecord_asot" => 44166,
    "radiorecord_chillhouse" => 515,
    "radiorecord_christmaschill" => 43069,
    "radiorecord_classix" => 44183,
    "radiorecord_dc" => 546,
    "radiorecord_deti" => 14718,
    "radiorecord_djgvozd" => 44187,
    "radiorecord_drumhits" => 523,
    "radiorecord_dub" => 545,
    "radiorecord_edm" => 529,
    "radiorecord_edmhits" => 506,
    "radiorecord_feel" => 44168,
    "radiorecord_fut" => 532,
    "radiorecord_futurerave" => 43454,
    "radiorecord_gast" => 560,
    "radiorecord_gop" => 556,
    "radiorecord_guetta" => 43695,
    "radiorecord_hype" => 43455,
    "radiorecord_ibiza" => 494,
    "radiorecord_ladywaks" => 44167,
    "radiorecord_latina" => 43452,
    "radiorecord_livedjsets" => 43173,
    "radiorecord_lofihouse" => 43925,
    "radiorecord_martingarrix" => 44211,
    "radiorecord_mashup" => 44787,
    "radiorecord_mdl" => 555,
    "radiorecord_melodic" => 44688,
    "radiorecord_mf" => 495,
    "radiorecord_mmbt" => 540,
    "radiorecord_mt" => 497,
    "radiorecord_nashashlyki" => 43817,
    "radiorecord_nejtrinobaur" => 44209,
    "radiorecord_oliverheldens" => 44210,
    "radiorecord_party" => 42891,
    "radiorecord_ps" => 536,
    "radiorecord_pump" => 553,
    "radiorecord_rapclassics" => 512,
    "radiorecord_rave" => 559,
    "radiorecord_ruszima" => 43601,
    "radiorecord_rv" => 14954,
    "radiorecord_skazki" => 44373,
    "radiorecord_summerparty" => 42725,
    "radiorecord_symph" => 557,
    "radiorecord_techouse" => 42509,
    "radiorecord_tecktonik" => 508,
    "radiorecord_teo" => 550,
    "radiorecord_tiesto" => 43696,
    "radiorecord_top100edm" => 43172,
    "radiorecord_trancehits" => 510,
    "radiorecord_tsvetkov" => 44212,
    "radiorecord_ukgarage" => 43171,
    "radiorecord_ultra" => 44215,
    "radiorecord_yo" => 558
  }

  @impl true
  def has_custom_refresh(_name), do: false

  @impl true
  def get_refresh(_name, _data, _default_refresh), do: nil

  @impl true
  def get_data(name, _last_data, _db_song_data) do
    channel =
      name
      |> SongProvider.get_stream_code_name_from_channel()
      |> SongProvider.get_id_from_list(@stream_ids)

    try do
      @url
      |> SongProvider.get_json_cached(@cache_ttl_seconds)
      |> Map.get("result")
      |> Enum.find(fn e -> e["id"] == channel end)
    rescue
      _ ->
        Logger.error("Data provider - #{name} (radiorecord): data error rescue")
        :error
    end
  end

  @impl true
  def get_song(name, data, _last_song) do
    try do
      artist =
        data
        |> Map.get("track", %{})
        |> Map.get("artist")
        |> SongProvider.recase()

      title =
        data
        |> Map.get("track", %{})
        |> Map.get("song")

      cover =
        data
        |> Map.get("track", %{})
        |> Map.get("image100")

      cover =
        case cover do
          nil -> nil
          "http" <> _cover_url -> cover
          _ -> "https://www.radiorecord.ru/" <> cover
        end

      %{
        artist: artist,
        title: title,
        cover_url: cover
      }
    rescue
      _ ->
        Logger.debug("Data provider - #{name} (radiorecord): error fetching song data or empty")
        :error
    end
  end
end
