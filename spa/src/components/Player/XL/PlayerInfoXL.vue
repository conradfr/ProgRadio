<template>
  <div class="player-infos-xl d-flex flex-column cursor-pointer" :title="showTitle" @click="gotoRadio">
    <div class="player-infos-name">{{ streamName }}</div>
    <div v-if="show && show.title" class="player-infos-show-moto">{{ show.title }}</div>
  </div>
</template>

<script lang="ts">
import { defineComponent } from 'vue';
import type { PropType } from 'vue';
import { mapState, mapActions } from 'pinia';
import { DateTime } from 'luxon';

import { usePlayerStore } from '@/stores/playerStore';

import type { Stream } from '@/types/stream';

import { TIMEZONE } from '@/config/config';

export default defineComponent({
  props: {
    stream: {
      type: Object as PropType<Stream>,
      required: true
    },
  },
  mounted() {
    if (this.scheduleChannelCodeName) {
      this.joinScheduleChannel(this.scheduleChannelCodeName);
    }
  },
  beforeUnmount() {
    if (this.scheduleChannelCodeName) {
      this.leaveScheduleChannel(this.scheduleChannelCodeName);
    }
  },
  watch: {
    // only fires when the sub radio changes, not when the same stream object is replaced
    scheduleChannelCodeName(newCodeName: string|null, oldCodeName: string|null) {
      if (oldCodeName) {
        this.leaveScheduleChannel(oldCodeName);
      }

      if (newCodeName) {
        this.joinScheduleChannel(newCodeName);
      }
    }
  },
  computed: {
    ...mapState(usePlayerStore, ['show']),
    // stream has a sub_radio (so probably a schedule)
    scheduleChannelCodeName(): string|null {
      return this.stream?.radio_stream_code_name || null;
    },
    streamName(): string {
      if (!this.stream) {
        return '';
      }

      return this.stream.name;
    },
    showTitle(): string {
      if (!this.show) {
        return '';
      }

      const start = DateTime.fromISO(this.show.start_at).setZone(TIMEZONE).toLocaleString(DateTime.TIME_SIMPLE);
      const end = DateTime.fromISO(this.show.end_at).setZone(TIMEZONE).toLocaleString(DateTime.TIME_SIMPLE);

      return `${this.show.title} - ${start}-${end}`;
    },
  },
  methods: {
    ...mapActions(usePlayerStore, ['joinScheduleChannel', 'leaveScheduleChannel']),
    gotoRadio() {
      if (!this.stream) {
        return;
      }

      // @ts-expect-error defined on global scope
      // eslint-disable-next-line no-undef
      if (this.stream.radio_stream_code_name && isProgRadio) {
        this.$router.push({
          name: 'radio',
          params: { radio: this.stream.radio_code_name }
        });
      } else {
        this.$router.push({
          name: 'streaming',
          params: { countryOrCategoryOrUuid: this.stream.code_name, page: null }
        });
      }
    }
  }
});
</script>
