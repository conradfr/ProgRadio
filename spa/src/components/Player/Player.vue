<template>
  <!-- PLAYER XL -->
  <Transition name="player">
    <div v-if="!reducedPlayer" class="progradio-player player-xl">
      <div class="player-expand d-none d-md-block cursor-pointer" @click="toggleReducedPLayer()">
        <i class="bi bi-arrows-angle-contract"></i>
      </div>
      <Transition name="play-prev-fade" mode="out-in">
        <div v-if="prevStream" class="player-radio-previous"
          :title="$t('message.player.previous', { radio: prevStream.name })"
          @click="togglePrevious">
          <i class="bi-arrow-left-right"></i>
        </div>
      </Transition>
      <div class="h-100 d-flex justify-content-between align-items-center">
        <div class="player-header-xl d-flex align-items-center">
          <PlayerCountryXL v-if="stream" :stream="stream" />
          <PlayerListenersXL v-if="stream" :stream="stream" :radio="radio" />
          <PlayerImageXL v-if="stream" :stream="stream" :radio="radio" />
          <PlayerPlayPause :stream="stream" :playing="playing" @togglePlay="() => togglePlay()" />
          <PlayerInfoXL v-if="stream" :stream="stream" />
          <PlayerInfoRolling v-if="stream" :stream="stream" />
          <div v-if="!stream" class="player-name player-name-help">
            {{ $t('message.player.placeholder') }}
          </div>
        </div>
        <PlayerSongXL v-if="stream" :stream="stream" />
        <div class="player-actions-xl d-flex justify-content-end">
          <PlayerVolumeXL v-if="!externalPlayer" :muted="muted" @toggleMute="() => toggleMute()" />
          <PlayerSaveSong :stream="stream" />
          <PlayerFavorite v-if="stream" :isFavorite="isFavorite" :favoriteTitle="favoriteTitle"
            @favoriteToggle="() => favoriteToggle()" />
          <PlayerChatXL v-if="stream" :radio-name="stream.name" />
          <timer></timer>
          <PlayerOutputSelector v-if="!isSafari && !externalPlayer" :selectedDeviceId="deviceId" :asIcon="true"
            @changeOutput="(newDeviceId: string, stopIfPlaying: boolean) => changeDevice(newDeviceId, stopIfPlaying)"
          />
        </div>
      </div>
    </div>
  </Transition>

  <!-- PLAYER NAVBAR -->
  <Transition name="player">
    <div v-if="reducedPlayer" class="progradio-player player-navbar">
      <div class="d-none d-md-block player-expand cursor-pointer" @click="toggleReducedPLayer()">
        <i class="bi bi-arrows-angle-expand"></i>
      </div>
      <Transition name="play-prev-fade" mode="out-in">
        <div v-if="prevStream" class="player-radio-previous"
         :title="$t('message.player.previous', { radio: prevStream.name })"
         @click="togglePrevious">
          <i class="bi-arrow-left-right"></i>
        </div>
      </Transition>
      <div class="h-100 d-flex justify-content-center align-items-center">
        <div v-if="!externalPlayer"
          class="player-sound player-sound-fader"
          @mouseover="volumeFocus(true)"
          @mouseleave="volumeFocus(false)"
          @click.stop="toggleMute">
          <i class="bi"
             :class="{
            'bi-volume-mute-fill': muted || focus.icon,
            'player-muted': muted,
            'bi-volume-up-fill': !(muted || focus.icon) && volume > 4,
            'bi-volume-down-fill': !(muted || focus.icon) && volume <= 4
          }"></i>
        </div>
        <PlayerPlayPause :stream="stream" :playing="playing" @togglePlay="() => togglePlay()" />
        <PlayerOutputSelector v-if="!isSafari && !externalPlayer" :selectedDeviceId="deviceId"
          @changeOutput="(newDeviceId: string, stopIfPlaying: boolean) => changeDevice(newDeviceId, stopIfPlaying)"
        />
        <PlayerInfoRolling v-if="stream" :stream="stream" />
        <Transition name="timer-fade" mode="out-in">
          <PlayerSaveSong v-if="userLogged && currentSong && currentSong[0]" :stream="stream" />
        </Transition>
        <div v-if="!stream" class="player-name player-name-help">
          {{ $t('message.player.placeholder') }}
        </div>
        <PlayerFavorite v-if="stream" :isFavorite="isFavorite" :favoriteTitle="favoriteTitle"
          @favoriteToggle="() => favoriteToggle()" />
        <timer></timer>
      </div>
      <PlayerVolumeNavbar v-if="displayVolume" />
    </div>
  </Transition>
  <audio id="videoplayer1" playsinline="playsinline" style="display:none"></audio>
  <audio id="videoplayer2" playsinline="playsinline" style="display:none"></audio>
