import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { ReactElement } from 'react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { login, register } from '../api/auth'
import { useAuthStore } from '../store/authStore'
import { LoginPage } from './LoginPage'
import { RegisterPage } from './RegisterPage'

// fake API, the store is the real one
vi.mock('../api/auth', () => ({ login: vi.fn(), register: vi.fn() }))

const user = {
  id: 1,
  name: 'Andrea',
  lastName: 'Ramirez',
  email: 'andrea@streamia.test',
  role: 'customer' as const,
}

// renders the page and fake pages to see where it goes after the form
function renderPage(path: string, page: ReactElement, from?: string) {
  render(
    <MemoryRouter initialEntries={[{ pathname: path, state: from ? { from } : null }]}>
      <Routes>
        <Route path={path} element={page} />
        <Route path="/catalog" element={<p>Catalog page</p>} />
        <Route path="/plans" element={<p>Plans page</p>} />
      </Routes>
    </MemoryRouter>,
  )
}

beforeEach(() => {
  useAuthStore.setState({ token: null, user: null })
  vi.clearAllMocks()
})

describe('LoginPage', () => {
  async function fillLogin() {
    await userEvent.type(screen.getByLabelText('Email'), 'andrea@streamia.test')
    await userEvent.type(screen.getByLabelText('Password'), 'Password123')
    await userEvent.click(screen.getByRole('button', { name: 'Log in' }))
  }

  it('logs in and goes to the catalog', async () => {
    vi.mocked(login).mockResolvedValue({ token: 'abc123', user })
    renderPage('/login', <LoginPage />)

    await fillLogin()

    expect(login).toHaveBeenCalledWith({ email: 'andrea@streamia.test', password: 'Password123' })
    expect(useAuthStore.getState().token).toBe('abc123')
    expect(await screen.findByText('Catalog page')).toBeInTheDocument()
  })

  it('goes back to the page that sent the user to log in', async () => {
    vi.mocked(login).mockResolvedValue({ token: 'abc123', user })
    renderPage('/login', <LoginPage />, '/plans')

    await fillLogin()

    expect(await screen.findByText('Plans page')).toBeInTheDocument()
  })

  it('shows the error of the API', async () => {
    vi.mocked(login).mockRejectedValue(new Error('Invalid email or password'))
    renderPage('/login', <LoginPage />)

    await fillLogin()

    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid email or password')
    expect(useAuthStore.getState().token).toBeNull()
  })

  it('shows a default error when the error has no message', async () => {
    vi.mocked(login).mockRejectedValue('unknown')
    renderPage('/login', <LoginPage />)

    await fillLogin()

    expect(await screen.findByRole('alert')).toHaveTextContent('Something went wrong. Please try again later.')
  })
})

describe('RegisterPage', () => {
  async function fillRegister() {
    await userEvent.type(screen.getByLabelText('Name'), 'Andrea')
    await userEvent.type(screen.getByLabelText('Last name'), 'Ramirez')
    await userEvent.type(screen.getByLabelText('Email'), 'andrea@streamia.test')
    await userEvent.type(screen.getByLabelText('Password'), 'Password123')
    await userEvent.click(screen.getByRole('button', { name: 'Sign up' }))
  }

  it('creates the account, logs in and goes to the catalog', async () => {
    vi.mocked(register).mockResolvedValue({ message: 'User created', user })
    vi.mocked(login).mockResolvedValue({ token: 'abc123', user })
    renderPage('/register', <RegisterPage />)

    await fillRegister()

    expect(register).toHaveBeenCalledWith({
      name: 'Andrea',
      lastName: 'Ramirez',
      email: 'andrea@streamia.test',
      password: 'Password123',
    })
    expect(login).toHaveBeenCalledWith({ email: 'andrea@streamia.test', password: 'Password123' })
    expect(await screen.findByText('Catalog page')).toBeInTheDocument()
  })

  it('shows the error and does not log in when the email exists', async () => {
    vi.mocked(register).mockRejectedValue(new Error('Email already registered'))
    renderPage('/register', <RegisterPage />)

    await fillRegister()

    expect(await screen.findByRole('alert')).toHaveTextContent('Email already registered')
    expect(login).not.toHaveBeenCalled()
  })

  it('shows a default error when the error has no message', async () => {
    vi.mocked(register).mockRejectedValue('unknown')
    renderPage('/register', <RegisterPage />)

    await fillRegister()

    expect(await screen.findByRole('alert')).toHaveTextContent('Something went wrong. Please try again later.')
  })
})