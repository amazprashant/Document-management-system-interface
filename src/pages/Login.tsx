import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { ZodError } from 'zod'
import { generateOtp, validateOtp, extractToken } from '../api/auth'
import { userStorage } from '../api/client'
import { useAuth } from '../hooks/useAuth'
import {
  mobileSchema,
  otpSchema,
  validateOtpResponseSchema,
  type MobileForm,
  type OtpForm,
} from '../schemas/auth'

function errorMessage(err: unknown) {
  if (err instanceof ZodError) return 'Unexpected response from server'
  return err instanceof Error ? err.message : 'Something went wrong'
}

export default function Login() {
  const { isAuthenticated, login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const from = (location.state as { from?: string } | null)?.from ?? '/upload'

  const [mobile, setMobile] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const mobileForm = useForm<MobileForm>({ resolver: zodResolver(mobileSchema) })
  const otpForm = useForm<OtpForm>({ resolver: zodResolver(otpSchema) })

  if (isAuthenticated) return <Navigate to={from} replace />

  const sendOtp = async ({ mobile_number }: MobileForm) => {
    setLoading(true)
    setError(null)
    try {
      await generateOtp(mobile_number)
      setMobile(mobile_number)
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  const verifyOtp = async ({ otp }: OtpForm) => {
    if (!mobile) return
    setLoading(true)
    setError(null)
    try {
      const raw = await validateOtp(mobile, otp)
      const res = validateOtpResponseSchema.parse(raw)
      const token = extractToken(res)
      if (!token) throw new Error('Token missing from response')
      userStorage.set(mobile)
      login(token)
      navigate(from, { replace: true })
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  const changeNumber = () => {
    setMobile(null)
    setError(null)
    otpForm.reset()
  }

  return (
    <div className="container py-5" style={{ maxWidth: 420 }}>
      <div className="card shadow-sm">
        <div className="card-body p-4">
          <h1 className="h4 mb-3">Sign in</h1>

          {error && <div className="alert alert-danger py-2">{error}</div>}

          {!mobile ? (
            <form onSubmit={mobileForm.handleSubmit(sendOtp)} noValidate>
              <label htmlFor="mobile" className="form-label">Mobile number</label>
              <input
                id="mobile"
                type="tel"
                inputMode="numeric"
                maxLength={10}
                className={`form-control ${mobileForm.formState.errors.mobile_number ? 'is-invalid' : ''}`}
                {...mobileForm.register('mobile_number')}
              />
              <div className="invalid-feedback">
                {mobileForm.formState.errors.mobile_number?.message}
              </div>
              <button className="btn btn-primary w-100 mt-3" disabled={loading}>
                {loading ? 'Sending OTP…' : 'Send OTP'}
              </button>
            </form>
          ) : (
            <form onSubmit={otpForm.handleSubmit(verifyOtp)} noValidate>
              <p className="text-muted small">OTP sent to {mobile}</p>
              <label htmlFor="otp" className="form-label">Enter OTP</label>
              <input
                id="otp"
                inputMode="numeric"
                maxLength={6}
                autoFocus
                className={`form-control ${otpForm.formState.errors.otp ? 'is-invalid' : ''}`}
                {...otpForm.register('otp')}
              />
              <div className="invalid-feedback">
                {otpForm.formState.errors.otp?.message}
              </div>
              <button className="btn btn-primary w-100 mt-3" disabled={loading}>
                {loading ? 'Verifying…' : 'Verify & sign in'}
              </button>
              <button
                type="button"
                className="btn btn-link w-100 mt-1"
                onClick={changeNumber}
                disabled={loading}
              >
                Change number
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  )
}
