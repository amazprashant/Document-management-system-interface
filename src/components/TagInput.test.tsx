import { useState } from 'react'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import TagInput from './TagInput'

const suggestions = vi.hoisted(() => ({ list: [] as string[] }))
vi.mock('../hooks/useTags', () => ({ useTags: () => ({ data: suggestions.list }) }))

function Harness({ initial = [] as string[] }) {
  const [tags, setTags] = useState(initial)
  return <TagInput value={tags} onChange={setTags} />
}

beforeEach(() => {
  suggestions.list = []
})

describe('TagInput', () => {
  it('adds a tag on Enter and clears the input', async () => {
    render(<Harness />)
    const input = screen.getByRole('combobox')
    await userEvent.type(input, 'invoice{Enter}')
    expect(screen.getByText('invoice')).toBeInTheDocument()
    expect(input).toHaveValue('')
  })

  it('adds a tag on comma', async () => {
    render(<Harness />)
    await userEvent.type(screen.getByRole('combobox'), 'a,')
    expect(screen.getByText('a')).toBeInTheDocument()
  })

  it('ignores blanks and case-insensitive duplicates', async () => {
    render(<Harness initial={['Invoice']} />)
    const input = screen.getByRole('combobox')
    await userEvent.type(input, '   {Enter}')
    await userEvent.type(input, 'invoice{Enter}')
    expect(screen.getAllByText(/invoice/i)).toHaveLength(1)
  })

  it('removes a tag with its button', async () => {
    render(<Harness initial={['a', 'b']} />)
    await userEvent.click(screen.getByRole('button', { name: 'Remove a' }))
    expect(screen.queryByText('a')).not.toBeInTheDocument()
    expect(screen.getByText('b')).toBeInTheDocument()
  })

  it('removes the last tag with Backspace on an empty input', async () => {
    render(<Harness initial={['a', 'b']} />)
    await userEvent.type(screen.getByRole('combobox'), '{Backspace}')
    expect(screen.queryByText('b')).not.toBeInTheDocument()
    expect(screen.getByText('a')).toBeInTheDocument()
  })

  it('offers existing tags and re-uses one on click, hiding already-added tags', async () => {
    suggestions.list = ['rmc', 'work_order', '2024']
    render(<Harness initial={['2024']} />)
    await userEvent.click(screen.getByRole('combobox'))
    expect(screen.queryByRole('listitem', { name: '2024' })).not.toBeInTheDocument()
    await userEvent.click(screen.getByText('rmc'))
    expect(screen.getAllByText('rmc')).toHaveLength(1) // now a chip, no longer in the list
    expect(screen.getByRole('button', { name: 'Remove rmc' })).toBeInTheDocument()
  })
})
