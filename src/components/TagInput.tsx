import { useId, useState, type KeyboardEvent } from 'react'
import { useTags } from '../hooks/useTags'

interface Props {
  value: string[]
  onChange: (tags: string[]) => void
  invalid?: boolean
}

export default function TagInput({ value, onChange, invalid }: Props) {
  const [text, setText] = useState('')
  const [open, setOpen] = useState(false)
  const listId = useId()
  const { data: suggestions = [] } = useTags(text)

  const available = suggestions.filter(
    (s) => !value.some((v) => v.toLowerCase() === s.toLowerCase()),
  )

  const add = (raw: string) => {
    const tag = raw.trim()
    if (!tag) return
    if (!value.some((v) => v.toLowerCase() === tag.toLowerCase())) {
      onChange([...value, tag])
    }
    setText('')
  }

  const remove = (tag: string) => onChange(value.filter((t) => t !== tag))

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault()
      add(text)
    } else if (e.key === 'Backspace' && !text && value.length) {
      remove(value[value.length - 1])
    }
  }

  return (
    <div className="position-relative">
      <div className={`form-control d-flex flex-wrap gap-1 ${invalid ? 'is-invalid' : ''}`}>
        {value.map((tag) => (
          <span key={tag} className="badge text-bg-primary d-flex align-items-center gap-1">
            {tag}
            <button
              type="button"
              className="btn-close btn-close-white"
              style={{ fontSize: '0.6rem' }}
              aria-label={`Remove ${tag}`}
              onClick={() => remove(tag)}
            />
          </span>
        ))}
        <input
          className="border-0 flex-grow-1"
          style={{ outline: 'none', minWidth: 120 }}
          value={text}
          placeholder={value.length ? '' : 'Type a tag and press Enter'}
          role="combobox"
          aria-expanded={open && available.length > 0}
          aria-controls={listId}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={onKeyDown}
          onFocus={() => setOpen(true)}
          onBlur={() => setTimeout(() => setOpen(false), 150)}
        />
      </div>
      {open && available.length > 0 && (
        <ul id={listId} className="list-group position-absolute w-100 shadow-sm" style={{ zIndex: 10, maxHeight: 200, overflowY: 'auto' }}>
          {available.slice(0, 20).map((s) => (
            <li key={s} className="list-group-item list-group-item-action py-1" style={{ cursor: 'pointer' }} onMouseDown={() => add(s)}>
              {s}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
