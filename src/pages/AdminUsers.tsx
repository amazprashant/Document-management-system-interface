import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { createUserSchema, type CreateUserForm } from '../schemas/user'

export default function AdminUsers() {
  const [created, setCreated] = useState<string | null>(null)
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<CreateUserForm>({ resolver: zodResolver(createUserSchema) })

  // Mocked: the API collection has no user-creation endpoint.
  const onSubmit = async (data: CreateUserForm) => {
    await new Promise((r) => setTimeout(r, 400))
    setCreated(data.username)
    reset()
  }

  return (
    <div style={{ maxWidth: 420 }}>
      <h1 className="h4 mb-3">Create user</h1>
      {created && (
        <div className="alert alert-success py-2">
          User “{created}” created (mock).
        </div>
      )}
      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        <div className="mb-3">
          <label htmlFor="username" className="form-label">Username</label>
          <input
            id="username"
            autoComplete="off"
            className={`form-control ${errors.username ? 'is-invalid' : ''}`}
            {...register('username')}
          />
          <div className="invalid-feedback">{errors.username?.message}</div>
        </div>
        <div className="mb-3">
          <label htmlFor="password" className="form-label">Password</label>
          <input
            id="password"
            type="password"
            autoComplete="new-password"
            className={`form-control ${errors.password ? 'is-invalid' : ''}`}
            {...register('password')}
          />
          <div className="invalid-feedback">{errors.password?.message}</div>
        </div>
        <button className="btn btn-primary" disabled={isSubmitting}>
          {isSubmitting ? 'Creating…' : 'Create user'}
        </button>
      </form>
    </div>
  )
}
