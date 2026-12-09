import { Link } from 'react-router-dom'
import type { TitleDetail } from '../types/title'
import { SeasonList } from './SeasonList'

interface TitleInfoProps {
  title: TitleDetail
}

// Only shows the title data, it does not call the API
export function TitleInfo({ title }: TitleInfoProps) {
  const typeLabel = title.type === 'series' ? 'Series' : 'Movie'

  return (
    // Poster on top on mobile, on the left on desktop
    <article className="flex flex-col gap-6 md:flex-row">
      {title.posterUrl && (
        <img
          src={title.posterUrl}
          alt={`${title.title} poster`}
          className="aspect-2/3 w-48 shrink-0 self-center rounded-lg object-cover shadow md:w-64 md:self-start"
        />
      )}

      <div className="flex-1">
        <h1 className="text-3xl font-bold">{title.title}</h1>
        <p className="mt-1 text-slate-600">
          {typeLabel}
          {title.releaseYear && ` · ${title.releaseYear}`}
          {title.ageRating && ` · ${title.ageRating}`}
          {title.durationMin && ` · ${title.durationMin} min`}
        </p>

        {title.genres.length > 0 && (
          <p className="mt-3 text-sm">Genres: {title.genres.map((genre) => genre.name).join(', ')}</p>
        )}

                <p className="mt-4 leading-relaxed">{title.synopsis ?? 'No synopsis yet.'}</p>

        {/* Movies have one video, series have one per episode */}
        {title.type === 'movie' && (
          <Link
            to={`/watch/${title.id}`}
            className="mt-6 inline-block rounded-lg bg-indigo-600 px-6 py-2 font-medium text-white hover:bg-indigo-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
          >
            ▶ Play
          </Link>
        )}

        {title.type === 'series' && <SeasonList titleId={title.id} seasons={title.seasons ?? []} />}
      </div>
    </article>
  )
}
