import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react'

// Cloudflare Turnstile "are you human" check for sign-up, sign-in and password reset.
// The site key is public (VITE_TURNSTILE_SITE_KEY). The secret key lives ONLY in the Supabase dashboard
// (Authentication > Attack Protection), where Supabase checks every token on the server.
// No site key = no widget and no token: the form still works while the Supabase CAPTCHA switch is off.

const SITE_KEY = import.meta.env.VITE_TURNSTILE_SITE_KEY as string | undefined
const SCRIPT_URL = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'

type TurnstileApi = {
  render: (element: HTMLElement, options: Record<string, unknown>) => string
  reset: (widgetId: string) => void
  remove: (widgetId: string) => void
}

declare global {
  interface Window {
    turnstile?: TurnstileApi
  }
}

export const turnstileEnabled = Boolean(SITE_KEY)

export type TurnstileHandle = { reset: () => void }

let scriptPromise: Promise<void> | null = null

function loadScript(): Promise<void> {
  if (window.turnstile) return Promise.resolve()
  scriptPromise ??= new Promise<void>((resolve, reject) => {
    const script = document.createElement('script')
    script.src = SCRIPT_URL
    script.async = true
    script.onload = () => resolve()
    script.onerror = () => {
      scriptPromise = null
      reject(new Error('Turnstile script failed to load'))
    }
    document.head.appendChild(script)
  })
  return scriptPromise
}

type Props = { onToken: (token: string) => void }

// A token works once. Call ref.reset() after every attempt to get a fresh one.
const TurnstileWidget = forwardRef<TurnstileHandle, Props>(function TurnstileWidget({ onToken }, ref) {
  const boxRef = useRef<HTMLDivElement>(null)
  const widgetIdRef = useRef<string | undefined>(undefined)
  const onTokenRef = useRef(onToken)
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    onTokenRef.current = onToken
  })

  useImperativeHandle(ref, () => ({
    reset() {
      onTokenRef.current('')
      if (widgetIdRef.current) window.turnstile?.reset(widgetIdRef.current)
    },
  }), [])

  useEffect(() => {
    if (!SITE_KEY || !boxRef.current) return
    let cancelled = false

    loadScript()
      .then(() => {
        if (cancelled || !boxRef.current || !window.turnstile) return
        widgetIdRef.current = window.turnstile.render(boxRef.current, {
          sitekey: SITE_KEY,
          theme: 'dark',
          callback: (token: string) => onTokenRef.current(token),
          'expired-callback': () => onTokenRef.current(''),
          'error-callback': () => onTokenRef.current(''),
        })
      })
      .catch((error) => {
        // Say it out loud (console + a line under the form) so a bad key or a blocked script is not a silent blank.
        console.error('Turnstile could not start:', error)
        setFailed(true)
        onTokenRef.current('')
      })

    return () => {
      cancelled = true
      if (widgetIdRef.current) window.turnstile?.remove(widgetIdRef.current)
      widgetIdRef.current = undefined
    }
  }, [])

  if (!SITE_KEY) return null
  if (failed) {
    return (
      <p role="alert" style={{ margin: 0, textAlign: 'center', fontSize: '0.8rem' }}>
        The human check could not load. Reload the page. If it keeps happening, you can still sign in with Google, GitHub, Facebook or Discord below.
      </p>
    )
  }
  return <div ref={boxRef} style={{ display: 'flex', justifyContent: 'center' }} />
})

export default TurnstileWidget
