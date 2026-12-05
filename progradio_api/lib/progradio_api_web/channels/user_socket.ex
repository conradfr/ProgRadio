defmodule ProgRadioApiWeb.UserSocket do
  # socket connections and channel joins are numerous: not logged in prod (info level)
  # connections are numerous: logged at debug level so not in prod (info level),
  # channel joins too (log_join option of each channel)
  use Phoenix.Socket, max_channels_per_transport: 5000, log: :debug

  alias ProgRadioApiWeb.{SongChannel, SongNextChannel, ListenersChannel, ScheduleChannel, ChatChannel}

  ## Channels

  channel "song:*", SongChannel
  channel "song_next:*", SongNextChannel
  channel "url:*", SongChannel

  channel "listeners:*", ListenersChannel

#  channel "schedule:*", ScheduleChannel

  channel "chat:*", ChatChannel

  # Socket params are passed from the client and can
  # be used to verify and authenticate a user. After
  # verification, you can put default assigns into
  # the socket that will be set for all channels, ie
  #
  #     {:ok, assign(socket, :user_id, verified_user_id)}
  #
  # To deny connection, return `:error`.
  #
  # See `Phoenix.Token` documentation for examples in
  # performing token verification on connect.
  @impl true
  def connect(_params, socket, _connect_info) do
    {:ok, socket}
  end

  # Socket id's are topics that allow you to identify all sockets for a given user:
  #
  #     def id(socket), do: "user_socket:#{socket.assigns.user_id}"
  #
  # Would allow you to broadcast a "disconnect" event and terminate
  # all active sockets and channels for a given user:
  #
  #     ProgRadioApiWeb.Endpoint.broadcast("user_socket:#{user.id}", "disconnect", %{})
  #
  # Returning `nil` makes this socket anonymous.
  @impl true
  def id(_socket), do: nil
end
