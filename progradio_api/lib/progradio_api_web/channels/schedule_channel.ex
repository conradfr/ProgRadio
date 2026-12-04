defmodule ProgRadioApiWeb.ScheduleChannel do
  use Phoenix.Channel, log_join: :debug

  alias ProgRadioApi.ListenersCounter

  def join("schedule:" <> sub_radio_code_name = topic, _params, socket) do
    send(self(), {:after_join, topic, sub_radio_code_name})
    {:ok, socket}
  end

  def handle_info({:after_join, topic, sub_radio_code_name}, socket) do
    ProgRadioApi.ScheduleManager.join(topic, sub_radio_code_name, self())

    {:noreply, socket}
  end

  # sent by schedule server when user join channel
  def handle_info({:push_show, event, show_data}, socket) do
    push(socket, event, show_data)
    {:noreply, socket}
  end
end
