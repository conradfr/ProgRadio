import type {
  GePopularSongsResponse
} from '@/types/song_api';

/* eslint-disable no-undef */

const getPopularSongs = async (): Promise<GePopularSongsResponse|null> => {
  const baseUrl = `https://${apiUrl}/song/popular`;

  const response = await fetch(baseUrl);
  return await response.json();
};

export default {
  getPopularSongs
};
