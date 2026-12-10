import { defineStore } from 'pinia';
import { nextTick, shallowReactive, markRaw } from 'vue';
import { DateTime, Interval } from 'luxon';

import type { Category } from '@/types/category';
import type { Collection } from '@/types/collection';
import type { Radio } from '@/types/radio';
import type { Stream } from '@/types/stream';
import type { Schedule } from '@/types/schedule';
import type { ScheduleDisplay } from '@/types/schedule_display';
import type { Program } from '@/types/program';

import { useGlobalStore } from '@/stores/globalStore';
import { useUserStore } from '@/stores/userStore';

import * as config from '@/config/config';
import cache from '@/utils/cache';
import cookies from '@/utils/cookies';
import { values, sortBy } from '@/utils/collectionUtils';

// import router from '../router/router';
import ScheduleApi from '@/api/ScheduleApi';
import ScheduleUtils from '@/utils/ScheduleUtils';
import AndroidApi from '@/api/AndroidApi';

interface CategoryFilterFocus {
  icon: boolean
  list: boolean
}

interface State {
  radios: Record<string, Radio>
  categories: Category[]
  collections: Record<string, Collection>
  schedule: Schedule
  scheduleDisplay: Record<string, ScheduleDisplay>
  programTextLeft: Record<string, number>
  cursorTime: DateTime
  scrollIndex: number
  scrollClick: boolean
  swipeClick: boolean
  currentCollection: any
  preRollExcluded: boolean,
  categoriesExcluded: string[]
  categoryFilterFocus: CategoryFilterFocus,
  displayProgramModal: boolean,
  programModal: any|null,
  programForModal: Program|null
  displayRegionModal: boolean,
  regionModal: any|null,
  radioForRegionModal: Radio|null
}

const cursorTime: DateTime = DateTime.local().setZone(config.TIMEZONE);

const initialScrollIndex: number = ScheduleUtils.initialScrollIndexFunction(cursorTime);

