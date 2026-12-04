import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'
import AdminUsers from './AdminUsers'

beforeEach(() => localStorage.clear())

async function createUser(username: string, password: string) {
  await userEvent.clear(screen.getByLabelText('Username'))
  await userEvent.type(screen.getByLabelText('Username'), username)
  await userEvent.type(screen.getByLabelText('Password'), password)
  await userEvent.click(screen.getByRole('button', { name: /^create user$/i }))
}

describe('AdminUsers', () => {
  it('shows an empty state', () => {
    render(<AdminUsers />)
    expect(screen.getByText(/no users yet/i)).toBeInTheDocument()
  })

  it('validates username and password', async () => {
    render(<AdminUsers />)
    await createUser('ab', '123')
    expect(await screen.findByText(/at least 3 characters/i)).toBeInTheDocument()
    expect(screen.getByText(/at least 6 characters/i, { selector: '.invalid-feedback' })).toBeInTheDocument()
  })

  it('creates a user, lists it, and never stores the password', async () => {
    render(<AdminUsers />)
    await createUser('john.doe', 'secret123')
    expect(await screen.findByText(/user “john.doe” created/i)).toBeInTheDocument()
    expect(within(screen.getByRole('table')).getByText('john.doe')).toBeInTheDocument()
    expect(localStorage.getItem('dms_mock_users')).not.toContain('secret123')
  })

  it('rejects a duplicate username (case-insensitive)', async () => {
    render(<AdminUsers />)
    await createUser('john', 'secret123')
    await screen.findByText(/user “john” created/i)
    await createUser('JOHN', 'secret123')
    expect(await screen.findByText(/already exists/i)).toBeInTheDocument()
  })

  it('removes a user', async () => {
    render(<AdminUsers />)
    await createUser('temp', 'secret123')
    await userEvent.click(await screen.findByRole('button', { name: 'Remove temp' }))
    expect(screen.getByText(/no users yet/i)).toBeInTheDocument()
  })

  it('toggles password visibility', async () => {
    render(<AdminUsers />)
    const pw = screen.getByLabelText('Password')
    expect(pw).toHaveAttribute('type', 'password')
    await userEvent.click(screen.getByRole('button', { name: 'Show password' }))
    expect(pw).toHaveAttribute('type', 'text')
  })
})
