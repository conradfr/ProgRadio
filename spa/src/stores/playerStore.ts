import { defineStore } from 'pinia';
import { markRaw, nextTick, toRaw } from 'vue';
import { DateTime } from 'luxon';
import { values } from '@/utils/collectionUtils';

import type { Radio } from '@/types/radio';
import type { Stream } from '@/types/stream';
import type { Program, LiveShow } from '@/types/program';
import type { SongContainer, SongHistory, Songs } from '@/types/song';
import type { Listeners } from '@/types/listeners';
import type { ListeningSession } from '@/types/listening_session';
import type { ChannelsRefCount } from '@/types/channels_ref_count';
import PlayerStatus from '@/types/player_status';

import { useChatStore } from '@/stores/chatStore';
import { useGlobalStore } from '@/stores/globalStore';
import { useScheduleStore } from '@/stores/scheduleStore';
import { useStreamsStore } from '@/stores/streamsStore';
import { useUserStore } from '@/stores/userStore';

import * as config from '@/config/config';
import cookies from '@/utils/cookies';
import cache from '@/utils/cache';
import ChatUtils from '@/utils/chatUtils';
import i18n from '@/lang/i18n';
import typeUtils from '@/utils/typeUtils';
import PlayerUtils from '@/utils/PlayerUtils';
import SocketUtils from '@/utils/socketUtils';
import ScheduleUtils from '@/utils/ScheduleUtils';
import StreamsApi from '@/api/StreamsApi';
import AndroidApi from '@/api/AndroidApi';

import { Socket } from '../../js/phoenix/index';

interface Focus {
  icon: boolean,
  fader: boolean
}

interface State {
  socket: any
  socketTimer: number|null
  channels: any
  channelsRefCount: ChannelsRefCount
  playing: PlayerStatus
  externalPlayer: boolean
  externalPlayerVersion: number|null
  stream: Stream|null
  radio: Radio|null
  show: Program|null
  prevStream: Stream|null
  prevRadio: Radio|null
  song: Songs
  songHistory: SongHistory
  listeners: Listeners
  flux: any
  volume: number
  muted: boolean
  session: ListeningSession;
  sessionInterval: number|null
  focus: Focus;
  timer: number
  timerInterval: number|null
  // hack to avoid complex component interaction
  // as the modal needs to be at the root
  videoModalUrl: string|null
}

const flux = PlayerUtils.calculatedFlux();

