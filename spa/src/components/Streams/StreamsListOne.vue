<template>
  <div class="streams-one rounded-1 border"
    :class="{
     'streams-one-play-active': (playingStream && stream.code_name === playingStream.code_name),
     'streams-one-play-paused': (playingStream && stream.code_name === playingStream.code_name
        && playing === PlayerStatus.Stopped)
    }"
    @mouseover="hover = true"
    @mouseleave="hover = false">
    <div v-once class="streams-one-img" @click="playStop">
      <img class="streams-one-img-logo"
           :loading="priorityImage ? 'eager' : 'lazy'"
           :fetchpriority="priorityImage ? 'high' : undefined"
           decoding="async" alt="" :src="imgUrl"
           @error="imgError">
      <div class="streams-one-img-play"></div>
    </div>
    <div class="streams-one-name" :title="$t('message.streaming.more')"
      @click="nameClick(stream.code_name)">
      <span v-once class="streams-one-name-detail">{{ stream.name }}</span>
      <div v-if="!hover && currentSong" class="streams-one-song">
        <span class="note-title">♫</span>&nbsp;{{ currentSong }}
      </div>
      <div v-else-if="!hover && !currentSong && currentShow" class="streams-one-song">
        {{ currentShow }}
      </div>
      <div v-else-if="tags || genres" v-once class="streams-one-tags">
        <span v-for="genre in genres" :key="genre"
              class="badge badge-inverse"
              @click.stop="tagClick(genre)">
          {{ genre }}
        </span>

        <span v-for="tag in tags" :key="tag"
          class="badge badge-inverse"
          @click.stop="tagClick(tag)">
          #{{ tag }}
        </span>
      </div>
    </div>
    <div class="streams-one-fav cursor-pointer"
      :class="{ 'streams-one-fav-isfavorite': isFavorite }"
      @click.stop="toggleFavorite">
      <img class="streams-one-icon" :src="`${$CDN_BASE_URL}img/favorites_streams.svg`">
    </div>
    <div
      v-if="(selectedCountry === code_all
        || selectedCountry === code_favorites || selectedCountry === code_last)
          && stream.country_code !== null"
      class="streams-one-flag cursor-pointer"
      @click.stop="flagClick">
      <vue-flag
        v-once
        :code="stream.country_code"
        size="micro"
      />
    </div>
    <div
      v-if="userLogged && userIsAdmin"
      v-tooltip
      class="streams-one-admin-info cursor-pointer"
      style="margin-top: 2px"
      data-bs-html="true"
      :title="adminInfoTooltip">
      <i class="bi bi-info-circle"></i>
    </div>
    <div
        v-if="userLogged && userIsAdmin"
        class="streams-one-admin-copy cursor-pointer"
        style="margin-top: 2px"
        @click.stop="copyIdToClipboard">
      <i class="bi bi-clipboard"></i>
    </div>
    <div
        v-if="userLogged && userIsAdmin"
        class="streams-one-admin-edit cursor-pointer"
        style="margin-top: 2px">
      <a target="_blank" :href="`/${locale}/admin/overloading/${stream.code_name}`"><i class="bi bi-pen"></i></a>
    </div>
    <div
        v-if="stream.popup"
        class="streams-one-popup"
        :title="$t('message.streaming.popup')">
      <i class="bi bi-exclamation-circle"></i>
    </div>
    <div
        v-if="hasErrors"
        class="streams-one-errors"
        :title="$t('message.streaming.playing_errors')">
      <i class="bi bi-exclamation-circle"></i>
    </div>
    <div v-if="liveListenersCount && liveListenersCount > 0" class="streams-one-listeners"
      :title="$t('message.streaming.listeners', liveListenersCount, { how_many: liveListenersCount})">
      <span class="badge rounded-pill text-bg-secondary">
        {{ liveListenersCount }}
      </span>
    </div>
  </div>
</template>

<script lang="ts">
import { defineComponent, nextTick, toRaw } from 'vue';
import { mapState, mapActions } from 'pinia';
import type { PropType } from 'vue';

import { useGlobalStore } from '@/stores/globalStore.ts';
import { useStreamsStore } from '@/stores/streamsStore';
import { usePlayerStore } from '@/stores/playerStore';
import { useUserStore } from '@/stores/userStore';

import type { Stream } from '@/types/stream';
import PlayerStatus from '@/types/player_status';
import StreamsUtils from '@/utils/StreamsUtils';
import PlayerUtils from '@/utils/PlayerUtils';
import tooltip from '@/directives/tooltip'

import * as config from '@/config/config';

// used to space the channel joins a bit
const MAX_RANDOM_MS = 1000;

