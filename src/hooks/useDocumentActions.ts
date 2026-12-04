import { useMutation, useQueryClient } from '@tanstack/react-query'
import { mockAddTag, mockDeleteDocument } from '../api/mock'
import { patchSearchCaches, rollbackSearchCaches } from './optimistic'

export function useDeleteDocument() {
  const qc = useQueryClient()
  return useMutation({
    networkMode: 'always',
    mutationFn: (id: string) => mockDeleteDocument(id),
    onMutate: async (id) => {
      const snapshot = await patchSearchCaches(qc, (data) => {
        const rows = data.rows.filter((r) => r.id !== id)
        return rows.length === data.rows.length ? data : { ...data, rows, total: data.total - 1 }
      })
      return { snapshot }
    },
    onError: (_e, _id, ctx) => ctx && rollbackSearchCaches(qc, ctx.snapshot),
    onSettled: () => qc.invalidateQueries({ queryKey: ['search'] }),
  })
}

export function useAddTag() {
  const qc = useQueryClient()
  return useMutation({
    networkMode: 'always',
    mutationFn: ({ id, tag }: { id: string; tag: string }) => mockAddTag(id, tag),
    onMutate: async ({ id, tag }) => {
      const snapshot = await patchSearchCaches(qc, (data) => ({
        ...data,
        rows: data.rows.map((r) =>
          r.id === id && !r.tags.some((t) => t.toLowerCase() === tag.toLowerCase())
            ? { ...r, tags: [...r.tags, tag] }
            : r,
        ),
      }))
      return { snapshot }
    },
    onError: (_e, _v, ctx) => ctx && rollbackSearchCaches(qc, ctx.snapshot),
    onSettled: () => {
      void qc.invalidateQueries({ queryKey: ['search'] })
      void qc.invalidateQueries({ queryKey: ['tags'] })
    },
  })
}
