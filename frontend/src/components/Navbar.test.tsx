import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it } from 'vitest'
import { useAuthStore } from '../store/authStore'
import { Navbar } from './Navbar'

const user = {
  id: 1,
  name: 'Andrea',
  lastName: 'Ramirez',
  email: 'andrea@streamia.test',
  role: 'customer' as const,
}

// navbar plus fake pages to see where it navigates
function renderNavbar() {
  render(
    <MemoryRouter initialEntries={['/catalog']}>
      <Navbar />
      <Routes>
        <Route path="/catalog" element={<p>Catalog page</p>} />
        <Route path="/login" element={<p>Login page</p>} />
      </Routes>
    </MemoryRouter>,
  )
}

describe('Navbar', () => {
  beforeEach(() => {
    useAuthStore.setState({ token: null, user: null })
  })

  it('shows log in and sign up to a guest', () => {
    renderNavbar()

    expect(screen.getByRole('link', { name: 'Log in' })).toHaveAttribute('href', '/login')
    expect(screen.getByRole('link', { name: 'Sign up' })).toHaveAttribute('href', '/register')
    expect(screen.queryByRole('button', { name: 'Log out' })).not.toBeInTheDocument()
  })

  it('greets the user when there is a session', () => {
    useAuthStore.setState({ token: 'abc123', user })
    renderNavbar()

    expect(screen.getByText('Hi, Andrea')).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Log in' })).not.toBeInTheDocument()
  })

  it('logs out and goes to the login page', async () => {
    useAuthStore.setState({ token: 'abc123', user })
    renderNavbar()

    await userEvent.click(screen.getByRole('button', { name: 'Log out' }))

    expect(useAuthStore.getState().token).toBeNull()
    expect(screen.getByText('Login page')).toBeInTheDocument()
  })
})