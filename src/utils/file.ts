export type FileKind = 'pdf' | 'image' | 'other'

const IMAGE_EXT = ['png', 'jpg', 'jpeg', 'gif', 'webp', 'bmp', 'svg']

export function getFileKind(nameOrUrl: string): FileKind {
  const clean = nameOrUrl.split(/[?#]/)[0]
  const ext = clean.split('.').pop()?.toLowerCase() ?? ''
  if (ext === 'pdf') return 'pdf'
  if (IMAGE_EXT.includes(ext)) return 'image'
  return 'other'
}

export function saveBlob(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = fileName
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
