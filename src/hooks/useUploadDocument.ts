import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { uploadDocument } from '../api/documents'
import type { DocumentRow, SearchFormValues } from '../schemas/search'
import type { UploadPayload } from '../schemas/upload'
import { matchesFilters } from '../utils/filters'
import { patchSearchCaches, rollbackSearchCaches } from './optimistic'

export const RECENT_UPLOADS_KEY = ['recent-uploads']

/** Client-only list of this session's uploads (optimistic, never refetched). */
export function useRecentUploads() {
  return useQuery<DocumentRow[]>({
    queryKey: RECENT_UPLOADS_KEY,
    queryFn: () => [],
    initialData: [],
    staleTime: Infinity,
    gcTime: Infinity,
  })
}

export interface UploadVars {
  file: File
  payload: UploadPayload
}

export function useUploadDocument() {
  const qc = useQueryClient()

  return useMutation({
    networkMode: 'always', // fail fast when offline so the rollback runs
    mutationFn: ({ file, payload }: UploadVars) => uploadDocument(file, payload),

    onMutate: async ({ file, payload }) => {
      const tempId = `temp-${crypto.randomUUID()}`
      const row: DocumentRow = {
        id: tempId,
        fileName: file.name,
        fileUrl: URL.createObjectURL(file),
        majorHead: payload.major_head,
        minorHead: payload.minor_head,
        documentDate: payload.document_date,
        remarks: payload.document_remarks,
        uploadedBy: payload.user_id,
        tags: payload.tags.map((t) => t.tag_name),
        pending: true,
      }

      // 1. instantly show it in any cached first page of results it belongs to
      const snapshot = await patchSearchCaches(qc, (data, key) => {
        const [, filters, page] = key as [string, SearchFormValues | null, number]
        if (page !== 0 || !filters || !matchesFilters(filters, row)) return data
        return { ...data, rows: [row, ...data.rows], total: data.total + 1 }
      })

      // 2. and at the top of "recent uploads"
      qc.setQueryData<DocumentRow[]>(RECENT_UPLOADS_KEY, (rows = []) => [row, ...rows].slice(0, 10))

      return { snapshot, tempId }
    },

    onError: (_err, _vars, ctx) => {
      if (!ctx) return
      rollbackSearchCaches(qc, ctx.snapshot)
      qc.setQueryData<DocumentRow[]>(RECENT_UPLOADS_KEY, (rows = []) =>
        rows.filter((r) => r.id !== ctx.tempId),
      )
    },

    onSuccess: (_data, _vars, ctx) => {
      qc.setQueryData<DocumentRow[]>(RECENT_UPLOADS_KEY, (rows = []) =>
        rows.map((r) => (r.id === ctx.tempId ? { ...r, pending: false } : r)),
      )
    },

    onSettled: () => {
      void qc.invalidateQueries({ queryKey: ['search'] })
      void qc.invalidateQueries({ queryKey: ['tags'] })
    },
  })
}
