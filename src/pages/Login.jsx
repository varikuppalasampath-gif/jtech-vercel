import { useEffect, useRef, useState } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { Lock, Mail, AlertCircle, ArrowRight } from 'lucide-react'
import PageHead from '../components/PageHead.jsx'
import { useAuth } from '../hooks/useAuth.js'

export default function Login() {
  const { login, isAuthenticated, authNotice, clearAuthNotice } = useAuth()
  const emailRef = useRef(null)
  const passwordRef = useRef(null)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  const navigate = useNavigate()
  const location = useLocation()
  const from = location.state?.from?.pathname || '/dashboard'

  // Sync any browser-autofilled values into React state without overwriting DOM inputs
  useEffect(() => {
    const syncAutofill = () => {
      if (emailRef.current && emailRef.current.value && emailRef.current.value !== email) {
        setEmail(emailRef.current.value)
      }
      if (passwordRef.current && passwordRef.current.value && passwordRef.current.value !== password) {
        setPassword(passwordRef.current.value)
      }
    }
    const t1 = setTimeout(syncAutofill, 100)
    const t2 = setTimeout(syncAutofill, 500)
    return () => {
      clearTimeout(t1)
      clearTimeout(t2)
    }
  }, [])

  if (isAuthenticated) {
    return <Navigate to={from} replace />
  }

  function handleAutoFillSync(e) {
    if (e.animationName === 'jtechAutoFillStart') {
      if (emailRef.current) setEmail(emailRef.current.value)
      if (passwordRef.current) setPassword(passwordRef.current.value)
    }
  }

  async function handleSubmit(e) {
    e.preventDefault()
    clearAuthNotice()
    setError('')

    const rawEmail = emailRef.current ? emailRef.current.value : email
    const rawPassword = passwordRef.current ? passwordRef.current.value : password

    if (rawEmail !== email) setEmail(rawEmail)
    if (rawPassword !== password) setPassword(rawPassword)

    const cleanEmail = rawEmail.trim()
    if (!cleanEmail || !/^\S+@\S+\.\S+$/.test(cleanEmail)) {
      setError('Please enter a valid email address.')
      return
    }
    if (!rawPassword) {
      setError('Please enter your password.')
      return
    }

    setSubmitting(true)
    try {
      await login(cleanEmail, rawPassword)
      navigate(from, { replace: true })
    } catch (err) {
      setError(err.message || 'Sign in failed. Please check your credentials.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <>
      <PageHead
        title="Admin Sign In"
        text="Sign in to access the JTech AI management console."
      />
      <section className="sec alt">
        <div className="wrap" style={{ maxWidth: '30rem' }}>
          <form onSubmit={handleSubmit} noValidate className="admin-card" autoComplete="on">
            <h2 style={{ fontSize: '1.55rem', marginBottom: '0.35rem' }}>Console Sign In</h2>
            <p style={{ color: 'var(--mute)', fontSize: '0.92rem', margin: '0 0 1.4rem' }}>
              Authorized JTech AI personnel only.
            </p>

            {(authNotice || error) && (
              <div className="vmodal-alert" role="alert" style={{ marginBottom: '1rem' }}>
                <AlertCircle size={16} />
                <span>{error || authNotice}</span>
              </div>
            )}

            <div className="f" style={{ marginBottom: '1rem' }}>
              <label htmlFor="login-email">Email Address</label>
              <input
                ref={emailRef}
                id="login-email"
                name="username"
                type="email"
                autoComplete="username"
                defaultValue=""
                onChange={(e) => setEmail(e.target.value)}
                onInput={(e) => setEmail(e.target.value)}
                onAnimationStart={handleAutoFillSync}
                placeholder="admin@jtech-ai.com"
                disabled={submitting}
                required
              />
            </div>

            <div className="f" style={{ marginBottom: '1.35rem' }}>
              <label htmlFor="login-password">Password</label>
              <input
                ref={passwordRef}
                id="login-password"
                name="password"
                type="password"
                autoComplete="current-password"
                defaultValue=""
                onChange={(e) => setPassword(e.target.value)}
                onInput={(e) => setPassword(e.target.value)}
                onAnimationStart={handleAutoFillSync}
                placeholder="Enter password"
                disabled={submitting}
                required
              />
            </div>

            <button className="btn" type="submit" disabled={submitting} style={{ width: '100%', justifyContent: 'center' }}>
              {submitting ? <><Lock size={17} /> Signing in...</> : <><Mail size={17} /> Sign In <ArrowRight size={17} /></>}
            </button>
          </form>
        </div>
      </section>
    </>
  )
}