</template>

<script lang="ts">
import { defineComponent, markRaw } from 'vue';
import { mapState, mapActions } from 'pinia';

import { useGlobalStore } from '@/stores/globalStore';
import { usePlayerStore } from '@/stores/playerStore';
import { useScheduleStore } from '@/stores/scheduleStore';
import { useStreamsStore } from '@/stores/streamsStore';
import { useUserStore } from '@/stores/userStore';

import PlayerStatus from '@/types/player_status';
import type { PlayOptions } from '@/types/play_options';

import * as config from '@/config/config';
import AndroidApi from '@/api/AndroidApi';
import PlayerUtils from '@/utils/PlayerUtils';
import tooltip from '@/utils/tooltip';
import cookies from '@/utils/cookies';
import hlsUtils from '@/utils/hlsUtils';
import type Hls from '../../../../public/js/hls.js';

import PlayerFavorite from './Common/PlayerFavorite.vue';
import PlayerPlayPause from './Common/PlayerPlayPause.vue';
import PlayerSaveSong from './Common/PlayerSaveSong.vue';
import Timer from '../Timer/Timer.vue';
import PlayerOutputSelector from './Common/PlayerOutputSelector.vue';

import PlayerInfoRolling from './Common/PlayerInfoRolling.vue';
import PlayerVolumeNavbar from './Navbar/PlayerVolumeNavbar.vue';

import PlayerImageXL from './XL/PlayerImageXL.vue';
import PlayerInfoXL from './XL/PlayerInfoXL.vue';
import PlayerSongXL from './XL/PlayerSongXL.vue';
import PlayerVolumeXL from './XL/PlayerVolumeXL.vue';
import PlayerListenersXL from './XL/PlayerListenersXL.vue';
import PlayerCountryXL from './XL/PlayerCountryXL.vue';
import PlayerChatXL from './XL/PlayerChatXL.vue';

/* we load the hls script dynamically once, reducing initial app load */
const loadHls = () => {
  return new Promise((resolve, reject) => {
    const hlsElem = document.getElementById('hls-script');
    if (hlsElem !== null) {
      resolve(true);
      return;
    }

    const hlsScript = document.createElement('script');
    hlsScript.type = 'text/javascript';
    hlsScript.id = 'hls-script';
    hlsScript.src = '/js/hls.light.min.js';
    hlsScript.onload = resolve;
    hlsScript.onerror = reject;
    document.body.appendChild(hlsScript);
  });
};

/* we load the dash script dynamically once, reducing initial app load */
const loadDash = () => {
  return new Promise((resolve, reject) => {
    const dashElem = document.getElementById('dash-script');
    if (dashElem !== null) {
      resolve(true);
      return;
    }

    const dashScript = document.createElement('script');
    dashScript.type = 'text/javascript';
    dashScript.id = 'dash-script';
    dashScript.src = '/js/dash.all.min.js';
    dashScript.onload = resolve;
    dashScript.onerror = reject;
    document.body.appendChild(dashScript);
  });
};

interface PlayerRadio {
  id: 1|2,
  url: string|null
  timer: number|null
  hls: Hls|null
  dash: any|null
  elementId: string,
  element: HTMLElement|null
  startedAt: Date|null
}

interface PlayerAudio {
  current: 1|2|null
  player1: PlayerRadio
  player2: PlayerRadio
}

