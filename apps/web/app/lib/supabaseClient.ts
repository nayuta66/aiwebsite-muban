import { createClient } from '@supabase/supabase-js'

export const supabase = createClient(
  'https://twjbscxnhgqgsdzllnip.supabase.co'!,
  process.env.NEXT_PUBLIC_AB!
)
