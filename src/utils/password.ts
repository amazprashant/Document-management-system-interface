export function passwordStrength(pw: string): { score: 0 | 1 | 2 | 3; label: string } {
  if (!pw) return { score: 0, label: '' }
  let points = 0
  if (pw.length >= 6) points++
  if (pw.length >= 10) points++
  if (/[a-z]/.test(pw) && /[A-Z]/.test(pw)) points++
  if (/\d/.test(pw) && /[^A-Za-z0-9]/.test(pw)) points++
  if (points <= 1) return { score: 1, label: 'Weak' }
  if (points <= 2) return { score: 2, label: 'Fair' }
  return { score: 3, label: 'Strong' }
}
