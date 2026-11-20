<template>
  <div class="player-like-song d-none d-sm-block cursor-pointer ps-2" v-if="userLogged && liveSongTitle"
    :title="$t(!userLogged ? 'message.player.like_song' : 'message.player.save_song', { song: liveSongTitle })"
    @click="likeSong"
    @mouseenter="hover = true"
    @mouseleave="hover = false">
    <i class="bi" :class="hover ? 'bi-hand-thumbs-up-fill' : 'bi-hand-thumbs-up'"></i>
  </div>
</template>

<script lang="ts">
import { defineComponent } from 'vue';
import type { PropType } from 'vue';
import { mapState, mapActions } from 'pinia';

import type { Stream } from '@/types/stream.ts';

import { useUserStore } from '@/stores/userStore';
import { usePlayerStore } from '@/stores/playerStore';

import {
  GTAG_ACTION_SAVE_SONG,
  GTAG_CATEGORY_PLAYER,
  GTAG_ACTION_SAVE_SONG_VALUE
} from '@/config/config';

export default defineComponent({
  props: {
    stream: {
      type: Object as PropType<Stream>,
      required: true
    }
  },
  data() {
    return {
      hover: false
    };
  },
  computed: {
    ...mapState(usePlayerStore, ['currentSong']),
    ...mapState(usePlayerStore, ['liveSong']),
    ...mapState(useUserStore, { userLogged: 'logged' }),
    liveSongData() {
      return this.liveSong(this.stream);
    },
    liveSongTitle() {
      return this.liveSongData && this.liveSongData[0] ? this.liveSongData[0] : null;
    },
  },
  methods: {
    ...mapActions(useUserStore, ['addSong']),
    likeSong() {
      setTimeout(
        () => {
          if (this.liveSongTitle === null || this.liveSongTitle.trim() === '') {
            return;
          }

          if (!this.userLogged) {
            return;
          }

          this.addSong(this.liveSongTitle, this.stream.id);

          this.$gtag.event(GTAG_ACTION_SAVE_SONG, {
            event_category: GTAG_CATEGORY_PLAYER,
            event_label: null,
            value: GTAG_ACTION_SAVE_SONG_VALUE
          });
        },
        25
      );
    }
  }
});
</script>
