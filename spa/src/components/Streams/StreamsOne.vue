<template>
  <div v-if="stream" class="container stream-page mt-1">
    <div class="row">
      <div class="col-sm-2 col-12">
        <div class="radio-page-side sticky">
          <div class="text-center mb-4">
            <img class="radio-page-logo" :alt="stream.name" :src="img">
          </div>
          <div class="text-center cursor-pointer mb-4"
            :title="$t('message.streaming.close')"
            @click="quit">
            <i class="bi bi-arrow-left"></i> {{ $t('message.streaming.close') }}
          </div>
        </div>
      </div>
      <div class="col-sm-8 col-12 pb-3 stream-next">
        <div class="stream-block mb-2 mb-sm-3 p-3 rounded border">
          <div class="d-none d-md-block float-end cursor-pointer"
             :title="$t('message.streaming.close')"
             @click="quit">
            <i class="bi bi-x-lg"></i>
          </div>
          <div class="d-none d-md-block float-end me-4">
            <a v-if="!userLogged || !userIsAdmin" target="_blank" class="link-no-to-bold"
              :href="`/${locale}/streams/suggestion/${stream.code_name}`">
              {{ $t('message.streaming.suggest') }}
            </a>
            <div v-if="userLogged && userIsAdmin" class="text-end">
              <a class="link-no-to-bold" @click="copyIdToClipboard">Copy id</a>
              &nbsp;-&nbsp;<a target="_blank" :href="`/${locale}/admin/overloading/${stream.code_name}`">Edit</a>
            </div>
          </div>
          <h4 :class="{
          'mb-1': stream.slogan,
          'mb-4': !stream.slogan
          }">
            {{ stream.name }}
          </h4>
          <div v-if="stream.slogan" class="text-truncate text-center text-sm-start mb-4">
            {{ stream.slogan }}
          </div>

          <div class="stream-page-stream mt-3">
            <div class="radio-page-streams-one d-flex
              align-items-center justify-content-center justify-content-sm-start">
              <div>
                <div
                  v-if="stream.code_name !== radioPlayingCodeName
                    || playing === PlayerStatus.Stopped"
                  class="radio-page-play"
                  @click="playStop">
                  <img :alt="$t('message.streaming.play', { radio: stream.name})" :src="playImage">
                </div>
                <div
                  v-if="stream.code_name === radioPlayingCodeName && playing !== PlayerStatus.Stopped"
                  class="radio-page-play"
                  @click="playStop">
                  <img :alt="$t('message.streaming.stop')" :src="pauseImage">
                </div>
              </div>

              <div class="ps-2">
                <div
                  v-if="stream.code_name !== radioPlayingCodeName || playing === PlayerStatus.Stopped"
                  class="radio-page-play" @click="playStop">
                  <div>{{ $t('message.streaming.play', { radio: stream.name}) }}</div>
                </div>
                <div
                  v-if="stream.code_name === radioPlayingCodeName && playing !== PlayerStatus.Stopped"
                  class="radio-page-play"
                  @click="playStop">
                  <div>{{ $t('message.streaming.stop') }}</div>
                </div>
              </div>
            </div>
          </div>

          <live-listeners v-if="stream" :stream="stream" class-name="mt-4"></live-listeners>
        </div>

        <div class="stream-block mb-2 mb-sm-3 p-3 pb-2 pb-sm-3 rounded border">
          <live-song v-if="stream" :stream="stream" class-name=""></live-song>
          <live-song-history v-if="stream" :stream="stream" class-name=""></live-song-history>
        </div>

        <div v-if="locale !== 'fr' || (!isProgRadio || !userLogged)" class="pt-3 w-100">
          <adsense mode="horizontal_fix"></adsense>
        </div>

        <div v-if="scheduleKey" class="stream-block mb-2 mb-sm-3 p-3 rounded border">
          <div class="radio-page-shows">
            <radio-show v-for="entry in programs" :key="entry.hash" :show="entry" :current-indicator="false">
            </radio-show>
            <div v-if="!scheduleLoading && programs.length === 0" class="alert alert-warning mb-0" role="alert">
              {{ $t('message.radio_page.no_schedule') }}
            </div>
          </div>
        </div>

        <div class="stream-block mb-2 mb-sm-3 p-3 pb-2 pb-sm-3 rounded border">
          <p><strong>{{ $t('message.streaming.about') }}</strong></p>

          <div v-if="country" class="mb-3">
            <strong>{{ $t('message.streaming.country') }}:</strong>&nbsp;
            {{ country }}
          </div>

          <div v-if="stream.website" class="mb-3">
            <strong>{{ $t('message.streaming.website') }}:</strong>&nbsp;
            <a target="_blank" :href="stream.website">{{ stream.website }}</a>
          </div>

          <div v-if="stream.description" class="mb-3" style="white-space: pre-line">{{ stream.description }}</div>

          <div v-if="tags || genres" class="row">
            <div class="col-12 col-sm-9">
              <div class="stream-one-tags">
                <div class="d-flex flex-wrap">
                <span v-for="genre in genres" :key="genre"
                      class="badge badge-inverse"
                      @click="tagClick(genre)">
                  <i class="bi bi-music-note"></i>&nbsp;{{ genre }}
                </span>

                  <span v-for="tag in tags" :key="tag"
                        class="badge badge-inverse"
                        @click="tagClick(tag)">
                  #{{ tag }}
                </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      <!-- <div class="col-sm-2 col-12 text-center d-none d-sm-block"
        v-if="locale !== 'fr' || !isProgRadio || !userLogged">
        <adsense></adsense>
      </div> -->
    </div>
  </div>
