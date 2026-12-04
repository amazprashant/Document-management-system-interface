/** Make names unique inside an archive: a.pdf, a (1).pdf, ... */
export function uniqueName(name: string, used: Set<string>) {
  if (!used.has(name)) {
    used.add(name)
    return name
  }
  const dot = name.lastIndexOf('.')
  const base = dot > 0 ? name.slice(0, dot) : name
  const ext = dot > 0 ? name.slice(dot) : ''
  let i = 1
  while (used.has(`${base} (${i})${ext}`)) i++
  const next = `${base} (${i})${ext}`
  used.add(next)
  return next
}
