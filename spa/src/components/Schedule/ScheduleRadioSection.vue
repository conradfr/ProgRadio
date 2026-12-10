<template>
  <div v-once :id="`s-${section.hash}`" :style="styleObject" class="program-section"
    @mouseover.stop="hoverOn()" @mouseleave="hoverOff()">
  </div>
</template>

<script lang="ts">
import { defineComponent, markRaw } from 'vue';
import type { PropType } from 'vue';
import type { Section } from '@/types/section';

import { MINUTE_PIXEL } from '@/config/config';
import ScheduleUtils from '@/utils/ScheduleUtils';

export default defineComponent({
  props: {
    programStart: {
      type: String,
      required: true
    },
    section: {
      type: Object as PropType<Section>,
      required: true
    }
  },
  data() {
    const minutesFromProgramStart = (ScheduleUtils.isoToMs(this.section.start_at)
      - ScheduleUtils.isoToMs(this.programStart)) / 60000;
    const left = minutesFromProgramStart * MINUTE_PIXEL;

    return {
      popover: null,
      styleObject: {
        left: `${left}px`
      }
    };
  },
  methods: {
    hoverOn() {
      // @todo improve / refactor

      function popoverTitle(title: string, startAt: string) {
        const start = ScheduleUtils.formatTime(ScheduleUtils.isoToMs(startAt));

        return `${title} - ${start}`;
      }

      function popoverContent(presenter?: string|null, description?: string|null) {
        let content = '';
        if (presenter !== undefined && presenter !== null) {
          content += `<p class="section-presenter">${presenter}</p>`;
        }

        if (description !== undefined && description !== null) {
          content += `<p class="section-description">${description}</p>`;
        }

        return content;
      }

      // markRaw: not wrapped in reactive proxies (with its elements, tooltip ...), only its methods are called
      // @ts-expect-error bootstrap is defined on global scope
      // eslint-disable-next-line no-undef
      this.popover = markRaw(new bootstrap.Popover(document.getElementById(`s-${this.section.hash}`), {
        content: popoverContent(this.section.presenter, this.section.description),
        title: popoverTitle(this.section.title, this.section.start_at),
        container: 'body',
        trigger: 'focus',
        html: true
      }));

      // @ts-ignore
      this.popover!.show();
    },
    hoverOff() {
      if (this.popover !== undefined && this.popover !== null) {
        // @ts-ignore
        this.popover.dispose();
        this.popover = null;
      }
    }
  }
});
</script>
