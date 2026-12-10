<template>
  <div class="player-infos-xl d-flex flex-column cursor-pointer" :title="showTitle" @click="gotoRadio">
    <div class="player-infos-name">{{ streamName }}</div>
    <div v-if="currentShow && currentShow.title" class="player-infos-show-moto">{{ currentShow.title }}</div>
  </div>
</template>

<script lang="ts">
import { defineComponent } from 'vue';
import type { PropType } from 'vue';
import { mapState } from 'pinia';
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
  computed: {
    ...mapState(usePlayerStore, ['currentShow']),
    streamName(): string {
      if (!this.stream) {
        return '';
      }

      return this.stream.name;
    },
    showTitle(): string {
      if (!this.currentShow) {
        return '';
      }

      const start = DateTime.fromISO(this.currentShow.start_at).setZone(TIMEZONE).toLocaleString(DateTime.TIME_SIMPLE);
      const end = DateTime.fromISO(this.currentShow.end_at).setZone(TIMEZONE).toLocaleString(DateTime.TIME_SIMPLE);

      return `${this.currentShow.title} - ${start}-${end}`;
    },
  },
  methods: {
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
