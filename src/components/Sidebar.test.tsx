import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { AuthProvider } from '../context/AuthContext'
import Sidebar from './Sidebar'

describe('Sidebar logout', () => {
  it('clears the session and goes to the login page', async () => {
    localStorage.setItem('dms_token', 'tok')
    localStorage.setItem('dms_user', '9876543210')
    render(
      <MemoryRouter initialEntries={['/upload']}>
        <AuthProvider>
          <Routes>
            <Route path="/upload" element={<Sidebar onNavigate={() => {}} />} />
            <Route path="/login" element={<p>Login page</p>} />
          </Routes>
        </AuthProvider>
      </MemoryRouter>,
    )
    await userEvent.click(screen.getByRole('button', { name: /logout/i }))
    expect(screen.getByText('Login page')).toBeInTheDocument()
    expect(localStorage.getItem('dms_token')).toBeNull()
    expect(localStorage.getItem('dms_user')).toBeNull()
  })
})
