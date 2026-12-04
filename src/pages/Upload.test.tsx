import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { describe, expect, it, vi } from 'vitest'
import Upload from './Upload'

vi.mock('../api/tags', () => ({ fetchTags: () => Promise.resolve([]) }))
vi.mock('../api/documents', () => ({ uploadDocument: vi.fn() }))

function setup() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={qc}>
      <Upload />
    </QueryClientProvider>,
  )
  return {
    major: screen.getByLabelText('Category') as HTMLSelectElement,
    minor: () => screen.getByLabelText(/^(Name|Department)$/) as HTMLSelectElement,
  }
}

const options = (el: HTMLSelectElement) => [...el.options].map((o) => o.textContent)

describe('Upload dependent dropdowns', () => {
  it('disables the second dropdown until a category is chosen', () => {
    const { minor } = setup()
    expect(minor()).toBeDisabled()
  })

  it('loads names for Personal', async () => {
    const { major, minor } = setup()
    await userEvent.selectOptions(major, 'Personal')
    expect(minor()).toBeEnabled()
    expect(options(minor())).toEqual(['Select…', 'John', 'Tom', 'Emily'])
  })

  it('loads departments for Professional and relabels the field', async () => {
    const { major } = setup()
    await userEvent.selectOptions(major, 'Professional')
    const dept = screen.getByLabelText('Department') as HTMLSelectElement
    expect(options(dept)).toEqual(['Select…', 'Accounts', 'HR', 'IT', 'Finance'])
  })

  it('resets the second dropdown when the category changes', async () => {
    const { major, minor } = setup()
    await userEvent.selectOptions(major, 'Professional')
    await userEvent.selectOptions(minor(), 'HR')
    expect(minor().value).toBe('HR')

    await userEvent.selectOptions(major, 'Personal')
    await waitFor(() => expect(minor().value).toBe(''))
    expect(options(minor())).toContain('John')
    expect(options(minor())).not.toContain('HR')
  })

  it('shows validation errors and does not submit an empty form', async () => {
    setup()
    await userEvent.click(screen.getByRole('button', { name: 'Upload' }))
    expect(await screen.findByText('Select a date')).toBeInTheDocument()
    expect(screen.getByText('Select a category')).toBeInTheDocument()
  })

  it('rejects a non-PDF/image file', async () => {
    setup()
    const input = screen.getByLabelText(/File \(PDF or image\)/)
    await userEvent.upload(input, new File(['x'], 'notes.txt', { type: 'text/plain' }), { applyAccept: false })
    await userEvent.click(screen.getByRole('button', { name: 'Upload' }))
    expect(await screen.findByText(/only pdf and image files/i)).toBeInTheDocument()
  })
})
