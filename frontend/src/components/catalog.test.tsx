import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import type { Title } from '../types/title'
import { CatalogFilters } from './CatalogFilters'
import { Pagination } from './Pagination'
import { TitleCard } from './TitleCard'
import { TitleGrid } from './TitleGrid'

const movie: Title = {
  id: 1,
  type: 'movie',
  title: 'Inception',
  synopsis: null,
  releaseYear: 2010,
  ageRating: 'B',
  durationMin: 148,
  posterUrl: 'https://img.test/inception.jpg',
  genres: [],
}
// a series without poster and without year
const series: Title = { ...movie, id: 2, type: 'series', title: 'Dark', releaseYear: null, posterUrl: null }

describe('TitleCard', () => {
  it('shows the poster, the name and links to the detail', () => {
    render(<TitleCard title={movie} />, { wrapper: MemoryRouter })

    expect(screen.getByRole('img', { name: 'Inception poster' })).toHaveAttribute('src', movie.posterUrl)
    expect(screen.getByRole('heading', { name: 'Inception' })).toBeInTheDocument()
    expect(screen.getByText('Movie, 2010')).toBeInTheDocument()
    expect(screen.getByRole('link')).toHaveAttribute('href', '/titles/1')
  })

  it('shows the first letter when there is no poster', () => {
    render(<TitleCard title={series} />, { wrapper: MemoryRouter })

    expect(screen.queryByRole('img')).not.toBeInTheDocument()
    expect(screen.getByText('D')).toBeInTheDocument()
    expect(screen.getByText('Series')).toBeInTheDocument()
  })
})

describe('TitleGrid', () => {
  it('shows one card per title', () => {
    render(<TitleGrid titles={[movie, series]} />, { wrapper: MemoryRouter })

    expect(screen.getAllByRole('listitem')).toHaveLength(2)
    expect(screen.getByText('Inception')).toBeInTheDocument()
    expect(screen.getByText('Dark')).toBeInTheDocument()
  })
})

describe('Pagination', () => {
  it('shows nothing when there is only one page', () => {
    const { container } = render(<Pagination page={1} totalPages={1} onPageChange={vi.fn()} />)

    expect(container).toBeEmptyDOMElement()
  })

  it('goes to the next page and disables previous on the first page', async () => {
    const onPageChange = vi.fn()
    render(<Pagination page={1} totalPages={3} onPageChange={onPageChange} />)

    expect(screen.getByText('Page 1 of 3')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Previous' })).toBeDisabled()

    await userEvent.click(screen.getByRole('button', { name: 'Next' }))

    expect(onPageChange).toHaveBeenCalledWith(2)
  })

  it('goes to the previous page and disables next on the last page', async () => {
    const onPageChange = vi.fn()
    render(<Pagination page={3} totalPages={3} onPageChange={onPageChange} />)

    expect(screen.getByRole('button', { name: 'Next' })).toBeDisabled()

    await userEvent.click(screen.getByRole('button', { name: 'Previous' }))

    expect(onPageChange).toHaveBeenCalledWith(2)
  })
})

describe('CatalogFilters', () => {
  const genres = [
    { id: 3, name: 'Drama' },
    { id: 4, name: 'Comedy' },
  ]

  it('sends the type the user picks', async () => {
    const onTypeChange = vi.fn()
    render(
      <CatalogFilters type={undefined} genreId={undefined} genres={genres} onTypeChange={onTypeChange} onGenreChange={vi.fn()} />,
    )

    await userEvent.selectOptions(screen.getByLabelText('Type'), 'movie')

    expect(onTypeChange).toHaveBeenCalledWith('movie')
  })

  it('sends undefined when the user picks all types', async () => {
    const onTypeChange = vi.fn()
    render(
      <CatalogFilters type="series" genreId={undefined} genres={genres} onTypeChange={onTypeChange} onGenreChange={vi.fn()} />,
    )

    await userEvent.selectOptions(screen.getByLabelText('Type'), '')

    expect(onTypeChange).toHaveBeenCalledWith(undefined)
  })

  it('shows the genres and sends the genre id as a number', async () => {
    const onGenreChange = vi.fn()
    render(
      <CatalogFilters type={undefined} genreId={undefined} genres={genres} onTypeChange={vi.fn()} onGenreChange={onGenreChange} />,
    )

    expect(screen.getByRole('option', { name: 'Drama' })).toBeInTheDocument()

    await userEvent.selectOptions(screen.getByLabelText('Genre'), '3')

    expect(onGenreChange).toHaveBeenCalledWith(3)
  })

  it('sends undefined when the user picks all genres', async () => {
    const onGenreChange = vi.fn()
    render(
      <CatalogFilters type={undefined} genreId={3} genres={genres} onTypeChange={vi.fn()} onGenreChange={onGenreChange} />,
    )

    await userEvent.selectOptions(screen.getByLabelText('Genre'), '')

    expect(onGenreChange).toHaveBeenCalledWith(undefined)
  })
})