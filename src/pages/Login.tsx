import { useCallback, useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { generateOtp, validateOtp, extractToken } from '../api/auth'
import { userStorage } from '../api/client'
import { useAuth } from '../hooks/useAuth'
import { useAutoClear } from '../hooks/useAutoClear'
import { mobileSchema, otpSchema, type MobileForm, type OtpForm } from '../schemas/auth'
import { friendlyError } from '../utils/errors'

const RESEND_SECONDS = 30
const YEAR = new Date().getFullYear()
const digitsOnly = (e: { target: { value: string } }) => {
  e.target.value = e.target.value.replace(/\D/g, '')
}

const FEATURES = [
  ['bi-cloud-arrow-up', 'Upload and tag PDFs and images'],
  ['bi-search', 'Search by category, tag and date'],
  ['bi-file-earmark-zip', 'Preview and download in bulk as ZIP'],
  ['bi-wifi-off', 'Recent searches stay available offline'],
] as const

export default function Login() {
  const { isAuthenticated, login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const from = (location.state as { from?: string } | null)?.from ?? '/upload'

  const [mobile, setMobile] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [info, setInfo] = useState<string | null>(null)
  const [cooldown, setCooldown] = useState(0)

  const mobileForm = useForm<MobileForm>({ resolver: zodResolver(mobileSchema) })
  const otpForm = useForm<OtpForm>({ resolver: zodResolver(otpSchema) })

  useAutoClear(info, useCallback(() => setInfo(null), []))

  // resend countdown
  useEffect(() => {
    if (cooldown <= 0) return
    const id = setTimeout(() => setCooldown((c) => c - 1), 1000)
    return () => clearTimeout(id)
  }, [cooldown])

  if (isAuthenticated) return <Navigate to={from} replace />

  const sendOtp = async ({ mobile_number }: MobileForm) => {
    setLoading(true)
    setError(null)
    try {
      await generateOtp(mobile_number)
      setMobile(mobile_number)
      setCooldown(RESEND_SECONDS)
    } catch (err) {
      setError(friendlyError(err))
    } finally {
      setLoading(false)
    }
  }

  const resendOtp = async () => {
    if (!mobile || cooldown > 0) return
    setLoading(true)
    setError(null)
    try {
      await generateOtp(mobile)
      setCooldown(RESEND_SECONDS)
      setInfo('A new OTP has been sent.')
    } catch (err) {
      setError(friendlyError(err))
    } finally {
      setLoading(false)
    }
  }

  const verifyOtp = async ({ otp }: OtpForm) => {
    if (!mobile) return
    setLoading(true)
    setError(null)
    try {
      const res = await validateOtp(mobile, otp)
      const token = extractToken(res)
      if (!token) throw new Error('Token missing from response')
      userStorage.set(mobile)
      login(token)
      navigate(from, { replace: true })
    } catch (err) {
      setError(friendlyError(err))
    } finally {
      setLoading(false)
    }
  }

  const changeNumber = () => {
    setMobile(null)
    setError(null)
    setInfo(null)
    setCooldown(0)
    otpForm.reset()
  }

  const step = mobile ? 2 : 1
  const mobileError = mobileForm.formState.errors.mobile_number?.message
  const otpError = otpForm.formState.errors.otp?.message

  return (
    <div className="auth-page">
      <div className="auth-card">
        <aside className="auth-brand d-none d-md-flex">
          <div className="auth-brand-logo">
            <i className="bi bi-folder2-open" aria-hidden="true" /> <b>DMS</b> Admin
          </div>
          <div>
            <h2 className="auth-brand-title">Document Management System</h2>
            <p className="auth-brand-text">Store, find and share your documents securely, from one place.</p>
            <ul className="auth-features">
              {FEATURES.map(([icon, text]) => (
                <li key={text}>
                  <i className={`bi ${icon}`} aria-hidden="true" /> {text}
                </li>
              ))}
            </ul>
          </div>
          <small className="auth-brand-foot">© {YEAR} Document Management System</small>
        </aside>

        <div className="auth-mobile-hero d-md-none">
          <i className="bi bi-folder2-open auth-mobile-hero-icon" aria-hidden="true" />
          <div>
            <div className="auth-mobile-hero-title"><b>DMS</b> Admin</div>
            <small>Document Management System</small>
          </div>
        </div>

        <section className="auth-form">

          <h1 className="auth-title">Welcome back</h1>
          <p className="text-secondary mb-3">Sign in with a one-time password.</p>

          <ol className="auth-steps" aria-label="Sign-in progress">
            <li className={step >= 1 ? 'active' : ''} aria-current={step === 1 ? 'step' : undefined}>
              <span>{step > 1 ? <i className="bi bi-check-lg" aria-hidden="true" /> : 1}</span> Mobile
            </li>
            <li className="auth-steps-line" aria-hidden="true" />
            <li className={step >= 2 ? 'active' : ''} aria-current={step === 2 ? 'step' : undefined}>
              <span>2</span> Verify
            </li>
          </ol>

          {error && (
            <div className="alert alert-danger py-2" role="alert">
              <i className="bi bi-exclamation-triangle me-2" aria-hidden="true" />
              {error}
            </div>
          )}
          {info && (
            <div className="alert alert-success py-2" role="status">
              <i className="bi bi-check-circle me-2" aria-hidden="true" />
              {info}
            </div>
          )}

          {!mobile ? (
            <form onSubmit={mobileForm.handleSubmit(sendOtp)} noValidate>
              <label htmlFor="mobile" className="form-label required">Mobile number</label>
              <div className="input-group input-group-lg has-validation">
                <span className="input-group-text"><i className="bi bi-phone" aria-hidden="true" /></span>
                <input
                  id="mobile"
                  aria-required="true"
                  type="tel"
                  inputMode="numeric"
                  autoComplete="tel"
                  autoFocus
                  maxLength={10}
                  placeholder="10-digit mobile number"
                  className={`form-control ${mobileError ? 'is-invalid' : ''}`}
                  {...mobileForm.register('mobile_number', { onChange: digitsOnly })}
                />
                <div className="invalid-feedback">{mobileError}</div>
              </div>
              <button className="btn btn-primary btn-lg w-100 mt-3" disabled={loading}>
                {loading ? 'Sending OTP…' : 'Send OTP'}
              </button>
            </form>
          ) : (
            <form onSubmit={otpForm.handleSubmit(verifyOtp)} noValidate>
              <p className="text-secondary small">
                We sent a code to <strong>{mobile}</strong>.
              </p>
              <label htmlFor="otp" className="form-label required">One-time password</label>
              <input
                id="otp"
                aria-required="true"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                autoFocus
                placeholder="••••••"
                className={`form-control form-control-lg otp-input ${otpError ? 'is-invalid' : ''}`}
                {...otpForm.register('otp', { onChange: digitsOnly })}
              />
              <div className="invalid-feedback">{otpError}</div>

              <button className="btn btn-primary btn-lg w-100 mt-3" disabled={loading}>
                {loading ? 'Verifying…' : 'Verify & sign in'}
              </button>

              <div className="d-flex flex-wrap justify-content-between gap-2 mt-3">
                <button type="button" className="btn btn-link p-0" onClick={changeNumber} disabled={loading}>
                  <i className="bi bi-arrow-left me-1" aria-hidden="true" />Change number
                </button>
                <button type="button" className="btn btn-link p-0" onClick={resendOtp} disabled={loading || cooldown > 0}>
                  {cooldown > 0 ? `Resend OTP in ${cooldown}s` : 'Resend OTP'}
                </button>
              </div>
            </form>
          )}
        </section>
      </div>
    </div>
  )
}
