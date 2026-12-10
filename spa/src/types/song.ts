export interface Songs {
  [key: string]: SongContainer
}

export interface SongHistory {
  [key: string]: SongHistoryContainer
}

export interface SongHistoryContainer {
  topic: string
  history: Song[]
}

export interface SongContainer {
  topic: string
  song: Song
}

export interface Song {
  artist?: string|null
  title?: string|null
  cover_url?: string|null
  detected_at?: string|null
}

export interface PopularSong {
  song: string
  liked_at: number
}
