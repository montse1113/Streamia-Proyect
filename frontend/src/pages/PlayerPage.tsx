import { useEffect, useRef, useState } from 'react'
import { Link, Navigate, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { ApiError } from '../api/http'
import { getPlayback, saveProgress } from '../api/playback'
import { alertClass, loadingClass } from '../components/statusStyles'
import { useAuthStore } from '../store/authStore'
import type { Playback } from '../types/playback'

// Container: loads the video, resumes where the user stopped and saves the progress
export function PlayerPage() {
  const { id = '' } = useParams()
  const [searchParams] = useSearchParams()
  const episodeId = searchParams.get('episodeId') ?? undefined // only series have it
  const token = useAuthStore((state) => state.token)
  const navigate = useNavigate()
  const location = useLocation()
  const videoRef = useRef<HTMLVideoElement>(null)
  const [playback, setPlayback] = useState<Playback | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // 1. Loads the video url and the second where the user stopped
  useEffect(() => {
    if (!token) return
    let ignore = false

    async function loadPlayback() {
      setIsLoading(true)
      setError(null)

      try {
        const response = await getPlayback(id, episodeId)
        if (!ignore) setPlayback(response)
      } catch (err) {
        if (ignore) return
        // 403: no active subscription, so the user goes to choose a plan
        if (err instanceof ApiError && err.status === 403) {
          navigate('/plans', { replace: true })
        } else {
          setError(err instanceof ApiError ? err.message : 'The video could not be loaded.')
        }
      } finally {
        if (!ignore) setIsLoading(false)
      }
    }

    loadPlayback()

    return () => {
      ignore = true
    }
  }, [id, episodeId, token, navigate])

  // 2. Saves the progress every 15 s, when the video is paused and when leaving the page
  useEffect(() => {
    // we keep the <video> here because the ref is already null when leaving the page
    const video = videoRef.current
    if (!playback || !video) return

    const save = () => {
      if (video.currentTime > 0) {
        // if saving fails the video keeps playing
        saveProgress(id, video.currentTime, episodeId).catch(() => {})
      }
    }

    const interval = setInterval(() => {
      if (!video.paused) save()
    }, 15000)
    video.addEventListener('pause', save)

    return () => {
      clearInterval(interval)
      video.removeEventListener('pause', save)
      save()
    }
  }, [playback, id, episodeId])

  // Without a session the API answers 401, so first we log in and then come back here
  if (!token) {
    return <Navigate to="/login" state={{ from: location.pathname + location.search }} replace />
  }

  return (
    // section, not main: App.tsx already has the <main>
    <section>
      <Link to={`/titles/${id}`} className="mb-6 inline-block text-sm font-medium text-indigo-600 hover:underline">
        ← Back to the details
      </Link>

      {isLoading && <p className={loadingClass}>Loading...</p>}
      {error && (
        <p role="alert" className={alertClass}>
          {error}
        </p>
      )}
      {/* onLoadedMetadata: when the video is ready, it jumps to the saved second */}
      {!isLoading && !error && playback && (
        <video
          ref={videoRef}
          src={playback.videoUrl}
          controls
          autoPlay
          onLoadedMetadata={(event) => {
            event.currentTarget.currentTime = playback.positionSec
          }}
          className="aspect-video w-full rounded-xl bg-black shadow"
        />
      )}
    </section>
  )
}