export const usePlayerStore = defineStore('player', {
  state: (): State => ({
    socket: null,
    socketTimer: null,
    channels: {},
    channelsRefCount: {},
    playing: PlayerStatus.Stopped,
    externalPlayer: AndroidApi.hasAndroid,
    externalPlayerVersion: AndroidApi.getVersion(),
    stream: cache.hasCache(config.LAST_STREAM_PLAYED)
      ? cache.getCache(config.LAST_STREAM_PLAYED) : null,
    radio: cache.hasCache(config.LAST_RADIO_PLAYED)
      ? cache.getCache(config.LAST_RADIO_PLAYED) : null,
    prevStream: cache.hasCache(config.PREV_STREAM_PLAYED)
      ? cache.getCache(config.PREV_STREAM_PLAYED) : null,
    prevRadio: cache.hasCache(config.PREV_RADIO_PLAYED)
      ? cache.getCache(config.PREV_RADIO_PLAYED) : null,
    show: null,
    song: {},
    songHistory: {},
    listeners: {},
    flux,
    // volume is 1-10 for legacy reason
    // TODO update to 0-1
    volume: parseInt(cookies.get(config.COOKIE_VOLUME, config.DEFAULT_VOLUME), 10),
    muted: cookies.get(config.COOKIE_MUTED, 'false') === 'true',
    session: {
      start: null,
      id: null,
      ctrl: null
    },
    sessionInterval: null,
    focus: {
      icon: false,
      fader: false
    },
    timer: 0,
    timerInterval: null,
    videoModalUrl: null
  }),
  getters: {
    radioPlayingCodeName: state => (state.stream !== null ? state.stream.code_name : null),
    displayVolume: state => state.focus.icon || state.focus.fader || false,
    timerIsActive: state => state.timer !== undefined && state.timer !== null && state.timer !== 0,
    streamUrl: state => state.stream ? state.stream.stream_url : null,
    liveSong: state => (
      stream: Stream,
      radio: Radio | null = null
    ): [string|null, string|null] | null => {
      if (!stream || (radio && !radio.streaming_enabled)) {
        return null;
      }

      if (state.song === null || state.song === undefined
        || !Object.prototype.hasOwnProperty.call(state.song, stream.id)) {
        return null;
      }

      const formattedSong = PlayerUtils.formatSong(state.song[stream.id].song);

      if (!formattedSong) {
        return null;
      }

      return [PlayerUtils.formatSong(state.song[stream.id].song), state.song[stream.id].song.cover_url || null];
    },
    currentSong(state): [string|null, string|null] | null {
      if (!state.stream) {
        return null;
      }

      return this.liveSong(state.stream, state.radio);
    },
  },
  actions: {
    async playRadio(params: any) {
      const global = useGlobalStore();

      this.stop();

      const { radio } = params;
      let { stream } = params;

      if (!radio || !radio.streaming_enabled || !stream) {
        return;
      }

      cache.setCache(config.LAST_STREAM_PLAYED, stream);
      cache.setCache(config.LAST_RADIO_PLAYED, radio);

      if (stream.is_stream_url_generated) {
        const stream_data = await StreamsApi.getStreamUrl(stream.id);
        if (stream_data && stream_data.stream_url) {
          // new object: the stream may be non-reactive (markRaw list), mutating it wouldn't trigger the getters
          stream = { ...stream, stream_url: stream_data.stream_url };
        }
      }

      this.setPrevious({ stream, radio });

      if (this.externalPlayer === true) {
        AndroidApi.play(stream, radio);

        setTimeout(() => {
          global.sendList(radio);
        }, 2000);
      } else {
        nextTick(() => {
          this.play({ stream, radio });
          this.startListeningSession();
        });
      }
      // the show comes from the schedule channel (joined by the player, see updateShow)
    },
    async playStream(stream: Stream) {
      const streamsStore = useStreamsStore();
      const userStore = useUserStore();

      this.stop();

      if (stream.source && stream.source === config.SOURCE_INCREMENT_COUNT) {
        setTimeout(() => {
          StreamsApi.incrementPlayCount(stream.code_name, streamsStore.radioBrowserApi);
        }, 500);
      }

      cache.setCache(config.LAST_STREAM_PLAYED, stream);
      cache.setCache(config.LAST_RADIO_PLAYED, null);

      if (stream.is_stream_url_generated) {
        const stream_data = await StreamsApi.getStreamUrl(stream.id);
        if (stream_data && stream_data.stream_url) {
          // new object: the stream may be non-reactive (markRaw list), mutating it wouldn't trigger the getters
          // eslint-disable-next-line no-param-reassign
          stream = { ...stream, stream_url: stream_data.stream_url };
        }
      }

      this.setPrevious({ stream });

      // update last listened if user is logged and is stream
      // not set in interval below to no send it at each update, may change later
      setTimeout(() => {
        // todo move to api when support for auth users
        if (typeUtils.isStream(stream) && userStore.logged && userStore.storeHistory
          && this.stream !== null && this.stream.code_name === stream.code_name) {
          StreamsApi.updateLastListened(stream);
        }
      }, (config.LISTENING_SESSION_MIN_SECONDS + 5) * 1000);

      if (this.externalPlayer === true) {
        AndroidApi.play(stream);

        setTimeout(() => {
          // streamsStore.sendStreamsList(stream);
          streamsStore.sendStreamsList();
        }, 2000);

        return;
      }

      nextTick(() => {
        if (stream.popup) {
          // @ts-expect-error popupUrl is defined on the global scope
          // eslint-disable-next-line no-undef
          window.open(popupUrl.replace(config.POPUP_URL_WILDCARD, stream.code_name), 'radiopopup', config.POPUP_SETTINGS);
          return;
        }

        if (PlayerUtils.isVideoLink(stream.stream_url)) {
          this.videoModalUrl = stream.stream_url;
          return;
        }

        this.play({ stream });
        this.startListeningSession();
      });
    },
    togglePlay() {
      if (this.playing !== PlayerStatus.Stopped) {
        if (this.externalPlayer === true) {
          AndroidApi.pause();
          return;
        }

        this.stop();
      } else {
        if (this.externalPlayer === true && this.stream) {
          AndroidApi.play(this.stream);
          return;
        }

        this.resume();
        this.startListeningSession();
      }
    },
    play({ stream, radio = null }: { stream: Stream, radio: Radio|null }) {
      // same sub radio again (stop / play): its channel is not joined again, so the show is
      // not pushed again: keep it
      if (!this.stream || this.stream.radio_stream_code_name !== stream.radio_stream_code_name) {
        this.show = null;
      }

      this.radio = radio;
      this.stream = stream;
      this.playing = PlayerStatus.Loading;
      // state.song = {};
      this.session = {
        start: DateTime.local().setZone(config.TIMEZONE),
        id: null,
        ctrl: Math.floor(Math.random() * 100000)
      };
    },
    resume() {
      this.playing = PlayerStatus.Loading;
      // state.song = null;
      this.session = {
        start: DateTime.local().setZone(config.TIMEZONE),
        id: null,
        ctrl: Math.floor(Math.random() * 100000)
      };
    },
    stop() {
      if (this.externalPlayer === true) {
        AndroidApi.pause();
        return;
      }

      if (this.playing === PlayerStatus.Playing) {
        PlayerUtils.sendListeningSession(
          this.playing,
          this.stream,
          this.session,
          true);
      }

      // commit
      this.playing = PlayerStatus.Stopped;
      // state.song = null;
      this.session = { start: null, id: null, ctrl: null };
      if (this.sessionInterval !== null) {
        clearInterval(this.sessionInterval);
        this.sessionInterval = null;
      }
    },
    setPlayerStatus(playerStatus: PlayerStatus) {
      this.playing = playerStatus;
    },
    playStarted() {
      this.playing = PlayerStatus.Playing;
    },
    playError() {
      this.playing = PlayerStatus.Stopped;
    },
    // Previous in collection
    playPrevious() {
      this.playNext('backward');
    },
    // Next in collection
    playNext(way: 'backward'|'forward' = 'forward') {
      const scheduleStore = useScheduleStore();
      const streamsStore = useStreamsStore();

      // should not happen, maybe with old Android version so it's kept for now as a safeguard
      if (this.externalPlayer === true) {
        return;
      }

      this.stop();

      if (!this.stream) {
        return;
      }

      if (typeUtils.isRadio(this.radio)) {
        if ((scheduleStore.collections === null
            || Object.keys(scheduleStore.collections).length === 0)
          || scheduleStore.currentCollection === null
        ) {
          return;
        }

        const radios = ScheduleUtils.rankCollection(
          scheduleStore.currentCollection,
          scheduleStore.collections,
          scheduleStore.radios,
          scheduleStore.categoriesExcluded,
          scheduleStore.preRollExcluded
        );

        const nextRadio = PlayerUtils.getNextRadio(this.radio, radios, way || 'forward');

        if (nextRadio !== null) {
          this.setPrevious({ radio: nextRadio, streamCodeName: `${nextRadio.code_name}_main` });
          this.playRadio({
            radio: nextRadio.code_name,
            stream: scheduleStore.getSubRadio(nextRadio.code_name)
          });
        }
      } else if (typeUtils.isStream(this.radio)) {
        const nextRadio = PlayerUtils.getNextStream(
          this.radio,
          streamsStore.streamRadios,
          way || 'forward'
        );

        if (nextRadio !== null) {
          this.setPrevious({ radio: nextRadio });
          this.playStream(nextRadio);
        }
      }
    },
    // Previously played radio
    togglePrevious() {
      if (!this.prevStream) {
        return;
      }

      const prevStream = toRaw(this.prevStream);
      const currentStream = this.stream;
      const currentRadio = this.radio;

      if (this.prevRadio) {
        const prevRadio = toRaw(this.prevRadio);

        this.playRadio({
          stream: prevStream,
          radio: prevRadio
        });
      } else {
        this.playStream(prevStream);
      }

      this.setPrevious({ stream: currentStream, radio: currentRadio });
    },
    setPrevious({ stream, _radio = null }: { stream: Stream, _radio?: Radio | null }) {
      if (!stream) {
        return;
      }

      if (this.stream && stream.id !== this.stream.id) {
        cache.setCache(config.PREV_STREAM_PLAYED, this.stream);
        this.prevStream = this.stream;

        cache.setCache(config.PREV_RADIO_PLAYED, this.radio || null);
        this.prevRadio = this.radio || null;
      }
    },
    startListeningSession() {
      // the first one is shorter
      setTimeout(() => {
        PlayerUtils.sendListeningSession(
          this.playing,
          this.stream,
          this.session
        );
      }, config.LISTENING_SESSION_MIN_SECONDS * 1000);

      if (this.sessionInterval !== null) {
        clearInterval(this.sessionInterval);
        this.sessionInterval = null;
      }

      this.sessionInterval = setInterval(() => {
        PlayerUtils.sendListeningSession(
          this.playing,
          this.stream,
          this.session
        );
      }, config.LISTENING_SESSION_INTERVAL_SECONDS * 1000);
    },
    setListeningSessionId({ id, ctrl }: { id: string, ctrl: number }) {
      if (this.playing && ctrl === this.session.ctrl) {
        this.session.id = id;
      }
    },
    setListeningSession({ data, ctrl }: { data: any, ctrl: number }) {
      if (this.playing && ctrl === this.session.ctrl) {
        this.session.id = data.id;
        this.session.start = DateTime.fromISO(data.date_time_start).setZone(config.TIMEZONE);
      }
    },
    async setStreamPlayingError(streamId: string, errorText?: string) {
      await StreamsApi.addStreamPlayingError(streamId, errorText);
    },
    resetShow() {
      this.show = null;
    },
    // showData is pushed on the schedule:<sub radio code name> channel (api ScheduleServer),
    // on join then each time the show changes. show is null when nothing is on air.
    updateShow(topicName: string, showData: { show: LiveShow|null }|null) {
      const subRadioCodeName = topicName.replace(/^schedule:/, '');

      // the channel of a previous stream (late message, or not left yet): not for this stream
      if (!this.stream || this.stream.radio_stream_code_name !== subRadioCodeName) {
        return;
      }

      const show = showData?.show;

      if (!show) {
        this.show = null;
        return;
      }

      const start = DateTime.fromISO(show.start_at);
      const end = DateTime.fromISO(show.end_at);

      this.show = {
        title: show.title,
        host: show.host,
        picture_url: show.picture_url,
        start_at: show.start_at,
        end_at: show.end_at,
        duration: Math.round(end.diff(start, 'minutes').minutes),
        hash: `${subRadioCodeName}_${show.id}`,
        start_overflow: 0,
        end_overflow: 0,
        unknown: false
      };
    },
    connectSocket() {
      if (!this.socket) {
        const backoff = SocketUtils.createReconnectBackoff(() => {
          if (this.socket) {
            this.socket.disconnect();
          }
        });

        const opts = {
          heartbeatIntervalMs: config.WEBSOCKET_HEARTBEAT,
          reconnectAfterMs: backoff.reconnectAfterMs
        };

        // markRaw: phoenix.js compares its objects by identity (connection.isCurrent(), channel joins),
        // a reactive proxy of them never equals the raw object and every received message is dropped
        // @ts-expect-error apiUrl is defined on the global scope
        // eslint-disable-next-line no-undef
        this.socket = markRaw(new Socket(`wss://${apiUrl}/socket`, opts));

        this.socket.onOpen(() => {
          backoff.onOpen();
          this.setSocketTimer();

          // restore channels that are wanted but not subscribed.
          // Channels already subscribed are rejoined by phoenix.js itself, and the ref counts
          // must not be incremented here: no join call matches it, so they would never be left
          Object.entries(this.channelsRefCount).forEach(
            ([key, value]) => {
              if ((value as number) > 0) {
                this.subscribeChannel(key, PlayerUtils.extractTopicName(key));
              }
            }
          );
        });

        this.socket.onClose(() => {
          // this.channels = {};
          this.song = {};
          this.listeners = {};
          // pushed again by the schedule channel on rejoin (ScheduleChannel after_join)
          this.show = null;
          this.clearSocketTimer();
        });

        this.socket.onError(() => {
          // console.log(error);
        });
      }

      if (this.socket && !this.socket.isConnected()) {
        this.socket.connect();
      }
    },
    setSocketTimer() {
      // reset if currently one
      this.clearSocketTimer();

      this.socketTimer = setTimeout(() => {
        if (this.socket) {
          this.socket.disconnect();
          this.clearSocketTimer();
        }
      }, config.WEBSOCKET_DISCONNECT_AFTER);
    },
    clearSocketTimer() {
      if (this.socketTimer) {
        clearTimeout(this.socketTimer);
        this.socketTimer = null;
      }
    },
    // todo clean this dual aspect of joinChannel & leaveChannel
    joinListenersChannel(topicName: string) {
      this.joinChannel(`listeners:${topicName}`, topicName);
    },
    leaveListenersChannel(topicName: string) {
      this.leaveChannel(`listeners:${topicName}`, topicName);
    },
    joinSongChannel(streamId: string) {
      this.joinChannel(`song:${streamId}`);
    },
    leaveSongChannel(streamId: string) {
      this.leaveChannel(`song:${streamId}`);
    },
    joinScheduleChannel(subRadioCodeName: string) {
      this.joinChannel(`schedule:${subRadioCodeName}`);
    },
    leaveScheduleChannel(subRadioCodeName: string) {
      this.leaveChannel(`schedule:${subRadioCodeName}`);
    },
    joinChannel(topicName: string, innerName: string|null = null) {
      // should not happen but...
      if (!topicName || topicName === 'url:null') {
        return false;
      }

      this.connectSocket();

      /* TODO
        No subscribing for mpd streams as we don't support it
        This will not catch "forced" mpd streams but there are not a lot so this is acceptable
      */
      if (topicName.startsWith('url:') && (topicName.indexOf('.mpd') !== -1
        || topicName.indexOf('youtu') !== -1)) {
        return null;
      }

      // Increment refCounter
      // Used because multiple component may want to join and leave the same channel, so we prevent one leaving for all

      let refCount = 1;
      if (Object.prototype.hasOwnProperty.call(this.channelsRefCount, topicName)) {
        refCount = this.channelsRefCount[topicName] + 1;
      }

      this.channelsRefCount = {
        ...this.channelsRefCount,
        [topicName]: refCount
      };

      return this.subscribeChannel(topicName, innerName);
    },
    // creates and joins the channel if not existing, without touching its ref count
    subscribeChannel(topicName: string, innerName: string|null = null) {
      // Channel already exists?
      if (Object.prototype.hasOwnProperty.call(this.channels, topicName)) {
        return false;
      }

      return nextTick(() => {
        setTimeout(() => {
          if (this.socket === null
            || Object.prototype.hasOwnProperty.call(this.channels, topicName)) {
            return;
          }

          this.channels[topicName] = markRaw(this.socket.channel(topicName));

          if (this.channels.hasOwnProperty(topicName)) {
            this.channels[topicName].on('playing', (songData: any) => {
              this.setSong(songData);
            });

            this.channels[topicName].on('song_history', (songHistoryData: any) => {
              this.setSongHistory(songHistoryData);
            });

            this.channels[topicName].on('counter_update', (counterData: any) => {
              this.setListeners(counterData);
            });

            this.channels[topicName].on('current_show', (showData: { show: LiveShow|null }) => {
              this.updateShow(topicName, showData);
            });

            this.channels[topicName].on('quit', () => {
              if (topicName.startsWith('listeners:')) {
                this.setListeners({ name: innerName, listeners: 0 });
              } else if (topicName.startsWith('schedule:')) {
                // the schedule server stopped: its show is not updated anymore
                this.updateShow(topicName, null);
              } else {
                this.setSong({ name: topicName, song: null });
              }

              this.leaveChannel(topicName);
            });

            this.channels[topicName].join()
              // .receive('ok', ({ messages }) => console.log('catching up', messages))
              .receive('error', () => {
                if (topicName.startsWith('listeners:')) {
                  this.setListeners({ name: innerName, listeners: 0 });
                } else if (topicName.startsWith('schedule:')) {
                  this.updateShow(topicName, null);
                } else {
                  this.setSong({ name: topicName, song: null });
                }

                // this.leaveChannel(topicName);
              })
              .receive('timeout', () => {
                /* if (topicName.startsWith('listeners:')) {
                  this.setListeners({ name: innerName, listeners: 0 });
                } else {
                  this.setSong({ name: topicName, song: null });
                }

                this.leaveChannel(topicName); */
              });
          }
        }, 50);
      });
    },
    leaveChannel(topicName:string, innerName: string|null = null) {
      // should not happen but...
      if (!topicName || topicName === 'url:null') {
        return false;
      }

      if (this.socket === null
        || !Object.prototype.hasOwnProperty.call(this.channels, topicName)) {
        return;
      }

      // decrement ref count
      if (Object.prototype.hasOwnProperty.call(this.channelsRefCount, topicName)) {
        this.channelsRefCount = {
          ...this.channelsRefCount,
          [topicName]: this.channelsRefCount[topicName] - 1
        };

        // don't leave if refCount not at 0
        if (this.channelsRefCount[topicName] > 0) {
          return;
        }
      }

      this.channels[topicName].leave();
      delete this.channels[topicName];

      if (topicName.startsWith('listeners:')) {
        Object.entries(this.listeners).forEach(
          ([key, _value]) => {
            if (key === innerName) {
              delete this.listeners[key];
            }
          }
        );
      } else if (topicName.startsWith('schedule:')) {
        // without the channel the show would not be updated anymore (only if it is the playing one)
        this.updateShow(topicName, null);
      } else {
        // remove songs when they came from this channel
        Object.entries(this.song).forEach(
          ([key, value]) => {
            if ((value as SongContainer).topic === topicName) {
              delete this.song[key];
            }
          }
        );
      }
    },
    setSong(songData?: any|null) {
      if (!songData) {
        // this.song = {};
        return;
      }

      const { topic, song, stream_id } = songData;

      if (song === null) {
        if (stream_id || topic) {
          delete this.song[stream_id || topic];
        }
        return;
      }

      this.song = {
        ...this.song,
        [stream_id || topic]: markRaw({ topic, song })
      };
    },
    setSongHistory(songHistoryData?: any|null) {
      if (!songHistoryData) {
        // this.songHistory = {};
        return;
      }

      const { topic, history, stream_id } = songHistoryData;

      if (!history) {
        if (stream_id || topic) {
          delete this.songHistory[stream_id || topic];
        }
        return;
      }

      this.songHistory = {
        ...this.songHistory,
        [stream_id || topic]: markRaw({ topic, history })
      };
    },
    setListeners(songData: any|null) {
      if (!songData) {
        return;
      }

      const { name, listeners } = songData;

      if (!name || !listeners || listeners === 0) {
        if (name && listeners !== undefined) {
          delete this.listeners[name];
        }

        return;
      }

      this.listeners = {
        ...this.listeners,
        [name]: listeners
      };
    },
    likeSong(streamId: string, songTitle: string) {
      const topicName = `song:${streamId}`;

      if (this.socket === null
        || !Object.prototype.hasOwnProperty.call(this.channels, topicName)) {
        return false;
      }

      // chat name only when the chat is available for this stream (not for radios, not in the android app)
      const chatStore = useChatStore();
      const name = chatStore.available ? chatStore.name : null;
      const ctrl = Math.floor(Math.random() * Number.MAX_SAFE_INTEGER);
      if (chatStore.available) {
        chatStore.msgCtrls.push(ctrl);
        // same limit as the messages, like the ctrls of the sent messages
        ChatUtils.keepLast(chatStore.msgCtrls, config.CHAT_MAX_MESSAGES);
      }

      this.channels[topicName].push('like:song', {
        song: songTitle,
        stream_id: streamId,
        name,
        ctrl
      });

      return true;
    },
    toggleMute() {
      cookies.set(config.COOKIE_MUTED, !this.muted);
      this.muted = !this.muted;
    },
    setVolume(volume: number) {
      cookies.set(config.COOKIE_VOLUME, volume);
      this.volume = volume;
    },
    volumeFocus(params: {element: keyof Focus, status: boolean}) {
      this.focus[params.element] = params.status;
    },
    setTimer(minutes: number|null) {
      const global = useGlobalStore();

      if (minutes !== null && minutes > 0) {
        cookies.set(config.COOKIE_LAST_TIMER, minutes);
      }

      if (this.externalPlayer === true) {
        AndroidApi.timer(minutes);
        return;
      }

      this.setTimerCommit(minutes);

      // cancelling timer
      if (minutes === null || minutes === 0) {
        global.displayToast({
          message: i18n.global.t('message.player.timer.cancelled'),
          type: config.TOAST_TYPE_INFO
        });
      }

      // setting timer
      if (minutes !== null && minutes > 0) {
        global.displayToast({
          message: i18n.global.t('message.player.timer.set', { minutes }),
          type: config.TOAST_TYPE_INFO
        });

        // silently cancelling previous active timer
        if (this.timerInterval !== null) {
          this.setTimerCommit(null);
        }

        this.timerInterval = setInterval(() => {
          if (this.timer !== null) {
            this.setTimerCommit(this.timer - 1);
          }

          if (this.timer === 0) {
            this.stop();

            global.displayToast({
              message: i18n.global.t('message.player.timer.finish'),
              type: config.TOAST_TYPE_INFO
            });
          }
        }, 60000);
      }

      this.setTimerCommit(minutes);
    },
    setTimerCommit(minutes: number|null) {
      // excludes mobile app
      if ((minutes === null || minutes === 0) && this.timerInterval !== null) {
        clearInterval(this.timerInterval);
        this.timerInterval = null;
      }

      this.timer = minutes || 0;
    },
    updateFlux() {
      this.flux = PlayerUtils.calculatedFlux();
    },
    /* From Android */
    updateTimerEnding(minutes: any) {
      this.setTimerCommit(typeof minutes === 'string' ? parseInt(minutes, 10) : minutes);
    },
    /* From Android */
    updateSong(songData: any|null) {
      this.setSong(songData);
    },
    setVideoModalUrl(url: string|null) {
      this.videoModalUrl = url;
    },
    /* From Android */
    updateStatusFromExternalPlayer(params: any) {
      const scheduleStore = useScheduleStore();
      const streamsStore = useStreamsStore();

      const { playbackState, radioCodeName } = params;

      let radio = null;
      let stream = streamsStore !== undefined
        ? streamsStore.streamRadios.find(s => s.code_name === radioCodeName) : undefined;

      if (!stream) {
        let found = false;
        const radios = Object.keys(scheduleStore.radios);
        let i = 0;
        do {
          const radioStream = scheduleStore.radios[radios[i]]
          && scheduleStore.radios[radios[i]].streams
            ? values(scheduleStore.radios[radios[i]].streams).find(s => s.code_name === radioCodeName) : null;

          if (radioStream) {
            stream = radioStream;
            radio = scheduleStore.radios[radios[i]];
            found = true;
          }
          i += 1;
        } while (!found && i < radios.length);
      }

      if (!stream) {
        return;
      }

      /*
      let radio = null;
      if (stream.radio_stream_code_name) {
        let found = false;
        const radios = Object.keys(scheduleStore.radios);
        let i = 0;
        do {
          radioStream = scheduleStore.radios[radios[i]] !== undefined
          && scheduleStore.radios[radios[i]].streams !== undefined
            ? find(scheduleStore.radios[radios[i]].streams,
              { code_name: stream.radio_stream_code_name }) : undefined;

          if (radioStream !== undefined) {
            radio = scheduleStore.radios[radios[i]];
            found = true;
          }
          i += 1;
        } while (!found && i < radios.length);
      } */

      let newPlaybackState = PlayerStatus.Stopped;

      if (playbackState === config.PLAYER_STATE_PLAYING) {
        newPlaybackState = PlayerStatus.Playing;
      } else if (playbackState === config.PLAYER_STATE_BUFFERING) {
        newPlaybackState = PlayerStatus.Loading;
      }

      if (stream /* && radio.streaming_enabled === true */
        && config.PLAYER_STATE.indexOf(playbackState) !== -1) {
        this.playing = newPlaybackState;
        this.stream = stream;
        this.radio = radio;
        // state.show = show;

        // nextTick(() => {
        //   this.updateShow();
        // });
      }
    }
  }
});