export const useScheduleStore = defineStore('schedule', {
  state: (): State => ({
    radios: {},
    categories: [],
    collections: {},
    schedule: {},
    scheduleDisplay: {},
    programTextLeft: {},
    cursorTime,
    scrollIndex: initialScrollIndex,
    scrollClick: false,
    swipeClick: false,
    currentCollection: cookies.get(config.COOKIE_COLLECTION, config.DEFAULT_COLLECTION),
    preRollExcluded: cookies.get(config.COOKIE_PREROLL_EXCLUDED, 'false') === 'true',
    categoriesExcluded: cookies.has(config.COOKIE_EXCLUDE)
      ? cookies.get(config.COOKIE_EXCLUDE).split('|') : [],
    categoryFilterFocus: {
      icon: false,
      list: false
    },
    displayProgramModal: false,
    programModal: null,
    programForModal: null,
    displayRegionModal: false,
    regionModal: null,
    radioForRegionModal: null
  }),
  getters: {
    hasSchedule: state => state.schedule !== undefined && Object.keys(state.schedule).length > 0,
    // compared to the programs timestamps by each program of the grid (is it on air)
    cursorTimeMs: (state): number => state.cursorTime.toMillis(),
    cursorIndex: (state): string => {
      const startDay = state.cursorTime.startOf('day');
      const newIndex = state.cursorTime.diff(startDay).as('minutes') * config.MINUTE_PIXEL + 1;

      return `${newIndex}px`;
    },
    isToday: (state) => {
      const now = DateTime.local().setZone(config.TIMEZONE);
      return state.cursorTime.hasSame(now, 'day');
    },
    isTomorrow: (state) => {
      const tomorrow = DateTime.local().plus({ days: 1 }).setZone(config.TIMEZONE);
      return Math.floor(tomorrow.diff(state.cursorTime).as('days')) === 0;
    },
    // the grid, and the timeline hours
    gridIndexTransform: state => ({ transform: `translateX(-${state.scrollIndex}px)` }),
    rankedCollections: state => sortBy(state.collections, 'priority'),
    rankedRadios: (state) => {
      if (state.collections === undefined || state.collections === null
        || Object.keys(state.collections).length === 0
        || (state.currentCollection !== config.COLLECTION_ALL
          && state.collections[state.currentCollection] === undefined)) {
        return [];
      }

      return ScheduleUtils.rankCollection(
        state.currentCollection,
        state.collections,
        state.radios,
        state.categoriesExcluded,
        state.preRollExcluded
      );
    },
    isFavorite: state => (radioCodeName: string) => state.collections[config.COLLECTION_FAVORITES] !== undefined
      && state.collections[config.COLLECTION_FAVORITES].radios.indexOf(radioCodeName) !== -1,
    displayCategoryFilter: state => state.categoryFilterFocus.icon
      || state.categoryFilterFocus.list || false,
    currentShowOnRadio(state: any) {
      return (radioCodeName: string) => {
        const subRadio = this.getSubRadio(radioCodeName);
        let currentShow = null;

        if (state.schedule[radioCodeName] && state.schedule[radioCodeName][subRadio.radio_stream_code_name]) {
          currentShow = values(state.schedule[radioCodeName][subRadio.radio_stream_code_name]).find(show => Interval
            .fromDateTimes(DateTime.fromISO(show.start_at).setZone(config.TIMEZONE),
              DateTime.fromISO(show.end_at).setZone(config.TIMEZONE)).contains(state.cursorTime));
        }

        return typeof currentShow === 'undefined' || currentShow === null ? null : currentShow;
      };
    },
    isWebRadio: state => (radioCodeName: string, radioStreamCodeName: string): boolean => {
      if (state.radios[radioCodeName] === undefined
        || state.radios[radioCodeName].streams[radioStreamCodeName] === undefined) {
        return false;
      }

      return !state.radios[radioCodeName].streams[radioStreamCodeName].is_sub_radio;
    },
    getSubRadio: state => (radioCodeName: string): Stream => {
      const userStore = useUserStore();
      const userSubRadioCodeName = userStore.getSubRadioCodeName(radioCodeName);

      if (userSubRadioCodeName !== null) {
        return state.radios[radioCodeName].streams[userSubRadioCodeName];
      }

      return ScheduleUtils.getMainSubRadio(radioCodeName, state.radios);
    }
  },
  actions: {
    // ---------- SCROLL ----------

    scrollToCursor() {
      this.scrollIndex = ScheduleUtils.initialScrollIndexFunction(this.cursorTime);
      this.updateDisplayData();
    },
    scroll(x: number) {
      this.scrollTo(x);
      this.updateDisplayData();
    },
    scrollBackward() {
      this.scrollTo(-1 * config.NAV_MOVE_BY);
      this.updateDisplayData();
    },
    scrollForward() {
      this.scrollTo(config.NAV_MOVE_BY);
      this.updateDisplayData();
    },
    setScrollClick(value: boolean) {
      this.scrollClick = value;
      this.updateDisplayData();
    },
    setSwipeClick(value: boolean) {
      this.swipeClick = value;
    },
    scrollTo(x: number) {
      this.scrollIndex = ScheduleUtils.enforceScrollIndex(this.scrollIndex + x);
    },
    updateDisplayData() {
      if (this.scrollClick) {
        return;
      }

      const textLeft = ScheduleUtils.getProgramTextLeft(this.scheduleDisplay, this.scrollIndex);

      // key by key, so only the programs whose offset changes re-render
      // (an unchanged value doesn't trigger, a missing key reads as 0)
      for (const key of Object.keys(this.programTextLeft)) {
        if (!(key in textLeft)) {
          delete this.programTextLeft[key];
        }
      }

      Object.assign(this.programTextLeft, textLeft);
    },

    // ---------- COLLECTIONS ----------

    collectionBackward() {
      const nextCollection = ScheduleUtils.getNextCollection(
        this.currentCollection,
        this.collections,
        this.radios,
        'backward'
      );

      this.$router.push({ name: 'schedule', params: { collection: nextCollection } });
    },
    collectionForward() {
      const nextCollection = ScheduleUtils.getNextCollection(
        this.currentCollection,
        this.collections,
        this.radios,
        'forward'
      );

      this.$router.push({ name: 'schedule', params: { collection: nextCollection } });
    },
    switchCollection(collection: string) {
      this.currentCollection = collection;

      setTimeout(() => {
        cookies.set(config.COOKIE_COLLECTION, collection);
      }, 300);
    },
    setFavoritesCollection(radios: Array<string>) {
      if (this.collections === undefined
        || this.collections[config.COLLECTION_FAVORITES] === undefined) {
        return;
      }

      this.collections[config.COLLECTION_FAVORITES].radios = radios || [];
    },
    sendRadiosList() {
      if (this.collections === null || Object.keys(this.collections).length === 0
        || this.currentCollection === null) {
        return;
      }

      const radios = ScheduleUtils.rankCollection(
        this.currentCollection,
        this.collections,
        this.radios,
        this.categoriesExcluded,
        this.preRollExcluded);

      const radioStreams = radios.map((entry: Radio) => {
        return this.getSubRadio(entry.code_name);
      });

      AndroidApi.list(radioStreams);
    },

    // ---------- CATEGORY ----------

    setCategoryFilterFocus(element: 'list'|'icon', status: boolean) {
      this.categoryFilterFocus[element] = status;
    },
    toggleExcludeCategory(category: string) {
      if (this.categoriesExcluded.indexOf(category) === -1) {
        this.categoriesExcluded.push(category);
      } else {
        this.categoriesExcluded = this.categoriesExcluded.filter((c: string) => c !== category);
      }

      setTimeout(() => {
        cookies.set(config.COOKIE_EXCLUDE, this.categoriesExcluded.join('|'));
      }, 500);
    },
    preRollExcludedToggle() {
      cookies.set(config.COOKIE_PREROLL_EXCLUDED, !this.preRollExcluded);
      this.preRollExcluded = !this.preRollExcluded;
    },

    // ---------- CALENDAR ----------

    setCalendarToday() {
      const newDate = DateTime.local().setZone(config.TIMEZONE);
      this.updateCursor(newDate);

      nextTick(() => {
        this.getSchedule();
      });
    },
    setCalendarBackward() {
      const newDate = this.cursorTime.minus({ days: 1 });
      this.updateCursor(newDate);

      nextTick(() => {
        this.getSchedule();
      });
    },
    setCalendarForward() {
      const newDate = this.cursorTime.plus({ days: 1 });
      this.updateCursor(newDate);

      nextTick(() => {
        this.getSchedule();
      });
    },
    tick() {
      const now = DateTime.local().setZone(config.TIMEZONE);

      if ((now.hour === 0 && now.minute < 2) || !now.hasSame(this.cursorTime, 'day')) {
        this.getSchedule();
      }

      // the show of the player is pushed by the schedule channel (playerStore.updateShow)

      this.updateCursor(now);
    },
    updateCursor(value: DateTime) {
      this.cursorTime = value;
    },

    // ---------- DATA & SCHEDULE ----------

    getRadiosData() {
      const globalStore = useGlobalStore();
      const userStore = useUserStore();

      let hasFullCache = true;

      // use cache before network fetching (undefined: not cached)
      const cachedRadios = cache.getCache(config.CACHE_KEY_RADIOS);
      if (cachedRadios !== undefined) {
        // shallow, as the network ones below: no proxy for each radio and its streams
        this.radios = shallowReactive(cachedRadios);
      } else {
        hasFullCache = false;
      }

      const cachedCategories = cache.getCache(config.CACHE_KEY_CATEGORIES);
      if (cachedCategories !== undefined) {
        this.categories = shallowReactive(cachedCategories);
      } else {
        hasFullCache = false;
      }

      const cachedCollections = cache.getCache(config.CACHE_KEY_COLLECTIONS);
      if (cachedCollections !== undefined) {
        this.updateCollections(cachedCollections);
      } else {
        hasFullCache = false;
      }

      setTimeout(
        async () => {
          globalStore.setLoading(true);
          const radiosData = await ScheduleApi.getRadiosData();

          if (radiosData !== null) {
            if (radiosData.radios !== undefined) {
              this.radios = shallowReactive(radiosData.radios);
            }

            if (radiosData.collections !== undefined) {
              this.updateCollections(radiosData.collections);
            }

            if (radiosData.categories !== undefined) {
              this.categories = shallowReactive(radiosData.categories);
            }

            userStore.syncRadioFavorites();
          }

          globalStore.setLoading(false);
        },
        hasFullCache ? 2500 : 50
      );
    },
    getSchedule(params: any = {}) {
      const globalStore = useGlobalStore();
      const dateStr: string = this.cursorTime.toISODate();

      // the api doesn't know the "all" (full day) and "favorites" (user radios) collections.
      // Built before the cache key: ScheduleApi caches the response with the params it receives,
      // the key used here to read the cache has to be the same
      const apiParams = { ...params };
      if (apiParams.collection === config.COLLECTION_FAVORITES || apiParams.collection === config.COLLECTION_ALL) {
        if (apiParams.collection === config.COLLECTION_FAVORITES
          && this.collections[config.COLLECTION_FAVORITES] !== undefined) {
          apiParams.radios = [...this.collections[config.COLLECTION_FAVORITES].radios];
        }

        delete apiParams.collection;
      }

      // TODO better manage collections vs full day cache
      const cacheHash = `${dateStr}_${cache.paramsKey(apiParams)}`;

      // if we have cache we display it immediately and then fetch an update silently
      const cachedSchedule = cache.getSessionCache(cacheHash);
      if (cachedSchedule !== undefined) {
        this.updateSchedule(cachedSchedule);
      } else {
        globalStore.setLoading(true);
      }

      setTimeout(
        async () => {
          const scheduleData = await ScheduleApi.getSchedule(dateStr, apiParams);
          if (scheduleData !== null) {
            this.updateSchedule(scheduleData);
          }

          globalStore.setLoading(false);
        },
        100
      );
    },
    updateSchedule(schedule: Schedule) {
      // remove null schedules
      const filteredSchedule = Object.entries(schedule).reduce((acc: Schedule, [key, value]) => {
        if (value !== null) {
          acc[key] = value;
        }
        return acc;
      }, {});

      // parsed once here, the grid only uses the programs timestamps
      ScheduleUtils.addTimestamps(filteredSchedule);

      const updatedSchedule: any = { ...{ ...this.schedule }, ...filteredSchedule };
      const scheduleDisplay = ScheduleUtils.getScheduleDisplay(updatedSchedule, this.cursorTime);

      this.schedule = markRaw(updatedSchedule);
      // thousands of entries that only change with the schedule: no proxy for each
      this.scheduleDisplay = markRaw(scheduleDisplay);
      // current scroll, not the initial one: the grid may have been scrolled before a day or collection change
      this.programTextLeft = ScheduleUtils.getProgramTextLeft(scheduleDisplay, this.scrollIndex);
    },
    updateCollections(collections: Record<string, Collection>) {
      const favoritesCollectionRadios = this.collections.favorites !== undefined
        ? this.collections.favorites.radios : [];

      // the api response is adapted in place
      /* eslint-disable no-param-reassign */
      for (const [key, data] of Object.entries(collections)) {
        if (key === config.COLLECTION_FAVORITES) {
          collections[config.COLLECTION_FAVORITES].radios = favoritesCollectionRadios;
        } else {
          collections[key] = shallowReactive(data);
        }
      }
      /* eslint-enable no-param-reassign */

      this.collections = collections;
    },
    // done globally here as Bootstrap modal is better at the html root due to fixed positioning
    activateProgramModal(program: Program) {
      this.displayProgramModal = true;
      this.programForModal = program;

      nextTick(() => {
        const modalElem = document.getElementById('scheduleRadioProgramModal');

        modalElem?.addEventListener('hidden.bs.modal', () => {
          this.displayProgramModal = false;
          this.programModal = null;
          this.programForModal = null;
        });

        // @ts-expect-error bootstrap is defined on global scope
        // eslint-disable-next-line no-undef
        this.programModal = markRaw(new bootstrap.Modal(modalElem));
        this.programModal?.show();
      });
    },
    activateRegionModal(radio: Radio) {
      this.displayRegionModal = true;
      this.radioForRegionModal = radio;

      nextTick(() => {
        const modalElem = document.getElementById('scheduleRadioRegionModal');

        modalElem?.addEventListener('hidden.bs.modal', () => {
          this.displayRegionModal = false;
          this.regionModal = null;
          this.radioForRegionModal = null;
        });

        // @ts-expect-error bootstrap is defined on global scope
        // eslint-disable-next-line no-undef
        this.regionModal = markRaw(new bootstrap.Modal(modalElem));
        this.regionModal?.show();
      });
    }
  }
});
