// Shared rules for profile pictures.
// Only pictures from your own Supabase "avatars" bucket (or a file on your own site)
// are ever shown, so nobody can point their picture at a random outside website.

export const AVATAR_TYPES: readonly string[] = ['image/png', 'image/jpeg', 'image/webp']
export const MAX_AVATAR_BYTES = 2 * 1024 * 1024 // same limit as the bucket

const AVATAR_BUCKET_URL = `${import.meta.env.VITE_SUPABASE_URL}/storage/v1/object/public/avatars/`

// Parsed like the browser parses it, so ".." segments cannot climb out of the avatars folder.
function isBucketUrl(value: string): boolean {
  try {
    const bucket = new URL(AVATAR_BUCKET_URL)
    const parsed = new URL(value)
    return parsed.origin === bucket.origin && parsed.pathname.startsWith(bucket.pathname)
  } catch {
    return false
  }
}

// A path on this same site. It is parsed the way the browser parses it: the browser deletes tab / new-line
// characters and reads "\" like "/", so "/\evil.com" or "/<tab>/evil.com" would otherwise leave the site.
function toSameSitePath(value: string): string | null {
  if (!value.startsWith('/') || value.startsWith('//') || value.includes('\\')) return null
  try {
    const parsed = new URL(value, window.location.origin)
    return parsed.origin === window.location.origin ? `${parsed.pathname}${parsed.search}` : null
  } catch {
    return null
  }
}

// Takes anything (a database value can be null or unexpected) and gives back a safe URL or null.
export function safeAvatarUrl(url: unknown): string | null {
  if (typeof url !== 'string' || !url) return null
  if (isBucketUrl(url)) return url
  return toSameSitePath(url)
}
