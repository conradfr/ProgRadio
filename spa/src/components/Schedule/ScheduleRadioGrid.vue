<template>
  <div id="schedule-radio-grid" v-initial-position class="schedule-radio-grid">
    <timeline-cursor v-if="radios.length > 0"></timeline-cursor>
    <!-- drag & swipe: horizontalDrag (mounted) -->
    <div ref="rows" class="schedule-radio-grid-rows">
      <schedule-radio-grid-row
        v-for="entry in radios"
        :key="entry.code_name"
        :radio="entry"
        :displayNoSchedule="displayNoSchedule"
        :schedule="getSchedule(entry.code_name)"
        :hasSchedule="hasSchedule(entry.code_name)">
      </schedule-radio-grid-row>
    </div>
    <schedule-radio-grid-no-radio
        v-if="radios.length === 0 && isLoading === false"
        :collection="currentCollection">
    </schedule-radio-grid-no-radio>
  </div>
</template>

<script lang="ts">
import { defineComponent } from 'vue';
import { mapState, mapActions } from 'pinia';

import { NAV_MOVE_BY } from '@/config/config';
import horizontalDrag from '@/utils/horizontalDrag';

import { useGlobalStore } from '@/stores/globalStore';
import { useUserStore } from '@/stores/userStore';
import { useScheduleStore } from '@/stores/scheduleStore';

import type { ScheduleOfSubRadio } from '@/types/schedule';

import TimelineCursor from './TimelineCursor.vue';
import ScheduleRadioGridRow from './ScheduleRadioGridRow.vue';
import ScheduleRadioGridNoRadio from './ScheduleRadioGridNoRadio.vue';

export default defineComponent({
  components: {
    TimelineCursor,
    ScheduleRadioGridRow,
    ScheduleRadioGridNoRadio
  },
  directives: {
    // The first position, set before the grid is in the page so that it doesn't slide in from 0 (css transition).
    // Not a :style binding: Vue applies it again at each render of the grid, it would undo applyPosition()
    initialPosition: {
      beforeMount(el: HTMLElement) {
        // eslint-disable-next-line no-param-reassign
        el.style.transform = useScheduleStore().gridIndexTransform.transform;
      }
    }
  },
  data(): {
    removeDrag: (() => void)|null
  } {
    return {
      removeDrag: null
    };
  },
  mounted() {
    this.removeDrag = horizontalDrag(this.$refs.rows as HTMLElement, {
      start: this.onPanStart,
      move: this.onPan,
      end: this.onPanEnd,
      swipe: this.onSwipe
    });
  },
  beforeUnmount() {
    if (this.removeDrag) {
      this.removeDrag();
      this.removeDrag = null;
    }
  },
  watch: {
    // The grid follows the scroll here and not with a :style binding: the binding made the whole grid
    // (the list of rows) render again at each move of a pan
    scrollIndex: 'applyPosition',
    scrollClick: 'applyPosition',
    swipeClick: 'applyPosition'
  },
  computed: {
    ...mapState(useGlobalStore, ['isLoading']),
    ...mapState(useUserStore, { userSubRadios: 'subRadios' }),
    ...mapState(useScheduleStore, {
      allRadios: 'radios',
      radios: 'rankedRadios',
      displayNoSchedule: 'hasSchedule'
    }),
    ...mapState(useScheduleStore, [
      'schedule',
      'scrollIndex',
      'gridIndexTransform',
      'scrollClick',
      'swipeClick',
      'currentCollection',
      'getSubRadio'
    ]),
  },
  /* @note scroll inspired by https://codepen.io/pouretrebelle/pen/cxLDh */
  methods: {
    ...mapActions(useScheduleStore, ['scroll', 'setScrollClick', 'setSwipeClick']),
    applyPosition() {
      const el = this.$el as HTMLElement | null;

      if (!el) {
        return;
      }

      el.style.transform = this.gridIndexTransform.transform;
      // disable grid transition while manually scrolling, avoid lag effect
      el.style.transition = this.scrollClick ? 'none' : '';
      // while panning, and during the slide of a swipe: no hover effects on the programs moving under the pointer
      el.classList.toggle('schedule-radio-grid-dragging', this.scrollClick || this.swipeClick);
    },
    getSchedule(radioCodeName: string): ScheduleOfSubRadio | Record<string, never> {
      if (!this.schedule[radioCodeName]) {
        return {};
      }

      try {
        const subRadioCodeName = this.getSubRadio(radioCodeName).radio_stream_code_name;

        if (!this.schedule[radioCodeName][subRadioCodeName]) {
          return {};
        }

        // @ts-ignore
        return this.schedule[radioCodeName][subRadioCodeName];
      } catch (_e) {
        return {};
      }
    },
    hasSchedule(radioCodeName: string): boolean {
      return Object.keys(this.getSchedule(radioCodeName)).length > 0;
    },
    // velocityX: px/ms, negative to the left
    onSwipe(velocityX: number) {
      this.setSwipeClick(true);
      // eslint-disable-next-line @typescript-eslint/no-implied-eval
      setTimeout(this.swipeEnd, 1000);

      // 1.1: same distance as when the hammerjs wrapper emitted each swipe twice (2 x NAV_MOVE_BY / 2.2)
      const amount = (NAV_MOVE_BY / 1.1) * velocityX * -1;
      this.scroll(amount);
    },
    swipeEnd() {
      this.setSwipeClick(false);
    },
    // a pan is ignored during the slide of a swipe
    onPanStart() {
      if (this.swipeClick) {
        return;
      }

      this.setScrollClick(true);
    },
    onPanEnd() {
      if (this.swipeClick) {
        return;
      }

      this.setScrollClick(false);
    },
    // dx: px moved by the pointer since the previous call. horizontalDrag ignores the vertical gestures
    onPan(dx: number) {
      if (this.swipeClick) {
        return;
      }

      this.scroll(-dx);
    }
  }
});
</script>
