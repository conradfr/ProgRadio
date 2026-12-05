defmodule ProgRadioApi.Utils.MiscManual do
  @moduledoc """
  A collection of manual and one-off functions to be performed in production
  """

  import Ecto.Query, only: [from: 2]

  alias ProgRadioApi.Repo
  alias ProgRadioApi.Stream
  alias ProgRadioApi.Importer.ImageImporter

  @stream_folder "stream"

  # "<stream uuid>_<md5 of the url>_"
  @img_prefix_regex ~r/\A(?<prefix>[0-9a-f-]{36}_[0-9A-F]{32}_)(?<name>.+)\z/s
  @img_prefix_bytes 70

  @doc """
  Shortens the img of streams imported before the name part of image files was limited
  (ImageImporter.truncate_name/1): renames the file in the stream media folder and updates the rows.

  The new name is the one the importer now gives to original_img, so the next import finds the
  file instead of downloading it again. When original_img is not the url the img was imported
  from, the stored name part is truncated instead.

  Dry run by default, it only prints what would be renamed:

      ProgRadioApi.Utils.MiscManual.shorten_stream_image_names()
      ProgRadioApi.Utils.MiscManual.shorten_stream_image_names(false)
  """
  @spec shorten_stream_image_names(boolean) :: map
  def shorten_stream_image_names(dry_run \\ true) do
    folder = "#{Application.get_env(:progradio_api, :image_path)}#{@stream_folder}/"
    min_bytes = @img_prefix_bytes + ImageImporter.max_name_bytes()

    result =
      from(s in Stream,
        where: not is_nil(s.img) and fragment("octet_length(?)", s.img) > ^min_bytes,
        select: %{id: s.id, img: s.img, original_img: s.original_img}
      )
      |> Repo.all()
      # several streams may share a file, it is renamed once and all their rows updated
      |> Enum.group_by(& &1.img)
      |> Enum.map(fn {img, streams} ->
        case new_image_name(img, streams) do
          nil -> {:skipped, img}
          new_img -> rename_stream_image(folder, img, new_img, dry_run)
        end
      end)
      |> Enum.frequencies_by(&elem(&1, 0))

    unless dry_run, do: ImageImporter.clear_stream_files_cache()

    IO.puts("#{if dry_run, do: "[dry run] ", else: ""}#{inspect(result)}")
    result
  end

  defp new_image_name(img, streams) do
    from_url =
      Enum.find_value(streams, fn s ->
        if is_binary(s.original_img) and s.original_img != "" and
             String.starts_with?(img, "#{s.id}_#{hash(s.original_img)}_"),
           do: ImageImporter.stream_filename(s.original_img, %{code_name: s.id})
      end)

    new_img =
      from_url ||
        case Regex.named_captures(@img_prefix_regex, img) do
          %{"prefix" => prefix, "name" => name} -> prefix <> ImageImporter.truncate_name(name)
          _ -> nil
        end

    if new_img != img, do: new_img
  end

  defp hash(url), do: :erlang.md5(url) |> Base.encode16()

  defp rename_stream_image(folder, img, new_img, dry_run) do
    old_path = folder <> img
    new_path = folder <> new_img

    cond do
      not File.regular?(old_path) ->
        IO.puts("Missing file, not renamed: #{img}")
        {:missing, img}

      dry_run ->
        IO.puts("#{img}\n  -> #{new_img}")
        {:renamed, img}

      true ->
        # already imported again under the new name since the importer fix: keep that one
        file_result =
          if File.exists?(new_path), do: File.rm(old_path), else: File.rename(old_path, new_path)

        case file_result do
          :ok ->
            from(s in Stream, where: s.img == ^img)
            |> Repo.update_all(set: [img: new_img])

            {:renamed, img}

          {:error, reason} ->
            IO.puts("Error renaming #{img}: #{inspect(reason)}")
            {:error, img}
        end
    end
  end
end
