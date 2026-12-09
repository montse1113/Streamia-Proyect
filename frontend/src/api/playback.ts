import type { Playback } from '../types/playback'
import { apiFetch } from './http'

// 200: the video and where the user stopped. 403: no active subscription
export async function getPlayback(titleId: string, episodeId?: string) {
  const query = episodeId ? `?episodeId=${episodeId}` : ''
  const response = await apiFetch<{ data: Playback }>(`/playback/${titleId}${query}`)
  return response.data
}

// Saves the second where the video stopped. The interceptor adds the token
export async function saveProgress(titleId: string, positionSec: number, episodeId?: string) {
  await apiFetch(`/playback/${titleId}/progress`, 'PUT', {
    // the backend only accepts whole seconds
    positionSec: Math.floor(positionSec),
    episodeId: episodeId ? Number(episodeId) : null,
  })
}