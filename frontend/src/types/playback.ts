// What GET /playback/:titleId answers
export interface Playback {
  titleId: number
  episodeId: number | null
  videoUrl: string
  positionSec: number
}
