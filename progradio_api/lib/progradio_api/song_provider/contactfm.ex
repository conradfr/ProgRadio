defmodule ProgRadioApi.SongProvider.Contactfm do
  alias ProgRadioApi.SongProvider.GenericLesIndes3

  #  Radio was renamed Radio µontact on 11/2022
  #  Keeping old code_name for now

  @behaviour ProgRadioApi.SongProvider

  #  @url "https://api.radiocontact.fr/graphql"
  @url "https://www.radiocontact.fr/api/TitleDiffusions"

  @stream_ids %{
    "contactfm_main" => "2174546520932614237",
    "contactfm_abbeville" => "2174546520932614237",
    "contactfm_amiens" => "2174546520932614237",
    "contactfm_arras" => "2174546520932614237",
    "contactfm_beauvais" => "2174546520932614237",
    "contactfm_boulogne" => "2174546520932614237",
    "contactfm_calais" => "2174546520932614237",
    "contactfm_chalons_en_champagne" => "2174546520932614237",
    "contactfm_charleville_mezieres" => "2174546520932614237",
    "contactfm_compiegne_st_just" => "2174546520932614237",
    "contactfm_creil" => "2174546520932614237",
    "contactfm_douai" => "2174546520932614237",
    "contactfm_epernay" => "2174546520932614237",
    "contactfm_hesdin_le_touquet" => "2174546520932614237",
    "contactfm_laon" => "2174546520932614237",
    "contactfm_lens_bethune" => "2174546520932614237",
    "contactfm_lille" => "2174546520932614237",
    "contactfm_maubeuge" => "2174546520932614237",
    "contactfm_noyon" => "2174546520932614237",
    "contactfm_peronne" => "2174546520932614237",
    "contactfm_reims" => "2174546520932614237",
    "contactfm_st_omer" => "2174546520932614237",
    "contactfm_st_quentin" => "2174546520932614237",
    "contactfm_valenciennes" => "2174546520932614237",
    "contactfm_80s" => "1016739720616612812",
    "contactfm_90s" => "1082520219250333111",
    "contactfm_2000" => "1082520219255555211",
    "contactfm_chill" => "1082520219263158711",
    "contactfm_enjoy" => "1082520219245094322"
  }

  @impl true
  defdelegate has_custom_refresh(name), to: GenericLesIndes3

  @impl true
  defdelegate get_refresh(name, data, default_refresh), to: GenericLesIndes3

  @impl true
  def get_data(name, _last_data, _db_song_data) do
    GenericLesIndes3.get_data(@url, name, @stream_ids)
  end

  @impl true
  defdelegate get_song(name, data, last_song), to: GenericLesIndes3
end