export default defineComponent({
  directives: {
    tooltip
  },
  props: {
    stream: {
      type: Object as PropType<Stream>,
      required: true
    },
    // first cards of the page (LCP): no lazy loading, high priority. Read once (v-once), before src
    priorityImage: Boolean
  },
  data(): {
    PlayerStatus: any,
    currentSong: string|null,
    currentShow: string|null,
    hover: boolean,
    code_all: string,
    code_last: string,
    code_favorites: string,
    imgUrl: string|undefined,
    locale: any
  } {
    const img = StreamsUtils.getPictureUrl(this.stream, this.radio);

    return {
      PlayerStatus,
      currentSong: null,
      currentShow: null,
      hover: false,
      code_all: config.STREAMING_CATEGORY_ALL,
      code_last: config.STREAMING_CATEGORY_LAST,
      code_favorites: config.STREAMING_CATEGORY_FAVORITES,
      imgUrl: img ?? undefined,
      locale: this.$i18n.locale,
    };
  },
  beforeMount() {
    if (this.song[this.stream.id] && this.song[this.stream.id].song) {
      this.currentSong = PlayerUtils.formatSong(this.song[this.stream.id].song);
    }

    if (this.stream.radio_stream_code_name && this.shows[this.stream.radio_stream_code_name]
      && this.shows[this.stream.radio_stream_code_name].show) {
      this.currentShow = this.shows[this.stream.radio_stream_code_name].show.title || null;
    }

    this.joinChannels();
  },
  mounted() {
    document.addEventListener('visibilitychange', this.visibilityChange);
  },
  beforeUnmount() {
    document.removeEventListener('visibilitychange', this.visibilityChange);
    this.leaveChannels();
  },
  // We do not use the getter player.liveSong due to performance as it would be called each time
  // a song update for any radio by each instances of this component
  watch: {
    liveSong(newVal) {
      const newValObject = toRaw(newVal);

      if (newValObject === null) {
        this.currentSong = null;
        return;
      }

      this.currentSong = PlayerUtils.formatSong(newValObject.song);
    },
    liveShow(newVal) {
      const newValObject = toRaw(newVal);

      if (newValObject === null) {
        this.currentShow = null;
        return;
      }

      this.currentShow = newValObject.show ? newValObject.show.title : null;
    },
  },
  computed: {
    ...mapState(usePlayerStore, [
      'playing',
      'externalPlayer',
      'song',
      'shows',
      'listeners',
      'radio'
    ]),
    ...mapState(usePlayerStore, {
      playingStream: 'stream'
    }),
    ...mapState(useStreamsStore, ['selectedCountry', 'favorites']),
    ...mapState(useUserStore, { userLogged: 'logged', userIsAdmin: 'isAdmin' }),
    isFavorite() {
      return this.favorites && Array.isArray(this.favorites) && this.favorites.indexOf(this.stream.code_name) !== -1;
    },
    hasErrors() {
      return this.stream.playing_error && this.stream.playing_error >= config.ERROR_DISPLAY_THRESHOLD;
    },
    liveSong() {
      if (!(this.stream.id in this.song)) {
        return null;
      }

      return this.song[this.stream.id];
    },
    liveShow() {
      if (!this.stream.radio_stream_code_name
        && !Object.prototype.hasOwnProperty.call(this.shows, this.stream.radio_stream_code_name)) {
        return null;
      }

      return this.shows[this.stream.radio_stream_code_name];
    },
    liveListenersCount() {
      if (!(this.stream.id in this.listeners)) {
        return null;
      }

      if (!this.listeners[this.stream.id] || this.listeners[this.stream.id] === 0) {
        return null;
      }

      return this.listeners[this.stream.id];
    },
    genres() {
      if (!this.stream.genres || typeof this.stream.genres !== 'string') {
        return [];
      }

      return [...new Set(this.stream.genres.split(','))];
    },
    tags() {
      if (!this.stream.tags || typeof this.stream.tags !== 'string') {
        return [];
      }

      return [...new Set(this.stream.tags.split(','))];
    },
    adminInfoTooltip() {
      if (!this.userLogged || !this.userIsAdmin) {
        return '';
      }

      return `ssl: ${this.stream.stream_url.startsWith('https') ? 'yes' : 'no' }<br>source: ${this.stream.source || 'n/a'}`
    }
  },
  methods: {
    // missing logo: the placeholder (once, in case it fails too)
    imgError(event: Event) {
      const placeholder = `${this.$CDN_BASE_URL}${config.THUMBNAIL_STREAM_PLACEHOLDER}`;
      const imgElem = event.target as HTMLImageElement;

      // the attribute, not .src which is resolved to an absolute url
      if (imgElem.getAttribute('src') !== placeholder) {
        imgElem.src = placeholder;
      }
    },
    ...mapActions(useGlobalStore, ['displayToast']),
    ...mapActions(useUserStore, ['toggleStreamFavorite']),
    ...mapActions(usePlayerStore, [
      'joinSongChannel',
      'leaveSongChannel',
      'joinScheduleChannel',
      'leaveScheduleChannel',
      'joinListenersChannel',
      'leaveListenersChannel',
      'stop',
      'playStream'
    ]),
    ...mapActions(useStreamsStore, [
      'countrySelection',
      'setSearchText',
      'setSearchActive',
      'getStreamRadios'
    ]),
    visibilityChange() {
      if (document.hidden) {
        this.leaveChannels();
        return;
      }

      this.joinChannels();
    },
    joinChannels() {
      const randomJoinMs = Math.floor(Math.random() * (MAX_RANDOM_MS - 50 + 1)) + 50;
      setTimeout(() => {
        this.joinSongChannel(this.stream.id);
      }, 150 + randomJoinMs);

      if (this.stream.radio_stream_code_name) {
        setTimeout(() => {
          this.joinScheduleChannel(this.stream.radio_stream_code_name);
        }, 250 + randomJoinMs);
      }

      setTimeout(() => {
        this.joinListenersChannel(this.stream.id);
      }, 1250 + randomJoinMs);
    },
    leaveChannels() {
      setTimeout(() => {
        this.leaveSongChannel(this.stream.id);
        this.leaveListenersChannel(this.stream.id);
        if (this.stream.radio_stream_code_name) {
          this.leaveScheduleChannel(this.stream.radio_stream_code_name)
        }
      }, 1000 + Math.floor(Math.random() * (MAX_RANDOM_MS - 50 + 1)) + 50);
    },
    playStop() {
      // stop if playing
      if (this.playingStream && this.playingStream.code_name === this.stream.code_name
        && this.playing !== PlayerStatus.Stopped) {
        if (this.externalPlayer === false) {
          this.$gtag.event(config.GTAG_ACTION_STOP, {
            event_category: config.GTAG_CATEGORY_STREAMING,
            event_label: this.stream.code_name,
            value: config.GTAG_ACTION_STOP_VALUE
          });
        }

        this.stop();
        return;
      }

      if (this.externalPlayer === false) {
        this.$gtag.event(config.GTAG_ACTION_PLAY, {
          event_category: config.GTAG_CATEGORY_STREAMING,
          event_label: this.stream.code_name,
          value: config.GTAG_ACTION_PLAY_VALUE
        });
      }

      this.playStream(this.stream);
    },
    flagClick() {
      this.$gtag.event(config.GTAG_STREAMING_ACTION_FILTER_COUNTRY, {
        event_category: config.GTAG_CATEGORY_STREAMING,
        event_label: this.stream.country_code.toLowerCase(),
        value: config.GTAG_STREAMING_FILTER_VALUE
      });

      this.$router.push({
        name: 'streaming',
        params: { countryOrCategoryOrUuid:this.stream.country_code, page: '1' }
      });
    },
    tagClick(tag: string) {
      this.$gtag.event(config.GTAG_STREAMING_ACTION_TAG, {
        event_category: config.GTAG_CATEGORY_STREAMING,
        event_label: tag.toLowerCase(),
        value: config.GTAG_STREAMING_FILTER_VALUE
      });

      if (this.setSearchText(tag)) {
        nextTick(() => {
          // this.$refs.searchText.focus();
          this.getStreamRadios();
        });
      }

      this.setSearchActive(true);
    },
    nameClick(id: string) {
      this.$router.push({
        name: 'streaming',
        params: { countryOrCategoryOrUuid: id, page: null }
      });
    },
    toggleFavorite() {
      this.$gtag.event(config.GTAG_ACTION_FAVORITE_TOGGLE, {
        event_category: config.GTAG_CATEGORY_SCHEDULE,
        event_label: this.stream.code_name,
        value: config.GTAG_ACTION_FAVORITE_TOGGLE_VALUE
      });

      this.toggleStreamFavorite(this.stream);
    },
    copyIdToClipboard() {
      if (!this.stream) {
        return;
      }

      try {
        navigator.clipboard.writeText(this.stream.id);

        this.displayToast({
          message: 'Id copied',
          type: 'success'
        });
      } catch (_e) {
        this.displayToast({
          message: 'Error copying id',
          type: 'error'
        });
      }
    }
  }
});
</script>
