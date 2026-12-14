import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach } from 'vitest'

// clears the screen after each test so they do not mix
afterEach(() => {
  cleanup()
})
