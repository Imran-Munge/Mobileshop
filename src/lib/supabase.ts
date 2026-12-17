import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

export const isSupabaseConfigured = Boolean(url && key && !url.includes('YOUR_PROJECT'))
export const supabase = isSupabaseConfigured ? createClient(url!, key!) : null
export const WHATSAPP_NUMBER = (import.meta.env.VITE_WHATSAPP_NUMBER as string | undefined) || '919044448721'
export const ADMIN_EMAIL = 'Mahadevmobileaccessories04@gmail.com'

export type Category = { id: string; name: string; slug: string }
export type Product = {
  id: string; name: string; description: string; price: number; image_url: string | null
  category_id: string | null; is_active: boolean; created_at?: string
  categories?: { name: string } | null
}