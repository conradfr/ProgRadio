defmodule ProgRadioApiWeb.RadioController do
  import ProgRadioApiWeb.Utils.Controller, only: [send_error: 1]
  use ProgRadioApiWeb, :controller
  import Canada, only: [can?: 2]

  alias ProgRadioApi.Radios

  def index(conn, _params) do
    radios = Radios.list_active_radios()
    collections = Radios.list_collections()
    categories = Radios.list_categories()

    conn
    |> render("index.json", radios: radios, collections: collections, categories: categories)
  end

  def list(conn, params) do
    with api_key when api_key != nil <- Map.get(conn.private, :api_key),
         true <- can?(api_key, list(:radio)) do
      # optional, ignored when not a string (country_code[]=...)
      country_code =
        case Map.get(params, "country_code") do
          country_code when is_binary(country_code) -> country_code
          _ -> nil
        end

      radios = Radios.list_radios_per_api_key(api_key.id, country_code)
      render(conn, "list.json", radios: radios)
    else
      _ -> send_error(conn)
    end
  end
end
