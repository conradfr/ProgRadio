<template>
  <div class="container now-page">
    <div class="row">
      <div class="col-12">
        <h4 class="mt-2 mb-4">{{ $t('message.popular_songs.title') }}</h4>

        <table v-if="Object.keys(songs).length > 0" class="table table-striped table-songs">
          <tbody>
            <tr v-for="(song, index) in songs" :key="index">
              <td class="ps-3">{{ song.song }}</td>
<!--              <td style="width: 13%;" class="text-center">-->
<!--                {{ formatDate(song.liked_at) }}-->
<!--              </td>-->
              <td style="min-width: 30%;" class="text-end">
                <SongLinks :title="song.song" additional-class="d-flex justify-content-center streaming-services" />
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </div>
</template>

<script lang="ts">
import { defineComponent } from 'vue';

// import formatDateTimeMixin from '@/mixins/formatDateTimeMixin';

import SongsApi from '@/api/SongsApi';

import SongLinks from './Utils/SongLinks.vue';

export default defineComponent({
  components: {
    SongLinks
  },
  data(): {
    songs: any,
  } {
    return {
      songs: []
    };
  },
  // mixins: [formatDateTimeMixin],
  async mounted() {
    document.title = this.$t('message.popular_songs.title');
    const songsData = await SongsApi.getPopularSongs();
    if (songsData.songs) {
      this.songs = songsData.songs;
    }
  },
  computed: {

  },
  methods: {

  }
});
</script>
