import { useCallback, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useAutoClear } from '../hooks/useAutoClear'
import { passwordStrength } from '../utils/password'
import { createUserSchema, type CreateUserForm } from '../schemas/user'

// Mocked: the API collection has no user endpoints. Users live only in this
// browser (usernames only, never passwords).
interface MockUser {
  username: string
  createdAt: number
}
const STORE_KEY = 'dms_mock_users'

function loadUsers(): MockUser[] {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORE_KEY) ?? '[]')
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

const STRENGTH_CLASS = ['', 'bg-danger', 'bg-warning', 'bg-success']

export default function AdminUsers() {
  const [users, setUsers] = useState<MockUser[]>(loadUsers)
  const [created, setCreated] = useState<string | null>(null)
  const [showPw, setShowPw] = useState(false)
  const {
    register,
    handleSubmit,
    reset,
    setError,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<CreateUserForm>({ resolver: zodResolver(createUserSchema) })

  useAutoClear(created, useCallback(() => setCreated(null), []))

  const persist = (next: MockUser[]) => {
    setUsers(next)
    localStorage.setItem(STORE_KEY, JSON.stringify(next))
  }

  const onSubmit = async (data: CreateUserForm) => {
    if (users.some((u) => u.username.toLowerCase() === data.username.toLowerCase())) {
      setError('username', { message: 'This username already exists' })
      return
    }
    await new Promise((r) => setTimeout(r, 400)) // simulated request
    persist([{ username: data.username, createdAt: Date.now() }, ...users])
    setCreated(data.username)
    setShowPw(false)
    reset()
  }

  const strength = passwordStrength(watch('password') ?? '')

  return (
    <div>
      <div className="alert alert-info d-flex gap-2 align-items-start py-2" role="note">
        <i className="bi bi-info-circle mt-1" aria-hidden="true" />
        <div>
          User management is a static demo: the API has no user endpoints, so users are kept only in this
          browser and passwords are never stored.
        </div>
      </div>

      {created && (
        <div className="alert alert-success py-2" role="status">
          <i className="bi bi-check-circle me-2" aria-hidden="true" />
          User “{created}” created.
        </div>
      )}

      <div className="row g-3">
        <div className="col-lg-5">
          <form onSubmit={handleSubmit(onSubmit)} noValidate className="card card-outline card-primary mb-0">
            <div className="card-header">
              <h3 className="card-title"><i className="bi bi-person-plus me-2 text-primary" aria-hidden="true" />Create user</h3>
            </div>
            <div className="card-body">
              <p className="required-note"><span className="text-danger">*</span> Required field</p>
              <div className="mb-3">
                <label htmlFor="username" className="form-label required">Username</label>
                <div className="input-group has-validation">
                  <span className="input-group-text"><i className="bi bi-person" aria-hidden="true" /></span>
                  <input
                    id="username"
                    aria-required="true"
                    autoComplete="off"
                    placeholder="e.g. john.doe"
                    className={`form-control ${errors.username ? 'is-invalid' : ''}`}
                    {...register('username')}
                  />
                  <div className="invalid-feedback">{errors.username?.message}</div>
                </div>
              </div>

              <div className="mb-1">
                <label htmlFor="password" className="form-label required">Password</label>
                <div className="input-group has-validation">
                  <span className="input-group-text"><i className="bi bi-lock" aria-hidden="true" /></span>
                  <input
                    id="password"
                    aria-required="true"
                    type={showPw ? 'text' : 'password'}
                    autoComplete="new-password"
                    placeholder="At least 6 characters"
                    className={`form-control ${errors.password ? 'is-invalid' : ''}`}
                    {...register('password')}
                  />
                  <button
                    type="button"
                    className="btn btn-outline-secondary"
                    onClick={() => setShowPw((v) => !v)}
                    aria-label={showPw ? 'Hide password' : 'Show password'}
                    aria-pressed={showPw}
                  >
                    <i className={`bi ${showPw ? 'bi-eye-slash' : 'bi-eye'}`} aria-hidden="true" />
                  </button>
                  <div className="invalid-feedback">{errors.password?.message}</div>
                </div>
              </div>

              <div className="d-flex align-items-center gap-2 mt-2" aria-live="polite">
                <div className="progress flex-grow-1" style={{ height: 6 }}>
                  <div
                    className={`progress-bar ${STRENGTH_CLASS[strength.score]}`}
                    style={{ width: `${(strength.score / 3) * 100}%` }}
                  />
                </div>
                <small className="text-secondary" style={{ minWidth: 48 }}>{strength.label}</small>
              </div>
            </div>
            <div className="card-footer d-grid d-sm-flex justify-content-sm-end gap-2">
              <button type="button" className="btn btn-outline-secondary" onClick={() => reset()} disabled={isSubmitting}>
                Clear
              </button>
              <button className="btn btn-primary" disabled={isSubmitting}>
                <i className="bi bi-person-plus me-1" aria-hidden="true" />
                {isSubmitting ? 'Creating…' : 'Create user'}
              </button>
            </div>
          </form>
        </div>

        <div className="col-lg-7">
          <div className="card card-outline card-secondary mb-0">
            <div className="card-header d-flex justify-content-between align-items-center">
              <h3 className="card-title"><i className="bi bi-people me-2 text-secondary" aria-hidden="true" />Users</h3>
              <span className="badge text-bg-secondary">{users.length}</span>
            </div>
            {users.length === 0 ? (
              <div className="card-body text-center text-secondary py-5">
                <i className="bi bi-people fs-1 d-block mb-2" aria-hidden="true" />
                No users yet. Create the first one.
              </div>
            ) : (
              <div className="table-responsive">
                <table className="table table-hover align-middle mb-0">
                  <thead className="table-light">
                    <tr>
                      <th>Username</th>
                      <th className="d-none d-sm-table-cell">Created</th>
                      <th className="text-end">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {users.map((u) => (
                      <tr key={u.username}>
                        <td>
                          <span className="user-avatar" aria-hidden="true">{u.username[0].toUpperCase()}</span>
                          <span className="ms-2">{u.username}</span>
                        </td>
                        <td className="d-none d-sm-table-cell text-secondary">{new Date(u.createdAt).toLocaleString()}</td>
                        <td className="text-end">
                          <button
                            className="btn btn-outline-danger btn-sm"
                            aria-label={`Remove ${u.username}`}
                            onClick={() => persist(users.filter((x) => x.username !== u.username))}
                          >
                            <i className="bi bi-trash" aria-hidden="true" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
