import { createClient } from '@supabase/supabase-js'

const supabaseUrl = "https://pivoqlepqvlqrofozjwn.supabase.co"
const supabaseKey = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InBpdm9xbGVwcXZscXJvZm96anduIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzM4NTE0MDMsImV4cCI6MjA4OTQyNzQwM30.ecGHGyg5fiEXwxJypoHxMfHRHtgKu7K4JklY_vNKLac"

export const supabase = createClient(supabaseUrl, supabaseKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true
  }
})