export default defineComponent({
  name: 'Player',
  components: {
    PlayerPlayPause,
    PlayerInfoRolling,
    PlayerImageXL,
    PlayerInfoXL,
    PlayerSongXL,
    PlayerVolumeXL,
    PlayerListenersXL,
    PlayerCountryXL,
    PlayerFavorite,
    PlayerSaveSong,
    PlayerChatXL,
    Timer,
    PlayerVolumeNavbar,
    PlayerOutputSelector,
  },
  data(): {
    PlayerStatus: any,
    audio: PlayerAudio,
    hls: Hls|null,
    debounce: boolean,
    locale: string,
    videoModalElem: any,
    videoModalInstance: any,
    reducedPlayer: boolean,
    isSafari: boolean,
    deviceId: string,
    joinedScheduleChannel: string|null,
  } {
    return {
      PlayerStatus,
      audio: {
        current: null,
        player1: {
          id: 1,
          url: null,
          timer: null,
          hls: null,
          dash: null,
          elementId: 'videoplayer1',
          element: null,
          startedAt: null
        },
        player2: {
          id: 2,
          url: null,
          timer: null,
          hls: null,
          dash: null,
          elementId: 'videoplayer2',
          element: null,
          startedAt: null
        }
      },
      /*
        As the volume icon may be shown instead of the mute icon on tablets and a click event
        also triggers a mouseover event before it, we avoid showing the volume fader if a mouseover
        is immediately followed by a click
      */
      debounce: false,
      hls: null,
      locale: this.$i18n.locale,
      videoModalElem: null,
      videoModalInstance: null,
      reducedPlayer: cookies.get(config.COOKIE_REDUCED_PLAYER, false) === 'true',
      // currently Safari does not list output devices, only input so we have to exclude the feature to do so
      isSafari: /^((?!chrome|android).)*safari/i.test(navigator.userAgent),
      // this is the default value for Chrome. Firefox is empty string but won't assign to the select anyway
      deviceId: 'default',
      // sub radio code name of the schedule channel joined for the current show
      joinedScheduleChannel: null,
    };
  },
  created() {
    window.addEventListener('beforeunload', this.beforeWindowUnload);

    // timer on mobile menu
    const mobileTimerElems = document.getElementsByClassName(config.MOBILE_MENU_TIMER_CLASSNAME);

    Array.prototype.forEach.call(mobileTimerElems, (element) => {
      element.classList.remove('disabled');
    });
  },
  mounted() {
    // we refresh the state if the app is running
    if (this.externalPlayer === true) {
      AndroidApi.getState();
    } else {
      // @ts-ignore
      if (window.navigator.connection !== undefined) {
        // @ts-ignore
        window.navigator.connection.onchange = this.updateFlux();
      }

      // OS hotkeys support
      if ('mediaSession' in navigator) {
        setTimeout(
            () => {
              navigator.mediaSession.setActionHandler('previoustrack', this.keyPlayPrevious.bind(this));
              navigator.mediaSession.setActionHandler('nexttrack', this.keyPlayNext.bind(this));
              navigator.mediaSession.setActionHandler('play', this.keyPlayPause.bind(this));
              navigator.mediaSession.setActionHandler('pause', this.keyPlayPause.bind(this));
            },
            250
        );
      }
    }
  },
  beforeUnmount() {
    this.leaveCurrentScheduleChannel();
  },
  watch: {
    // the schedule channel pushes the current show (playerStore.updateShow), joined here once
    // for the player: PlayerInfoXL and PlayerInfoRolling (desktop / mobile) are both rendered.
    // Only fires when the sub radio changes, not when the same stream object is replaced
    scheduleChannelCodeName: {
      immediate: true,
      handler(codeName: string|null) {
        this.leaveCurrentScheduleChannel();

        if (codeName) {
          this.joinScheduleChannel(codeName);
          this.joinedScheduleChannel = codeName;
        }
      }
    },
    playing(val: PlayerStatus) {
      if (this.stream === null) {
        return;
      }

      // if (val === PlayerStatus.Playing) {
      //   let channelName;
      //
      //   if ((this.radio.type === config.PLAYER_TYPE_RADIO
      //           && this.radio.streams[this.radioStreamCodeName!].current_song === true)
      //       || (this.radio.type === config.PLAYER_TYPE_STREAM
      //           && this.radio.current_song === true)) {
      //     const channelNameEnd = this.radio.type === config.PLAYER_TYPE_RADIO
      //         ? this.radioStreamCodeName : this.radio.radio_stream_code_name;
      //     channelName = `song:${channelNameEnd}`;
      //   } else {
      //     channelName = `url:${this.streamUrl}`;
      //   }
      //
      //   this.joinChannel(channelName);
      // }

      if (this.externalPlayer === true) { return; }

      if (val === PlayerStatus.Loading && this.streamUrl !== null) {
        const options = PlayerUtils.buildPlayOptions(this.stream);
        this.play(this.streamUrl, options);
      } else if (val === PlayerStatus.Stopped) {
        this.pause();
        // this.stop();
      }
    },
    videoModalUrl(newVal) {
      if (!newVal) {
        this.hideVideoModal();
        return;
      }

      this.showVideoModal();
    },
    muted(val) {
      if (this.externalPlayer === true) { return; }

      /* if (window.audio !== undefined && window.audio !== null) {
        window.audio.muted = val;
      } */

      if (this.currentPlayer !== null && this.currentPlayer.element !== null) {
        this.currentPlayer.element.muted = val;
      }
    },
    volume(val) {
      if (this.externalPlayer === true) { return; }

      /* if (window.audio !== undefined && window.audio !== null) {
        window.audio.volume = (val * 0.1);
      } */

      if (this.currentPlayer !== null && this.currentPlayer.element !== null) {
        this.currentPlayer.element.volume = (val * 0.1);
      }
    },
    radioShowWatching(newVal, oldVal) {
      if (this.externalPlayer === true || this.playing !== PlayerStatus.Playing) { return; }

      let display = false;
      const [oldPlaying, oldRadio, oldShow] = oldVal.split('|');
      const [_newPlaying, newRadio, newShow] = newVal.split('|');

      if (newRadio === 'null') {
        return;
      }

      if (oldRadio === newRadio && oldPlaying === 'false') {
        display = true;
      } else if (oldRadio !== newRadio) {
        display = true;
      } else if (oldRadio === newRadio && oldShow !== newShow && newShow !== 'null') {
        display = true;
      }

      if (display) {
        PlayerUtils.showNotification(
            this.stream,
            this.radio,
            this.show
        );
      }
    }
  },
  computed: {
    ...mapState(useScheduleStore, { isRadioFavorite: 'isFavorite', collection: 'collections' }),
    ...mapState(useUserStore, { userLogged: 'logged' }),
    ...mapState(useStreamsStore, {
      streamFavorites: 'favorites',
      streamsProxyUrl: 'streamsProxyUrl',
      streamsProxyKey: 'streamsProxyKey'
    }),
    ...mapState(usePlayerStore, [
      'flux',
      'focus',
      'timer',
      'displayVolume',
      'streamUrl',
      'timerIsActive',
      'stream',
      'radio',
      'prevStream',
      'externalPlayer',
      'playing',
      'muted',
      'volume',
      'currentSong',
      'videoModalUrl'
    ]),
    currentPlayer(): any|null {
      if (this.audio.current === null) {
        return null;
      }

      return this.audio[`player${this.audio.current}`];
    },
    isFavorite(store: any): boolean {
      // (I don't remember where that store argument comes from and why it works)
      if (this.stream === null) {
        return false;
      }

      // radio
      if (this.radio) {
        return store.isRadioFavorite(this.radio.code_name);
      }

      // stream
      return this.streamFavorites && this.streamFavorites.length > 0
        ? this.streamFavorites.indexOf(this.stream.code_name) !== -1
        : false;
    },
    favoriteTitle(): string {
      return (this.stream !== null && this.isFavorite === true
          ? this.$t('message.player.favorites.remove')
          : this.$t('message.player.favorites.add'));
    },
    /* used to watch multiple properties at once (will not be necessary in Vue3) */
    /* todo revisit now that we use Vue 3 */
    // stream has a sub_radio (so probably a schedule)
    scheduleChannelCodeName(): string|null {
      return this.stream?.radio_stream_code_name || null;
    },
    radioShowWatching(): string {
      const radio = this.radio !== null ? this.radio.code_name : 'null';
      const show = this.show ? this.show.hash : 'null';
      return `${this.playing}|${radio}|${show}`;
    }
  },
  methods: {
    ...mapActions(useGlobalStore, ['displayToast']),
    ...mapActions(useUserStore, ['toggleFavorite']),
    ...mapActions(usePlayerStore, {
      togglePreviousDispatch: 'togglePrevious',
      toggleMuteDispatch: 'toggleMute',
      togglePlayDispatch: 'togglePlay',
      playNextDispatch: 'playNext',
      playPreviousDispatch: 'playPrevious',
      stopDispatch: 'stop',
      volumeFocusDispatch: 'volumeFocus',
      // joinChannel: 'joinChannel',
      updateFlux: 'updateFlux',
      playError: 'playError',
      setPlayerStatus: 'setPlayerStatus',
      setStreamPlayingError: 'setStreamPlayingError',
      setVideoModalUrl: 'setVideoModalUrl',
      joinScheduleChannel: 'joinScheduleChannel',
      leaveScheduleChannel: 'leaveScheduleChannel'
    }),
    leaveCurrentScheduleChannel() {
      if (this.joinedScheduleChannel) {
        this.leaveScheduleChannel(this.joinedScheduleChannel);
        this.joinedScheduleChannel = null;
      }
    },
    beforeWindowUnload() {
      if (this.externalPlayer === false && this.playing !== PlayerStatus.Stopped) {
        this.stop();
      }
    },
    keyPlayPause() {
      this.togglePlayDispatch();
      // throttle(function (this: any) { this.togglePlayDispatch(); }, 200, { leading: true, trailing: false });
    },
    keyPlayPrevious() {
      this.playPreviousDispatch();
      // throttle(function (this: any) { this.playPreviousDispatch(); }, 200, { leading: true, trailing: false });
    },
    keyPlayNext() {
      this.playNextDispatch();
      // throttle(function (this: any) { this.playNextDispatch(); }, 200, { leading: true, trailing: false });
    },
    toggleMute() {
      this.toggleMuteDispatch();

      this.debounce = true;
      setTimeout(
          () => {
            this.debounce = false;
          },
          300
      );
    },
    togglePlay() {
      if (this.externalPlayer === false) {
        this.$gtag.event(config.GTAG_ACTION_TOGGLE_PLAY, {
          event_category: config.GTAG_CATEGORY_PLAYER,
          event_label: this.stream ? this.stream.id : null,
          value: config.GTAG_ACTION_TOGGLE_PLAY_VALUE
        });
      }

      this.togglePlayDispatch();
    },
    play(url: string, options?: PlayOptions) {
      this.hideVideoModal();

      // this.stop();
      // if (this.playerStore.playing === true) {
      //   this.pause();
      // } else {
      // this stream was the previously paused one
      if (this.currentPlayer !== null && this.currentPlayer.url === url) {
        if (this.currentPlayer.timer !== null) {
          clearTimeout(this.currentPlayer.timer);
          this.currentPlayer.timer = null;
        }
        this.currentPlayer.element.volume = (this.volume * 0.1);
        this.playingStarted(this.currentPlayer);
        return;
      }
      // }

      let startPlayPromise;
      this.setNextPlayer(url);

      // the player of this call: handlers below ignore it once replaced or stopped
      // (currentPlayer is computed from audio.current, so it can't be compared to it)
      const player = this.currentPlayer;

      if (this.currentPlayer.timer !== null) {
        clearTimeout(this.currentPlayer.timer);
        this.currentPlayer.timer = null;
      }

      // previous stream is the same as this one
      if (this.currentPlayer.url === url && this.currentPlayer.element) {
        this.currentPlayer.element.volume = (this.volume * 0.1);
        this.playingStarted(this.currentPlayer);
        return;
      }

      this.currentPlayer.startedAt = Date.now();
      this.currentPlayer.url = url;

      const isHls = url.indexOf('.m3u8') !== -1 || (options && options.force_hls);

      // native hls goes through the regular element.src way below
      if (isHls && !hlsUtils.canPlayNatively()) {
        loadHls().then(() => {
          // @ts-ignore
          if (Hls.isSupported()) {
            this.currentPlayer.element = document.getElementById(this.currentPlayer.elementId);

            // specific output
            if (this.deviceId && this.deviceId !== '' && this.deviceId !== 'default' && this.currentPlayer.element) {
              this.currentPlayer.element.setSinkId(this.deviceId);
            }

            // @ts-ignore
            this.currentPlayer.hls = new Hls(config.HLS_CONFIG);
            hlsUtils.limitQuality(this.currentPlayer.hls);
            // bind them together
            this.currentPlayer.hls.attachMedia(this.currentPlayer.element);

            // @ts-ignore
            this.currentPlayer.hls.on(Hls.Events.ERROR, (_event, data) => {
              if (player.id !== this.audio.current || player.url !== url) {
                return;
              }

              if (data.fatal) {
                this.displayToast({
                  message: this.$t('message.player.play_error'),
                  type: 'error'
                });

                this.setPlayerStatus(PlayerStatus.Stopped);
                this.stop();
                this.playError();

                if (this.stream) {
                  this.setStreamPlayingError(this.stream.id, data.details);
                }
              }
            });

            // @ts-ignore
            /*
            this.currentPlayer.hls.on(Hls.Events.FRAG_PARSING_METADATA, (event, data) => {
              if (data) {
                console.log("Data", data);
              } else {
                console.log('no data');
              }
            });
             */

            // @ts-ignore
            this.currentPlayer.hls.on(Hls.Events.MEDIA_ATTACHED, () => {
              this.currentPlayer.hls.loadSource(url);
              // @ts-ignore
              this.currentPlayer.hls.on(Hls.Events.MANIFEST_PARSED, () => {
                this.currentPlayer.element.muted = this.muted;
                this.currentPlayer.element.volume = (this.volume * 0.1);
                startPlayPromise = this.currentPlayer.element.play();
                this.playingStarted(this.currentPlayer);
              });
            });
          }
        });
      } else if (url.indexOf('.mpd') !== -1 || (options && options.force_mpd)) {
        loadDash().then(() => {
          this.currentPlayer.element = document.getElementById(this.currentPlayer.elementId);

          // specific output
          if (this.deviceId && this.deviceId !== '' && this.deviceId !== 'default' && this.currentPlayer.element) {
            this.currentPlayer.element.setSinkId(this.deviceId);
          }

          // @ts-ignore
          // eslint-disable-next-line no-undef
          this.currentPlayer.dash = dashjs.MediaPlayer().create();
          this.currentPlayer.dash.initialize(this.currentPlayer.element, url, false);

          this.currentPlayer.dash.on('error', () => {
            if (player.id !== this.audio.current || player.url !== url) {
              return;
            }

            this.displayToast({
              message: this.$t('message.player.play_error'),
              type: 'error'
            });

            this.setPlayerStatus(PlayerStatus.Stopped);
            this.stop();
            this.playError();

            if (this.stream) {
              this.setStreamPlayingError(this.stream.id);
            }
          });

          this.currentPlayer.dash.on('canPlay', () => {
            if (player.id === this.audio.current && player.url === url) {
              this.currentPlayer.element.muted = this.muted;
              this.currentPlayer.element.volume = (this.volume * 0.1);
            }

            startPlayPromise = this.currentPlayer.element.play();
            this.playingStarted(this.currentPlayer);
          });
        });
      } else if (options && options.force_proxy) {
        this.play(`${this.streamsProxyUrl}?k=${this.streamsProxyKey}&stream=${url}`);
      } else {
        // const streamUrl = (url.substring(0, 5) !== 'https')
        // ? `${this.streamsProxyUrl}?k=${this.streamsProxyKey}&stream=${url}` : url;

        const streamUrl = url;
        this.currentPlayer.element = document.getElementById(this.currentPlayer.elementId);
        this.currentPlayer.element.src = streamUrl;

        // this.currentPlayer.element = new Audio(streamUrl);
        this.currentPlayer.element.muted = this.muted;
        this.currentPlayer.element.volume = (this.volume * 0.1);
        startPlayPromise = this.currentPlayer.element.play();

        // specific output
        if (this.deviceId && this.deviceId !== '' && this.deviceId !== 'default' && this.currentPlayer.element) {
          this.currentPlayer.element.setSinkId(this.deviceId);
        }
      }

      if (startPlayPromise !== undefined) {
        startPlayPromise.then(() => {
          this.playingStarted(this.currentPlayer);
        }).catch((error: any) => {
          // replaced or stopped on purpose: stopping a pending play() rejects it with an AbortError
          if (player.id !== this.audio.current || player.url !== url || error.name === 'AbortError') {
            return;
          }

          // if stream failed and is http we try to switch to our https proxy
          if (url.trim().substring(0, 5) !== 'https') {
            this.stop();
            this.play(url, { ...options, force_proxy: true });
            return;
          }

          this.setPlayerStatus(PlayerStatus.Stopped);
          this.stop();

          if (error.name === 'NotAllowedError') {
            this.displayToast({
              message: this.$t('message.player.autoplay_error'),
              type: 'error'
            });
          } else {
            this.displayToast({
              message: this.$t('message.player.play_error'),
              type: 'error'
            });

            this.playError();

            if (this.stream) {
              this.setStreamPlayingError(this.stream.id, error.name);
            }
          }
        });
      }
    },
    pause() {
      if (this.currentPlayer === null) {
        return;
      }

      if (this.flux.allowTwoFeeds === false) {
        this.stop();
        return;
      }

      // allow quick real stop at stream' start
      if ((Date.now() - this.currentPlayer.startedAt) / 1000 <= config.PLAYER_MAX_SECONDS_TO_STOP) {
        this.stop();
        return;
      }
      if (this.currentPlayer.element !== undefined && this.currentPlayer.element !== null) {
        this.currentPlayer.element.volume = 0;

        this.currentPlayer.timer = setTimeout(
            // eslint-disable-next-line @typescript-eslint/no-implied-eval
            this.resetPlayer,
            this.flux.delayBeforeStop,
            this.audio.current
        );
      }
    },
    stop() {
      if (this.currentPlayer === null) {
        return;
      }

      if (this.currentPlayer.element !== undefined && this.currentPlayer.element !== null) {
        this.currentPlayer.element.pause();
        // not src = '' which is an invalid url for the browser
        this.currentPlayer.element.removeAttribute('src');
        this.currentPlayer.element.load();
      }

      if (this.currentPlayer.timer !== null) {
        clearTimeout(this.currentPlayer.timer);
      }

      if (this.currentPlayer.hls !== null) {
        this.currentPlayer.hls.destroy();
        this.currentPlayer.hls = null;
      }

      if (this.currentPlayer.dash !== null) {
        this.currentPlayer.dash.destroy();
        this.currentPlayer.dash = null;
      }

      this.currentPlayer.element = null;
      this.currentPlayer.url = null;
      this.currentPlayer.startedAt = null;

      // delete window.audio;
    },
    /* eslint-disable no-param-reassign */
    resetPlayer(playerNumber: number) {
      /// @ts-ignore
      const player = this.audio[`player${playerNumber}`];

      if (player === undefined || player === null) {
        return;
      }

      if (player.element !== undefined && player.element !== null) {
        player.element.pause();
        player.element.removeAttribute('src');
        player.element.load();
      }

      if (player.timer !== null) {
        clearTimeout(player.timer);
        player.timer = null;
      }

      if (player.hls !== null) {
        player.hls.destroy();
        player.hls = null;
      }

      if (player.dash !== null) {
        player.dash.destroy();
        player.dash = null;
      }

      player.element = null;
      player.url = null;
      player.startedAt = null;
      // delete window.audio;
      // delete window.audio;
    },
    playingStarted(player: PlayerRadio) {
      if (player.id !== this.audio.current) {
        return;
      }

      this.setPlayerStatus(PlayerStatus.Playing);
      tooltip.set('player-timer', config.COOKIE_TOOLTIP_TIMER);
    },
    favoriteToggle() {
      if (this.stream) {
        this.$gtag.event(config.GTAG_ACTION_FAVORITE_TOGGLE, {
          event_category: config.GTAG_CATEGORY_PLAYER,
          event_label: this.stream.id,
          value: config.GTAG_ACTION_FAVORITE_TOGGLE_VALUE
        });

        this.toggleFavorite(this.radio || this.stream);
      }
    },
    volumeFocus(status: boolean) {
      setTimeout(
          () => {
            if (!this.debounce) {
              this.volumeFocusDispatch({ element: 'icon', status });
            }
          },
          200
      );
    },
    togglePrevious() {
      if (!this.prevStream) {
        return;
      }

      this.$gtag.event(config.GTAG_ACTION_TOGGLE_PREVIOUS, {
        event_category: config.GTAG_CATEGORY_PLAYER,
        event_label: this.prevStream.id,
        value: config.GTAG_ACTION_TOGGLE_PREVIOUS_VALUE
      });

      this.togglePreviousDispatch();
    },
    setNextPlayer(nextUrl: string) {
      const nextPlayerId = this.audio.current === 1 ? 2 : 1;

      if (this.audio[`player${nextPlayerId}`] !== null
          && this.audio[`player${nextPlayerId}`].element !== null
          && this.audio[`player${nextPlayerId}`].url !== null
          && this.audio[`player${nextPlayerId}`].url !== nextUrl) {
        this.resetPlayer(nextPlayerId);
      }

      this.audio.current = nextPlayerId;
    },
    showVideoModal() {
      if (!this.videoModalElem) {
        this.videoModalElem = document.getElementById('playerVideoModal');
      }

      if (!this.videoModalInstance) {
        // markRaw: not wrapped in reactive proxies (with its elements, backdrop ...), only its methods are called
        // @ts-expect-error bootstrap is defined on global scope
        // eslint-disable-next-line no-undef
        this.videoModalInstance = markRaw(new bootstrap.Modal(this.videoModalElem));
      }

      if (this.videoModalInstance) {
        this.videoModalElem.addEventListener('hidden.bs.modal', () => {
          this.setVideoModalUrl(null);
        });

        this.videoModalInstance.show();
      }
    },
    hideVideoModal() {
      if (this.videoModalInstance) {
        this.videoModalInstance.hide();
      }
    },
    toggleReducedPLayer() {
      this.$gtag.event(config.GTAG_ACTION_PLAYER_EXPAND, {
        event_category: config.GTAG_CATEGORY_PLAYER,
        event_label: this.reducedPlayer ? 'expand' : 'reduce',
        value: config.GTAG_ACTION_PLAYER_EXPAND_VALUE
      });

      cookies.set(config.COOKIE_REDUCED_PLAYER, !this.reducedPlayer);
      this.reducedPlayer = !this.reducedPlayer;
    },
    changeDevice(deviceId: string, stopIfPlaying: boolean = false) {
      if (stopIfPlaying) {
        this.stopDispatch();
      }

      this.deviceId = deviceId;
      // Browser have inconsistent default behavior for default output.
      deviceId = deviceId && deviceId !== '' && deviceId !== 'default' ? deviceId : '';
      if (this.audio.player1 && this.audio.player1.element) {
        if (stopIfPlaying) {
          (this.audio.player1.element as HTMLMediaElement).pause();
        }

        // @ts-ignore
        (this.audio.player1.element as HTMLMediaElement).setSinkId(deviceId);
      }

      if (this.audio.player2 && this.audio.player2.element) {
        if (stopIfPlaying) {
          (this.audio.player2.element as HTMLMediaElement).pause();
        }

        // @ts-ignore
        (this.audio.player2.element as HTMLMediaElement).setSinkId(deviceId);
      }
    },
  },
});
</script>
