import { ClientResponseError } from 'pocketbase'
import { useState, type FormEvent } from 'react'
import { Navigate } from 'react-router'
import { useUser } from '../lib/auth'
import { pb } from '../lib/pb'

type Mode = 'login' | 'signup'

const MIN_PASSWORD = 8

function describeError(err: unknown, mode: Mode): string {
  if (err instanceof ClientResponseError) {
    if (err.status === 0) return "We couldn't reach your logbook just now. Try again in a moment."
    if (err.status === 429) return 'Too many attempts. Wait a minute and try again.'
    if (err.status === 403 && mode === 'signup') return "New accounts aren't open at the moment."
    const data = err.response?.data ?? {}
    if (data.email?.code === 'validation_not_unique') {
      return 'An account already uses this email. Try logging in instead.'
    }
    if (data.email) return "That email address doesn't look quite right."
    if (data.password) return `Use at least ${MIN_PASSWORD} characters so your logbook stays private.`
    if (mode === 'login') return "That email and password don't match. Check them and try again."
  }
  return 'Something went wrong on our side. Try again in a moment.'
}

export function AuthPage() {
  const user = useUser()
  const [mode, setMode] = useState<Mode>('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  if (user) return <Navigate to="/" replace />

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    if (mode === 'signup' && password.length < MIN_PASSWORD) {
      setError(`Use at least ${MIN_PASSWORD} characters so your logbook stays private.`)
      return
    }
    setBusy(true)
    try {
      if (mode === 'signup') {
        await pb.collection('users').create({ email, password, passwordConfirm: password })
      }
      await pb.collection('users').authWithPassword(email, password)
    } catch (err) {
      setError(describeError(err, mode))
      setBusy(false)
    }
  }

  function switchMode() {
    setMode(mode === 'login' ? 'signup' : 'login')
    setError(null)
  }

  const isLogin = mode === 'login'

  return (
    <main className="flex min-h-dvh items-center justify-center px-5 py-12">
      <div className="w-full max-w-sm">
        <h1 className="font-display text-4xl leading-tight tracking-tight">Mantel</h1>
        <p className="mt-2 text-[0.9375rem] leading-relaxed text-ink-muted">
          A calm record of your home. Every repair, receipt and manual, kept in one place.
        </p>

        <form
          onSubmit={onSubmit}
          noValidate
          className="mt-8 rounded-xl border border-line bg-surface p-5"
        >
          <h2 className="text-lg font-semibold">{isLogin ? 'Log in' : 'Create your logbook'}</h2>

          <label className="mt-5 block text-sm font-medium" htmlFor="email">
            Email
          </label>
          <input
            id="email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="mt-1.5 w-full rounded-lg border border-line bg-surface px-3 py-2.5 text-[0.9375rem] focus:border-accent focus:outline-none"
          />

          <label className="mt-4 block text-sm font-medium" htmlFor="password">
            Password
          </label>
          <input
            id="password"
            type="password"
            autoComplete={isLogin ? 'current-password' : 'new-password'}
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            aria-describedby={isLogin ? undefined : 'password-help'}
            className="mt-1.5 w-full rounded-lg border border-line bg-surface px-3 py-2.5 text-[0.9375rem] focus:border-accent focus:outline-none"
          />
          {!isLogin && (
            <p id="password-help" className="mt-1.5 text-sm text-ink-muted">
              At least {MIN_PASSWORD} characters.
            </p>
          )}

          {error && (
            <p role="alert" className="mt-4 text-sm text-alteration-fg">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={busy}
            className="mt-6 w-full rounded-lg bg-button px-4 py-2.5 text-sm font-semibold text-white hover:bg-button-hover disabled:opacity-70"
          >
            {busy ? 'Opening your logbook...' : isLogin ? 'Log in' : 'Create account'}
          </button>
        </form>

        <p className="mt-5 text-center text-sm text-ink-muted">
          {isLogin ? 'New to Mantel? ' : 'Already have a logbook? '}
          <button type="button" onClick={switchMode} className="font-medium text-ink underline underline-offset-4">
            {isLogin ? 'Create an account' : 'Log in'}
          </button>
        </p>
      </div>
    </main>
  )
}
