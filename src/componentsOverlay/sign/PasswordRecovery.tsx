import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useAuth } from '../../auth/AuthContext'
import { startedInRecovery, supabase } from '../../lib/supabaseClient'
import './SignIn.css'

const MIN_PASSWORD_LENGTH = 8 // same rule as sign-up (raise the same minimum in Supabase > Authentication)

// Opens after someone clicks the link in the "Forgot?" email: the link signs them in,
// and this is where they choose a new password (without it they could never change it).
export default function PasswordRecovery() {
  const { user } = useAuth()
  const [open, setOpen] = useState(startedInRecovery)
  const [password, setPassword] = useState('')
  const [repeat, setRepeat] = useState('')
  const [saving, setSaving] = useState(false)
  const [status, setStatus] = useState({ type: '', text: '' }) // 'error' | 'success'
  const closeTimerRef = useRef<number | undefined>(undefined)

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'PASSWORD_RECOVERY') setOpen(true)
    })
    return () => {
      data.subscription.unsubscribe()
      window.clearTimeout(closeTimerRef.current)
    }
  }, [])

  if (!open || !user) return null

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (saving) return

    if (password.length < MIN_PASSWORD_LENGTH) {
      setStatus({ type: 'error', text: `Use at least ${MIN_PASSWORD_LENGTH} characters.` })
      return
    }
    if (password !== repeat) {
      setStatus({ type: 'error', text: 'The two passwords are not the same.' })
      return
    }

    setSaving(true)
    setStatus({ type: '', text: '' })
    const { error } = await supabase.auth.updateUser({ password })
    setSaving(false)

    if (error) {
      setStatus({ type: 'error', text: error.message })
      return
    }
    setPassword('')
    setRepeat('')
    setStatus({ type: 'success', text: 'Password changed. You are signed in.' })
    closeTimerRef.current = window.setTimeout(() => setOpen(false), 1800)
  }

  return (
    <div className="signin-theme-scope" data-signin-theme="jaws">
      <div className="signin-overlay" onClick={() => setOpen(false)}>
        <div
          className="signin-card"
          role="dialog"
          aria-modal="true"
          aria-labelledby="password-recovery-title"
          onClick={(event) => event.stopPropagation()}
        >
          <button type="button" className="close-modal-btn" onClick={() => setOpen(false)} aria-label="Close">
            &times;
          </button>

          <h2 id="password-recovery-title">Choose a new password</h2>
          <p className="signin-subtitle">You opened the reset link from your email.</p>

          <form onSubmit={handleSubmit} className="signin-form">
            <div className="input-group">
              <label htmlFor="recovery-password">New password</label>
              <input
                type="password"
                id="recovery-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder={`At least ${MIN_PASSWORD_LENGTH} characters`}
                autoComplete="new-password"
                minLength={MIN_PASSWORD_LENGTH}
                required
              />
            </div>

            <div className="input-group">
              <label htmlFor="recovery-repeat">Repeat the new password</label>
              <input
                type="password"
                id="recovery-repeat"
                value={repeat}
                onChange={(event) => setRepeat(event.target.value)}
                autoComplete="new-password"
                minLength={MIN_PASSWORD_LENGTH}
                required
              />
            </div>

            {status.text && (
              <p className={`signin-status ${status.type}`} role="alert">
                {status.text}
              </p>
            )}

            <button type="submit" className="submit-btn" disabled={saving}>
              {saving ? 'Please wait...' : 'Save password'}
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}
