// Supabase client. Turned on by VITE_SUPABASE_URL + VITE_SUPABASE_ANON_KEY
// in .env; without them `supabase` is null and the app runs in local demo
// mode (browser storage, on-screen OTP).
import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

export const supabase =
  url && anonKey
    ? createClient(url, anonKey, {
        auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false },
      })
    : null

export const backend = Boolean(supabase)

// Storage buckets: profile photos are public (they show on listings);
// identity documents are private to the kaarigar and the team.
export const PHOTO_BUCKET = 'avatars'
export const DOC_BUCKET = 'kyc-docs'

// Supabase Auth's default SMS OTP length.
export const OTP_LENGTH = backend ? 6 : 4

export const toE164 = (tenDigit) => `+91${tenDigit}`
export const fromE164 = (phone) => String(phone || '').replace(/^\+?91/, '')
