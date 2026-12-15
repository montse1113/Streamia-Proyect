import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import App from './App'
import { getGenres, getTitles } from './api/titles'
import { useAuthStore } from './store/authStore'

vi.mock('./api/titles', () => ({ getTitles: vi.fn(), getGenres: vi.fn(), getTitle: vi.fn() }))

const user = {
  id: 1,
  name: 'Andrea',
  lastName: 'Ramirez',
  email: 'andrea@streamia.test',
  role: 'customer' as const,
}

function renderApp(url: string) {
  render(
    <MemoryRouter initialEntries={[url]}>
      <App />
    </MemoryRouter>,
  )
}

describe('App routes', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    useAuthStore.setState({ token: null, user: null })
    vi.mocked(getGenres).mockResolvedValue([])
    vi.mocked(getTitles).mockResolvedValue({ data: [], meta: { page: 1, limit: 18, total: 0, totalPages: 0 } })
  })

  it('sends the home page to the catalog', async () => {
    renderApp('/')

    expect(await screen.findByRole('heading', { name: 'Catalog' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Streamia' })).toBeInTheDocument()
  })

  it('shows the 404 page for an unknown url', () => {
    renderApp('/this-does-not-exist')

    expect(screen.getByText('This page does not exist')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Back to the catalog' })).toHaveAttribute('href', '/catalog')
  })

  it('asks a guest to log in after paying', () => {
    renderApp('/subscription/success')

    expect(screen.getByText('Thanks for subscribing!')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Log in to start watching' })).toHaveAttribute('href', '/login')
  })

  it('sends a user with a session to the catalog after paying', () => {
    useAuthStore.setState({ token: 'abc123', user })
    renderApp('/subscription/success')

    expect(screen.getByRole('link', { name: 'Go to the catalog' })).toHaveAttribute('href', '/catalog')
  })
})
