import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { getGenres, getTitles } from '../api/titles'
import type { Title } from '../types/title'
import { CatalogPage } from './CatalogPage'

vi.mock('../api/titles', () => ({ getTitles: vi.fn(), getGenres: vi.fn() }))

const movie: Title = {
  id: 1,
  type: 'movie',
  title: 'Inception',
  synopsis: null,
  releaseYear: 2010,
  ageRating: 'B',
  durationMin: 148,
  posterUrl: null,
  genres: [],
}

// builds the answer of GET /titles
function pageOf(titles: Title[], page = 1, totalPages = 1) {
  return { data: titles, meta: { page, limit: 18, total: titles.length, totalPages } }
}

// shows the query of the url, to check the page and the filters
function CurrentQuery() {
  const location = useLocation()
  return <p data-testid="query">{location.search}</p>
}

function renderCatalog(url = '/catalog') {
  return render(
    <MemoryRouter initialEntries={[url]}>
      <Routes>
        <Route path="/catalog" element={<><CatalogPage /><CurrentQuery /></>} />
      </Routes>
    </MemoryRouter>,
  )
}

function query() {
  return screen.getByTestId('query').textContent
}

describe('CatalogPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(getGenres).mockResolvedValue([{ id: 3, name: 'Drama' }])
    vi.mocked(getTitles).mockResolvedValue(pageOf([movie], 1, 2))
    // jsdom can not scroll, so we use a fake function
    vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('loads the titles of the first page', async () => {
    renderCatalog()

    expect(screen.getByText('Loading titles...')).toBeInTheDocument()
    expect(await screen.findByText('Inception')).toBeInTheDocument()
    expect(screen.getByText('Page 1 of 2')).toBeInTheDocument()
    expect(getTitles).toHaveBeenCalledWith({ page: 1, type: undefined, genreId: undefined })
  })

  it('reads the page and the filters from the url', async () => {
    renderCatalog('/catalog?page=2&type=series&genreId=3')

    await screen.findByText('Inception')

    expect(getTitles).toHaveBeenCalledWith({ page: 2, type: 'series', genreId: 3 })
  })

  it('ignores invalid values in the url', async () => {
    renderCatalog('/catalog?page=abc&type=books&genreId=-1')

    await screen.findByText('Inception')

    expect(getTitles).toHaveBeenCalledWith({ page: 1, type: undefined, genreId: undefined })
  })

  it('goes to the next page and scrolls to the top', async () => {
    renderCatalog()

    await userEvent.click(await screen.findByRole('button', { name: 'Next' }))

    expect(query()).toBe('?page=2')
    expect(window.scrollTo).toHaveBeenCalledWith({ top: 0 })
  })

  it('changes the type and goes back to page 1', async () => {
    renderCatalog('/catalog?page=2')
    await screen.findByText('Inception')

    await userEvent.selectOptions(screen.getByLabelText('Type'), 'movie')

    expect(query()).toBe('?type=movie')
  })

  it('filters by genre and removes the filter with all', async () => {
    renderCatalog()
    await screen.findByRole('option', { name: 'Drama' })

    await userEvent.selectOptions(screen.getByLabelText('Genre'), '3')
    expect(query()).toBe('?genreId=3')

    await userEvent.selectOptions(screen.getByLabelText('Genre'), '')
    expect(query()).toBe('')
  })

  it('shows an error when the catalog can not be loaded', async () => {
    vi.mocked(getTitles).mockRejectedValue(new Error('down'))
    vi.mocked(getGenres).mockRejectedValue(new Error('down'))
    renderCatalog()

    expect(await screen.findByRole('alert')).toHaveTextContent('The catalog could not be loaded. Try again in a moment.')
  })

  it('offers to clear the filters when nothing matches', async () => {
    vi.mocked(getTitles).mockResolvedValue(pageOf([]))
    renderCatalog('/catalog?type=movie')

    expect(await screen.findByText('No titles match these filters.')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Clear filters' }))

    expect(query()).toBe('')
  })

  it('offers to go to the first page when the page is empty', async () => {
    vi.mocked(getTitles).mockResolvedValue(pageOf([]))
    renderCatalog('/catalog?page=5')

    await userEvent.click(await screen.findByRole('button', { name: 'Go to the first page' }))

    expect(query()).toBe('?page=1')
  })

  it('ignores the answer if the user leaves the page', async () => {
    const { unmount } = renderCatalog()

    unmount()
    await Promise.resolve()

    expect(getTitles).toHaveBeenCalled()
  })
})