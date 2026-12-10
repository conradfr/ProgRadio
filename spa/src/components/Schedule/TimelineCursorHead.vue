<template>
  <div class="timeline-cursor-head"
    :class="{ 'timeline-cursor-head-today': isToday }"
    :style="styleObject">
  </div>
</template>

<script lang="ts">
import { defineComponent } from 'vue';
import { mapState } from 'pinia';
import { GRID_VIEW_EXTRA_LEFT } from '@/config/config';

import { useScheduleStore } from '@/stores/scheduleStore';

export default defineComponent({
  computed: {
    ...mapState(useScheduleStore, ['isToday', 'cursorIndex', 'scrollIndex', 'scrollClick']),
    styleObject() {
      const style: any = {
        // transform and not left: no layout at each frame when it moves (with the grid, every tick)
        transform: `translateX(calc(${this.cursorIndex} - ${this.scrollIndex}px + ${GRID_VIEW_EXTRA_LEFT}px))`
      };

      if (this.scrollClick) {
        style.transition = 'none';
      }

      return style;
    }
  }
});
</script>
