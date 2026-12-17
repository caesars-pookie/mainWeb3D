import { createClient } from '@supabase/supabase-js'

// The link in the "Forgot?" password email opens the site with "type=recovery" in the address.
// supabase-js removes it from the address a moment after it starts, so it is read here, first.
export const startedInRecovery =
  typeof window !== 'undefined' &&
  /[#&?]type=recovery(&|$)/.test(`${window.location.hash}${window.location.search}`)

export const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
  {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
    },
  }
)
