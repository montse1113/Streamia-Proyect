import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError } from '../api/http'
import { getTitle } from '../api/titles'
import type { TitleDetail } from '../types/title'
import { TitleDetailPage } from './TitleDetailPage'

vi.mock('../api/titles', () => ({ getTitle: vi.fn() }))

const series: TitleDetail = {
  id: 2,
  type: 'series',
  title: 'Dark',
  synopsis: 'A child goes missing in a small town.',
  releaseYear: 2017,
  ageRating: 'B15',
  durationMin: null,
  posterUrl: 'https://img.test/dark.jpg',
  genres: [
    { id: 3, name: 'Drama' },
    { id: 5, name: 'Mystery' },
  ],
  seasons: [
    {
      id: 1,
      number: 1,
      episodes: [
        { id: 10, number: 1, name: 'Secrets', durationMin: 51 },
        { id: 11, number: 2, name: 'Lies', durationMin: null },
      ],
    },
  ],
}

// a movie without poster, year, rating, synopsis or genres
const movie: TitleDetail = {
  id: 1,
  type: 'movie',
  title: 'Inception',
  synopsis: null,
  releaseYear: null,
  ageRating: null,
  durationMin: 148,
  posterUrl: null,
  genres: [],
}

function renderDetail(id = '2') {
  return render(
    <MemoryRouter initialEntries={[`/titles/${id}`]}>
      <Routes>
        <Route path="/titles/:id" element={<TitleDetailPage />} />
      </Routes>
    </MemoryRouter>,
  )
}

describe('TitleDetailPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('shows a series with its seasons and episodes', async () => {
    vi.mocked(getTitle).mockResolvedValue(series)
    renderDetail('2')

    expect(screen.getByText('Loading...')).toBeInTheDocument()
    expect(await screen.findByRole('heading', { name: 'Dark' })).toBeInTheDocument()
    expect(getTitle).toHaveBeenCalledWith('2')
    expect(screen.getByRole('img', { name: 'Dark poster' })).toBeInTheDocument()
    expect(screen.getByText('Series · 2017 · B15')).toBeInTheDocument()
    expect(screen.getByText('Genres: Drama, Mystery')).toBeInTheDocument()
    expect(screen.getByText('A child goes missing in a small town.')).toBeInTheDocument()
    expect(screen.getByText('Season 1')).toBeInTheDocument()
    expect(screen.getByText('1. Secrets (51 min)')).toBeInTheDocument()
    expect(screen.getByText('2. Lies')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: '← Back to the catalog' })).toHaveAttribute('href', '/catalog')
  })

  it('shows a movie with only the data it has', async () => {
    vi.mocked(getTitle).mockResolvedValue(movie)
    renderDetail('1')

    expect(await screen.findByText('Movie · 148 min')).toBeInTheDocument()
    expect(screen.getByText('No synopsis yet.')).toBeInTheDocument()
    expect(screen.queryByRole('img')).not.toBeInTheDocument()
    expect(screen.queryByText(/Genres:/)).not.toBeInTheDocument()
    expect(screen.queryByText('Episodes')).not.toBeInTheDocument()
  })

  it('tells when a series has no episodes yet', async () => {
    vi.mocked(getTitle).mockResolvedValue({ ...series, seasons: undefined })
    renderDetail('2')

    expect(await screen.findByText('This series has no episodes yet.')).toBeInTheDocument()
  })

  it('shows the 404 page when the title does not exist', async () => {
    vi.mocked(getTitle).mockRejectedValue(new ApiError(404, 'Title not found'))
    renderDetail('999')

    expect(await screen.findByText('This page does not exist')).toBeInTheDocument()
  })

  it('shows the 404 page when the id is not valid', async () => {
    vi.mocked(getTitle).mockRejectedValue(new ApiError(400, 'Invalid id'))
    renderDetail('abc')

    expect(await screen.findByText('This page does not exist')).toBeInTheDocument()
  })

  it('shows an error when the server fails', async () => {
    vi.mocked(getTitle).mockRejectedValue(new ApiError(500, 'Server error'))
    renderDetail('2')

    expect(await screen.findByRole('alert')).toHaveTextContent('The title could not be loaded. Try again in a moment.')
  })

  it('shows an error when there is no connection', async () => {
    vi.mocked(getTitle).mockRejectedValue(new Error('Network Error'))
    renderDetail('2')

    expect(await screen.findByRole('alert')).toHaveTextContent('The title could not be loaded. Try again in a moment.')
  })

  it('ignores the answer if the user leaves the page', async () => {
    vi.mocked(getTitle).mockResolvedValue(series)
    const { unmount } = renderDetail('2')

    unmount()
    await Promise.resolve()

    expect(getTitle).toHaveBeenCalled()
  })
})
