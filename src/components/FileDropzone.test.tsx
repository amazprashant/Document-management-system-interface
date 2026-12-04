import { useState } from 'react'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import FileDropzone from './FileDropzone'
import { formatSize } from '../utils/file'

function Harness() {
  const [file, setFile] = useState<File | undefined>()
  return <FileDropzone id="f" value={file} onChange={setFile} />
}

const pdf = new File(['%PDF'], 'report.pdf', { type: 'application/pdf' })

describe('FileDropzone', () => {
  it('shows the chosen file and lets you remove it', async () => {
    render(<Harness />)
    await userEvent.upload(document.getElementById('f') as HTMLInputElement, pdf)
    expect(screen.getByText('report.pdf')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Remove file' }))
    expect(screen.getByText(/drag & drop a file here/i)).toBeInTheDocument()
  })

  it('flags an unsupported file immediately', async () => {
    render(<Harness />)
    await userEvent.upload(
      document.getElementById('f') as HTMLInputElement,
      new File(['x'], 'notes.txt', { type: 'text/plain' }),
      { applyAccept: false },
    )
    expect(screen.getByRole('alert')).toHaveTextContent(/only pdf and image/i)
  })
})

describe('formatSize', () => {
  it.each([[500, '500 B'], [2048, '2.0 KB'], [5 * 1024 * 1024, '5.0 MB']])('%d -> %s', (n, out) => {
    expect(formatSize(n)).toBe(out)
  })
})
