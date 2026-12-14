import { Link } from 'react-router-dom'
import type { Season } from '../types/title'

interface SeasonListProps {
  titleId: number
  seasons: Season[]
}

// Shows each season with its episodes and a button to play each one
export function SeasonList({ titleId, seasons }: SeasonListProps) {
  if (seasons.length === 0) {
    return <p className="mt-6 text-slate-600">This series has no episodes yet.</p>
  }

  return (
    <section className="mt-8">
      <h2 className="mb-3 text-2xl font-bold">Episodes</h2>
      {seasons.map((season) => (
        // One white box per season
        <div key={season.id} className="mb-4 rounded-xl bg-white p-4 shadow">
          <h3 className="mb-2 font-semibold">Season {season.number}</h3>
          <ol className="text-sm">
            {season.episodes.map((episode) => (
              // Name on the left, button on the right
              <li
                key={episode.id}
                className="flex items-center justify-between gap-4 border-b border-slate-100 py-2 last:border-0"
              >
                <span>
                  {episode.number}. {episode.name}
                  {episode.durationMin && ` (${episode.durationMin} min)`}
                </span>
                {/* aria-label: a screen reader says which episode, not only "Play" */}
                <Link
                  to={`/watch/${titleId}?episodeId=${episode.id}`}
                  aria-label={`Play episode ${episode.number}: ${episode.name}`}
                  className="shrink-0 rounded-lg bg-indigo-600 px-3 py-1 font-medium text-white hover:bg-indigo-500"
                >
                  ▶ Play
                </Link>
              </li>
            ))}
          </ol>
        </div>
      ))}
    </section>
  )
}