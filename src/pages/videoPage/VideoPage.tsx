import { useEffect } from 'react'
import { Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import './VideoPage.css'

// Only a path on this same site is allowed. The address is parsed the way the browser parses it,
// because the browser silently deletes tab / new-line characters ("/<tab>/evil.com" would become "//evil.com").
// Returns the cleaned path, or null if it points anywhere else.
function toSameSitePath(value: string) {
  if (!value.startsWith('/') || value.startsWith('//') || value.includes('\\')) return null
  try {
    const url = new URL(value, window.location.origin)
    return url.origin === window.location.origin ? `${url.pathname}${url.search}` : null
  } catch {
    return null
  }
}

function VideoPage() {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const src = toSameSitePath(params.get('src') ?? '')
  const forced = params.get('forced') === '1'
  const isImage = params.get('type') === 'image'

  const goHome = () => navigate('/', { replace: true })

  // images never "end", so send the player back after 1 second
  useEffect(() => {
    if (!isImage) return
    const t = setTimeout(() => navigate('/', { replace: true }), 1000)
    return () => clearTimeout(t)
  }, [isImage, navigate])

  if (!src) return <Navigate to="/" replace />

  return (
    <main className="video-page">
      {isImage ? (
        <img className="video-page-player" src={src} alt="" />
      ) : (
        <video
          className="video-page-player"
          src={src}
          autoPlay
          playsInline
          disablePictureInPicture
          controls={!forced}
          controlsList="nodownload noremoteplayback"
          onEnded={goHome}
          onPause={forced ? (event) => { if (!event.currentTarget.ended) event.currentTarget.play() } : undefined}
          onContextMenu={forced ? (event) => event.preventDefault() : undefined}
        />
      )}
      {!forced && <button className="video-page-close" type="button" onClick={goHome}>Back</button>}
    </main>
  )
}

export default VideoPage