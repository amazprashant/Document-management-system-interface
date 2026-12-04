import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { AuthProvider } from '../context/AuthContext'
import Login from './Login'

const api = vi.hoisted(() => ({ generateOtp: vi.fn(), validateOtp: vi.fn() }))
vi.mock('../api/auth', async (orig) => ({ ...(await orig<typeof import('../api/auth')>()), ...api }))

function setup() {
  render(
    <MemoryRouter>
      <AuthProvider>
        <Login />
      </AuthProvider>
    </MemoryRouter>,
  )
}

beforeEach(() => {
  localStorage.clear()
  api.generateOtp.mockReset().mockResolvedValue({})
  api.validateOtp.mockReset()
})

describe('Login', () => {
  it('rejects an invalid mobile number', async () => {
    setup()
    await userEvent.type(screen.getByLabelText('Mobile number'), '12345')
    await userEvent.click(screen.getByRole('button', { name: 'Send OTP' }))
    expect(await screen.findByText(/valid 10-digit/i)).toBeInTheDocument()
    expect(api.generateOtp).not.toHaveBeenCalled()
  })

  it('strips non-digits as you type', async () => {
    setup()
    const input = screen.getByLabelText('Mobile number')
    await userEvent.type(input, '98a76-5')
    expect(input).toHaveValue('98765')
  })

  it('moves to the OTP step, and back with "Change number"', async () => {
    setup()
    await userEvent.type(screen.getByLabelText('Mobile number'), '9876543210')
    await userEvent.click(screen.getByRole('button', { name: 'Send OTP' }))
    expect(await screen.findByLabelText('One-time password')).toBeInTheDocument()
    expect(api.generateOtp).toHaveBeenCalledWith('9876543210')
    expect(screen.getByRole('button', { name: /resend otp in/i })).toBeDisabled()

    await userEvent.click(screen.getByRole('button', { name: /change number/i }))
    expect(screen.getByLabelText('Mobile number')).toBeInTheDocument()
  })

  it('stores the token on a successful verification', async () => {
    api.validateOtp.mockResolvedValue({ token: 'tok123' })
    setup()
    await userEvent.type(screen.getByLabelText('Mobile number'), '9876543210')
    await userEvent.click(screen.getByRole('button', { name: 'Send OTP' }))
    await userEvent.type(await screen.findByLabelText('One-time password'), '123456')
    await userEvent.click(screen.getByRole('button', { name: /verify & sign in/i }))
    await vi.waitFor(() => expect(localStorage.getItem('dms_token')).toBe('tok123'))
    expect(localStorage.getItem('dms_user')).toBe('9876543210')
  })

  it('shows a friendly error when verification fails', async () => {
    api.validateOtp.mockRejectedValue(new Error('Invalid OTP'))
    setup()
    await userEvent.type(screen.getByLabelText('Mobile number'), '9876543210')
    await userEvent.click(screen.getByRole('button', { name: 'Send OTP' }))
    await userEvent.type(await screen.findByLabelText('One-time password'), '000000')
    await userEvent.click(screen.getByRole('button', { name: /verify & sign in/i }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid OTP')
    expect(localStorage.getItem('dms_token')).toBeNull()
  })
})