</template>

<script lang="ts">
import { defineComponent, nextTick } from 'vue';
import { mapState, mapActions } from 'pinia';
import { DateTime } from 'luxon';

import { useStreamsStore } from '@/stores/streamsStore';
import { usePlayerStore } from '@/stores/playerStore';
import { useUserStore } from '@/stores/userStore';
import { useGlobalStore } from '@/stores/globalStore';

import PlayerStatus from '@/types/player_status';
import type { Stream } from '@/types/stream';
import type { Program } from '@/types/program';
import type { ScheduleOfSubRadio } from '@/types/schedule';

import StreamsUtils from '@/utils/StreamsUtils';
import ScheduleApi from '@/api/ScheduleApi';
import { canonicalHeadTags, setHeadTags } from '@/utils/headTags';
import * as config from '@/config/config';

import Adsense from '../Utils/Adsense.vue';
import LiveSong from '../Live/LiveSong.vue';
import LiveSongHistory from '../Live/LiveSongHistory.vue';
import LiveListeners from '../Live/LiveListeners.vue';
import RadioShow from '../Radio/RadioShow.vue';

export default defineComponent({
  components: {
    Adsense,
    LiveSong,
    LiveSongHistory,
    LiveListeners,
    RadioShow
  },
  props: {
    codeName: {
      type: String,
      required: true
    }
  },
  data(): {
    PlayerStatus: any
    locale: any
    isProgRadio: boolean
    headCleanup: (() => void)|null
    // today's schedule of the stream sub radio (stream.radio_stream_code_name), from the api
    schedule: ScheduleOfSubRadio|null
    // responses of a previous stream (component reused) are dropped
    scheduleRequestKey: string|null
    scheduleLoading: boolean
  } {
    return {
      headCleanup: null,
      schedule: null,
      scheduleRequestKey: null,
      scheduleLoading: false,
      PlayerStatus,
      locale: this.$i18n.locale,
      // @ts-expect-error defined on global scope
      // eslint-disable-next-line no-undef
      isProgRadio
    };
  },
  beforeUnmount() {
    this.headCleanup?.();
  },
  watch: {
    // stream changes on codeName change (component reused) and once stream data is loaded
    stream: {
      handler(stream: Stream|null) {
        this.headCleanup?.();
        this.headCleanup = null;

        if (!stream) {
          return;
        }

        const tags = [
          ...canonicalHeadTags(stream.language),
          { tag: 'meta', attrs: {
              property: 'og:title',
              content: this.$t('message.streaming.stream_page_title', { radio: stream.name })
            } },
          { tag: 'meta', attrs: { property: 'og:url', content: window.location.href } },
        ] as Parameters<typeof setHeadTags>[0];

        if (this.img) {
          tags.push({ tag: 'meta', attrs: { property: 'og:image', content: this.img } });
        }

        this.headCleanup = setHeadTags(tags);
      },
      immediate: true
    },
    // the stream object can be replaced (store refresh) without its sub radio changing
    scheduleKey: {
      handler(key: string|null) {
        this.fetchSchedule(key);
      },
      immediate: true
    }
  },
  computed: {
    ...mapState(useUserStore, { userLogged: 'logged', userIsAdmin: 'isAdmin' }),
    ...mapState(useStreamsStore, ['selectedCountry', 'getOneStream', 'getCountryName', 'page']),
    ...mapState(usePlayerStore, [
      'playing',
      'radioPlayingCodeName',
      'externalPlayer'
    ]),
    stream() {
      console.log(this.getOneStream(this.codeName));
      return this.getOneStream(this.codeName);
    },
    img() {
      return StreamsUtils.getPictureUrl(this.stream);
    },
    // "<radio>|<sub radio>" when the stream is a radio sub radio, null otherwise
    scheduleKey(): string|null {
      if (!this.stream || !this.stream.radio_code_name || !this.stream.radio_stream_code_name) {
        return null;
      }

      return `${this.stream.radio_code_name}|${this.stream.radio_stream_code_name}`;
    },
    // schedule sorted by start
    programs(): Program[] {
      if (!this.schedule) {
        return [];
      }

      return Object.values(this.schedule as ScheduleOfSubRadio)
        .sort((a: Program, b: Program) => a.start_at.localeCompare(b.start_at));
    },
    country() {
      return this.getCountryName(this.stream!.country_code);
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
    playImage() {
      return `${this.$CDN_BASE_URL}img/play-button-inside-a-circle.svg`;
    },
    pauseImage() {
      return `${this.$CDN_BASE_URL}img/rounded-pause-button.svg`;
    }
  },
  methods: {
    ...mapActions(useGlobalStore, ['displayToast']),
    ...mapActions(usePlayerStore, [ 'playStream', 'stop']),
    ...mapActions(useStreamsStore, [
      'setSearchText',
      'setSearchActive',
      'getStreamRadios',
      'setSoloExtended'
    ]),
    playStop() {
      if (this.stream === null) {
        return;
      }

      // stop if playing
      if (this.radioPlayingCodeName === this.stream.code_name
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
    tagClick(tag: string) {
      this.$gtag.event(config.GTAG_STREAMING_ACTION_TAG, {
        event_category: config.GTAG_CATEGORY_STREAMING,
        event_label: tag.toLowerCase(),
        value: config.GTAG_STREAMING_FILTER_VALUE
      });

      this.setSearchText(tag);
      this.setSearchActive(true);
      // .then(() => {
      nextTick(() => {
        this.setSoloExtended(null);
        this.getStreamRadios();
      });
      // });
    },
    quit() {
      this.$router.push({
        name: 'streaming',
        params: { countryOrCategoryOrUuid: this.selectedCountry.toLowerCase(), page: this.page }
      });
    },
    // the api day is the day in config.TIMEZONE, as for the schedule page
    async fetchSchedule(key: string|null) {
      this.scheduleRequestKey = key;
      this.schedule = null;
      this.scheduleLoading = key !== null;

      if (key === null) {
        return;
      }

      const [radioCodeName, subRadioCodeName] = key.split('|');
      const dateStr = DateTime.local().setZone(config.TIMEZONE).toISODate()!;

      try {
        const schedule = await ScheduleApi.getSchedule(dateStr, { radio: radioCodeName });

        if (this.scheduleRequestKey !== key) {
          return;
        }

        this.schedule = schedule?.[radioCodeName]?.[subRadioCodeName] ?? null;
      } catch (_e) {
        if (this.scheduleRequestKey === key) {
          this.schedule = null;
        }
      } finally {
        if (this.scheduleRequestKey === key) {
          this.scheduleLoading = false;
        }
      }
    },
    copyIdToClipboard() {
      if (!this.stream) {
        return;
      }

      try {
        navigator.clipboard.writeText(this.stream.code_name);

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
