<template>
  <div class="schedule-radio-grid-row">
    <div v-if="!hasSchedule && displayNoSchedule && isLoading === false"
         class="program-container none" :style="noProgramStyleObject">
      <div class="program">
        <div class="program-inner">{{ $t('message.schedule.no_schedule') }}</div>
      </div>
    </div>
    <template v-if="hasSchedule">
      <schedule-radio-program
        v-for="(entry, key) in schedule"
        :key="key"
        :radio="radio"
        :program="entry">
      </schedule-radio-program>
    </template>
  </div>
</template>

<script lang="ts">
import { defineComponent } from 'vue';
import type { PropType } from 'vue';
import { mapState } from 'pinia';

import type { Radio } from '@/types/radio';
import type { ScheduleOfSubRadio } from '@/types/schedule';

import { useGlobalStore } from '@/stores/globalStore';
import { useScheduleStore } from '@/stores/scheduleStore';

import ScheduleRadioProgram from './ScheduleRadioProgram.vue';

export default defineComponent({
  components: { ScheduleRadioProgram },
  props: {
    radio: {
      type: Object as PropType<Radio>,
      required: true
    },
    schedule: {
      type: Object as PropType<ScheduleOfSubRadio>,
      required: true
    },
    displayNoSchedule: Boolean,
    hasSchedule: Boolean
  },
  computed: {
    ...mapState(useGlobalStore, ['isLoading']),
    ...mapState(useScheduleStore, ['scrollIndex']),
    noProgramStyleObject() {
      return {
        left: `${this.scrollIndex}px`,
      };
    }
  }
});
</script>
