import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { describe, expect, it, vi } from 'vitest'
import SearchForm from './SearchForm'

vi.mock('../api/tags', () => ({ fetchTags: () => Promise.resolve([]) }))

function setup() {
  const onSearch = vi.fn()
  render(
    <QueryClientProvider client={new QueryClient()}>
      <SearchForm onSearch={onSearch} />
    </QueryClientProvider>,
  )
  return onSearch
}

describe('SearchForm', () => {
  it('blocks a range where From is after To', async () => {
    const onSearch = setup()
    await userEvent.type(screen.getByLabelText('From date'), '2024-02-01')
    await userEvent.type(screen.getByLabelText('To date'), '2024-01-01')
    await userEvent.click(screen.getByRole('button', { name: 'Search' }))
    expect(await screen.findByText(/cannot be before/i)).toBeInTheDocument()
    expect(onSearch).not.toHaveBeenCalled()
  })

  it('submits valid filters', async () => {
    const onSearch = setup()
    await userEvent.selectOptions(screen.getByLabelText('Category'), 'Professional')
    await userEvent.selectOptions(screen.getByLabelText('Department'), 'IT')
    await userEvent.click(screen.getByRole('button', { name: 'Search' }))
    await vi.waitFor(() => expect(onSearch).toHaveBeenCalled())
    expect(onSearch.mock.calls[0][0]).toMatchObject({ major_head: 'Professional', minor_head: 'IT' })
  })
})
