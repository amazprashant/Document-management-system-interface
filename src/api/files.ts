export async function fetchFileBlob(url: string, signal?: AbortSignal): Promise<Blob> {
  const res = await fetch(url, { signal })
  if (!res.ok) throw new Error(`Could not download file (${res.status})`)
  return res.blob()
}
