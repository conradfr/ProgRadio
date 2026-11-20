import { PopularSong } from '@/types/song';

export type GePopularSongsResponse = {
  songs: Array<PopularSong>|[]
  timestamp?: number
};
