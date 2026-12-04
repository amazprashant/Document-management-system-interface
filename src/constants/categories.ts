export const MAJOR_HEADS = ['Personal', 'Professional'] as const
export type MajorHead = (typeof MAJOR_HEADS)[number]

export const MINOR_HEADS: Record<MajorHead, string[]> = {
  Personal: ['John', 'Tom', 'Emily'],
  Professional: ['Accounts', 'HR', 'IT', 'Finance'],
}
