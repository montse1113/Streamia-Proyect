import { beforeEach, describe, expect, it, vi } from 'vitest'
import { apiFetch } from './http'
import { getPlayback, saveProgress } from './playback'

vi.mock('./http', () => ({ apiFetch: vi.fn() }))

const playback = { titleId: 1, episodeId: null, videoUrl: 'https://cdn.test/movie.mp4', positionSec: 120 }

describe('playback api', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('getPlayback of a movie calls /playback/:id', async () => {
    vi.mocked(apiFetch).mockResolvedValue({ data: playback })

    const response = await getPlayback('1')

    expect(apiFetch).toHaveBeenCalledWith('/playback/1')
    expect(response).toEqual(playback)
  })

  it('getPlayback of an episode adds the episode id', async () => {
    vi.mocked(apiFetch).mockResolvedValue({ data: playback })

    await getPlayback('2', '10')

    expect(apiFetch).toHaveBeenCalledWith('/playback/2?episodeId=10')
  })

  it('saveProgress of a movie sends whole seconds and no episode', async () => {
    vi.mocked(apiFetch).mockResolvedValue(undefined)

    await saveProgress('1', 75.9)

    expect(apiFetch).toHaveBeenCalledWith('/playback/1/progress', 'PUT', { positionSec: 75, episodeId: null })
  })

  it('saveProgress of an episode sends the episode id as a number', async () => {
    vi.mocked(apiFetch).mockResolvedValue(undefined)

    await saveProgress('2', 30, '10')

    expect(apiFetch).toHaveBeenCalledWith('/playback/2/progress', 'PUT', { positionSec: 30, episodeId: 10 })
  })
})
