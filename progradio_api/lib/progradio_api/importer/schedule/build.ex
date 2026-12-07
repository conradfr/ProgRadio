defmodule ProgRadioApi.Importer.ScheduleImporter.Builder do
  require Logger
  alias ProgRadioApi.Importer.ImageImporter

  # Build

  @spec build(list(map)) :: list(map)
  def build(items)

  def build([]) do
    []
  end

  def build(items, radio, _stream) do
    items
    |> cast_schedule()
    |> sort()
    |> build_schedule_end(radio.timezone)
    |> build_picture(radio)
  end

  # Casting shows datetimes

  @spec cast_schedule(list(map), list) :: list | fun
  defp cast_schedule(items, acc \\ [])

  defp cast_schedule([], acc) do
    acc
  end

  defp cast_schedule(items, acc) do
    [head | tail] = items

    {:ok, date_time_start, _} = DateTime.from_iso8601(head["date_time_start"])
    updated = %{head | "date_time_start" => date_time_start}

    updated =
      case head["date_time_end"] do
        nil ->
          updated

        _ ->
          {:ok, date_time_end, _} = DateTime.from_iso8601(head["date_time_end"])
          %{updated | "date_time_end" => date_time_end}
      end

    updated =
      with sections when not (sections === nil) <- cast_sections(head["sections"]) do
        %{updated | "sections" => sections}
      else
        _ -> updated
      end

    acc = acc ++ [updated]
    cast_schedule(tail, acc)
  end

  # Cast sections datetimes

  @spec cast_sections(list(map), list) :: list | fun | nil
  defp cast_sections(items, acc \\ [])

  defp cast_sections(nil, _acc) do
    nil
  end

  defp cast_sections([], acc) do
    acc
  end

  defp cast_sections(items, acc) do
    [head | tail] = items

    {:ok, section_start, _} = DateTime.from_iso8601(head["date_time_start"])
    updated = %{head | "date_time_start" => section_start}

    acc = acc ++ [updated]
    cast_sections(tail, acc)
  end

  # Filling schedule_end

  @spec build_schedule_end(list(map), String.t(), list) :: list | fun
  defp build_schedule_end(items, timezone, acc \\ [])

  defp build_schedule_end([], _timezone, acc), do: acc

  defp build_schedule_end(items, timezone, acc) when length(items) === 1 do
    [head | _tail] = items

    # last item without end datetime: it ends at the next midnight in the radio timezone
    item =
      case head["date_time_end"] do
        nil ->
          head["date_time_start"]
          |> DateTime.shift_zone!(timezone)
          |> DateTime.to_date()
          |> Date.add(1)
          |> beginning_of_day(timezone)
          |> DateTime.shift_zone!("Etc/UTC")
          |> (&Map.put(head, "date_time_end", &1)).()

        _ ->
          head
      end

    acc ++ [item]
  end

  defp build_schedule_end(items, timezone, acc) do
    [head | tail] = items

    item =
      case head["date_time_end"] do
        nil ->
          List.first(tail)["date_time_start"]
          |> (&Map.put(head, "date_time_end", &1)).()

        _ ->
          head
      end

    acc = acc ++ [item]
    build_schedule_end(tail, timezone, acc)
  end

  # some zones skip or repeat midnight on DST change: take the first instant of the day
  @spec beginning_of_day(Date.t(), String.t()) :: DateTime.t()
  defp beginning_of_day(%Date{} = date, timezone) do
    case DateTime.new(date, ~T[00:00:00], timezone) do
      {:ok, date_time} -> date_time
      {:gap, _just_before, just_after} -> just_after
      {:ambiguous, first, _second} -> first
    end
  end

  # Importing image

  @spec build_picture(list(map), struct, list) :: list | fun
  defp build_picture(items, radio, acc \\ [])

  defp build_picture(items, _radio, acc) when items == [] or items == nil do
    acc
  end

  defp build_picture(items, radio, acc) do
    [head | tail] = items

    item =
      case head["img"] do
        url when is_binary(url) and url !== "" ->
          try do
            with {:ok, imported} <- ImageImporter.import(url, head, radio) do
              imported
              |> (&Map.put(head, "picture_url", &1)).()
              |> Map.delete("img")
            else
              _ -> head
            end
          rescue
            e ->
              Logger.debug("Error importing picture: #{Map.get(e, :message, url)}")
              head
          catch
            _ ->
              Logger.debug("Error importing picture")
              head

            :exit, _ ->
              head
          end

        _ ->
          head
      end

    # sections pictures
    item =
      case item["sections"] do
        sections when sections != nil ->
          updated = build_picture(item["sections"], radio)
          %{item | "sections" => updated}

        _ ->
          item
      end

    acc = acc ++ [item]
    build_picture(tail, radio, acc)
  end

  # Sort by start time

  @spec sort(list(map)) :: list(map)
  defp sort(items)

  defp sort([]) do
    []
  end

  defp sort(items) do
    Enum.sort(items, fn item1, item2 ->
      :gt === DateTime.compare(item2["date_time_start"], item1["date_time_start"])
    end)
  end
end
