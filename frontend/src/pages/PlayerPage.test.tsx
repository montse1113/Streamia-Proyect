import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError } from '../api/http'
import { getPlayback, saveProgress } from '../api/playback'
import { useAuthStore } from '../store/authStore'
import { PlayerPage } from './PlayerPage'

vi.mock('../api/playback', () => ({ getPlayback: vi.fn(), saveProgress: vi.fn() }))

const user = {
  id: 1,
  name: 'Andrea',
  lastName: 'Ramirez',
  email: 'andrea@streamia.test',
  role: 'customer' as const,
}
const playback = { titleId: 1, episodeId: null, videoUrl: 'https://cdn.test/movie.mp4', positionSec: 120 }

// fake login page that shows where it will go back
function FakeLogin() {
  const location = useLocation()
  return <p>Login page, back to {location.state.from}</p>
}

function renderPlayer(url = '/watch/1') {
  return render(
    <MemoryRouter initialEntries={[url]}>
      <Routes>
        <Route path="/watch/:id" element={<PlayerPage />} />
        <Route path="/login" element={<FakeLogin />} />
        <Route path="/plans" element={<p>Plans page</p>} />
      </Routes>
    </MemoryRouter>,
  )
}

// waits for the <video> and lets us set the values jsdom does not have
async function findVideo(currentTime = 0, paused = true) {
  await waitFor(() => expect(document.querySelector('video')).not.toBeNull())
  const video = document.querySelector('video') as HTMLVideoElement
  Object.defineProperty(video, 'currentTime', { value: currentTime, writable: true })
  Object.defineProperty(video, 'paused', { value: paused, configurable: true })
  return video
}

describe('PlayerPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    useAuthStore.setState({ token: 'abc123', user })
    vi.mocked(getPlayback).mockResolvedValue(playback)
    vi.mocked(saveProgress).mockResolvedValue(undefined)
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('sends a guest to the login and comes back to the video', () => {
    useAuthStore.setState({ token: null, user: null })
    renderPlayer('/watch/2?episodeId=10')

    expect(screen.getByText('Login page, back to /watch/2?episodeId=10')).toBeInTheDocument()
    expect(getPlayback).not.toHaveBeenCalled()
  })

  it('loads the video of a movie', async () => {
    renderPlayer('/watch/1')

    expect(screen.getByText('Loading...')).toBeInTheDocument()
    const video = await findVideo()

    expect(video).toHaveAttribute('src', 'https://cdn.test/movie.mp4')
    expect(getPlayback).toHaveBeenCalledWith('1', undefined)
    expect(screen.getByRole('link', { name: '← Back to the details' })).toHaveAttribute('href', '/titles/1')
  })

  it('loads the video of an episode', async () => {
    renderPlayer('/watch/2?episodeId=10')

    await findVideo()

    expect(getPlayback).toHaveBeenCalledWith('2', '10')
  })

  it('jumps to the second where the user stopped', async () => {
    renderPlayer()
    const video = await findVideo()

    fireEvent.loadedMetadata(video)

    expect(video.currentTime).toBe(120)
  })

  it('saves the progress when the video is paused', async () => {
    renderPlayer()
    const video = await findVideo(75.6)

    fireEvent.pause(video)

    expect(saveProgress).toHaveBeenCalledWith('1', 75.6, undefined)
  })

  it('does not save when the video has not started', async () => {
    renderPlayer()
    const video = await findVideo(0)

    fireEvent.pause(video)

    expect(saveProgress).not.toHaveBeenCalled()
  })

  it('saves every 15 seconds only while the video is playing', async () => {
    // we keep the function the page gives to setInterval to call it ourselves
    const setIntervalSpy = vi.spyOn(globalThis, 'setInterval')
    renderPlayer('/watch/2?episodeId=10')
    const video = await findVideo(30, false)

    const call = setIntervalSpy.mock.calls.find((args) => args[1] === 15000)
    const tick = call?.[0] as () => void
    tick()

    expect(saveProgress).toHaveBeenCalledWith('2', 30, '10')

    // paused: the interval does not save
    vi.mocked(saveProgress).mockClear()
    Object.defineProperty(video, 'paused', { value: true })
    tick()

    expect(saveProgress).not.toHaveBeenCalled()
  })

  it('saves the progress when the user leaves the page', async () => {
    const { unmount } = renderPlayer()
    await findVideo(45)

    unmount()

    expect(saveProgress).toHaveBeenCalledWith('1', 45, undefined)
  })

  it('keeps playing when saving fails', async () => {
    vi.mocked(saveProgress).mockRejectedValue(new Error('down'))
    renderPlayer()
    const video = await findVideo(50)

    fireEvent.pause(video)

    await waitFor(() => expect(saveProgress).toHaveBeenCalled())
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('sends the user to the plans without an active subscription', async () => {
    vi.mocked(getPlayback).mockRejectedValue(new ApiError(403, 'You need an active subscription'))
    renderPlayer()

    expect(await screen.findByText('Plans page')).toBeInTheDocument()
  })

  it('shows the error of the API', async () => {
    vi.mocked(getPlayback).mockRejectedValue(new ApiError(404, 'Title not found'))
    renderPlayer()

    expect(await screen.findByRole('alert')).toHaveTextContent('Title not found')
  })

  it('shows a default error when there is no connection', async () => {
    vi.mocked(getPlayback).mockRejectedValue(new Error('Network Error'))
    renderPlayer()

    expect(await screen.findByRole('alert')).toHaveTextContent('The video could not be loaded.')
  })

  it('ignores the answer if the user leaves the page', async () => {
    const { unmount } = renderPlayer()

    unmount()
    await Promise.resolve()

    expect(getPlayback).toHaveBeenCalled()
  })
})
