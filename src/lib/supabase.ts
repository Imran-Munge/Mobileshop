import { createClient } from '@supabase/supabase-js'

const directUrl = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim().replace(/\/+$/, '')
const key = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim()
// Connect directly to Supabase by default. Enable the proxy only when the host has a compatible /api/sb endpoint.
const useProxy = (import.meta.env.VITE_USE_SUPABASE_PROXY as string | undefined)?.trim() === 'true'

export const isSupabaseConfigured = Boolean(directUrl && key && !directUrl.includes('YOUR_PROJECT'))

const proxyBaseUrl = typeof window !== 'undefined' ? `${window.location.origin}/api/sb` : ''
const clientUrl = isSupabaseConfigured ? (useProxy && proxyBaseUrl ? proxyBaseUrl : directUrl!) : ''

const storageKey = isSupabaseConfigured
  ? `sb-${new URL(directUrl!).hostname.split('.')[0]}-auth-token`
  : undefined

export const supabase = isSupabaseConfigured
  ? createClient(clientUrl, key!, storageKey ? { auth: { storageKey } } : undefined)
  : null

export const WHATSAPP_NUMBER = (import.meta.env.VITE_WHATSAPP_NUMBER as string | undefined) || '919044448721'
export const ADMIN_EMAIL = (import.meta.env.VITE_ADMIN_EMAIL as string | undefined)?.trim() || 'Mahadevmobileaccessories04@gmail.com'

export function toCanonicalStorageUrl(url: string | null): string | null {
  if (!url) return null
  if (directUrl && proxyBaseUrl && url.startsWith(`${proxyBaseUrl}/storage/`)) {
    return `${directUrl}${url.slice(proxyBaseUrl.length)}`
  }
  return url
}

export function resolveProductImageUrl(url: string | null): string | null {
  if (!url) return null
  if (useProxy && proxyBaseUrl) {
    if (directUrl && url.startsWith(`${directUrl}/storage/`)) {
      return `${proxyBaseUrl}${url.slice(directUrl.length)}`
    }
    const proxiedMatch = url.match(/^https?:\/\/[^/]+\/api\/sb(\/storage\/.+)$/)
    if (proxiedMatch) {
      return `${proxyBaseUrl}${proxiedMatch[1]}`
    }
  }
  return url
}

export type Category = { id: string; name: string; slug: string }
export type Product = {
  id: string; name: string; description: string; price: number; image_url: string | null
  category_id: string | null; is_active: boolean; created_at?: string
  categories?: { name: string } | null
}
