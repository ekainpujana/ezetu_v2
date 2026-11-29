import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const url = (import.meta.env.VITE_SUPABASE_URL as string | undefined) || 'https://rbleiikyergtuxqldxfh.supabase.co';
const anon = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined) || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InJibGVpaWt5ZXJndHV4cWxkeGZoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTQ5MjAwNjksImV4cCI6MjExMDQ5NjA2OX0.bC_n_ktUry4cZQiSTx32lQZXgrY2CZgO95ASAdzKyVM';

export const supabaseUrl = url ?? '';
export const hasSupabase = !!(url && anon);

export const supabase: SupabaseClient = hasSupabase
  ? createClient(url!, anon!, { auth: { persistSession: true, autoRefreshToken: true } })
  : new Proxy({} as SupabaseClient, {
      get() {
        throw new Error('Supabase is not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env');
      },
    });

const DEVICE_KEY = 'ezetu.device_id';
const USER_STORAGE_KEY = 'ezetu_user';
const ADMIN_LEGACY_EMAIL = 'ekainpujana@gmail.com';

function newUuid(): string {
  return (crypto as Crypto & { randomUUID?: () => string }).randomUUID?.() ??
    `dev-${Math.random().toString(36).slice(2)}-${Date.now().toString(36)}`;
}

export function getDeviceId(): string {
  try {
    const rawUser = localStorage.getItem(USER_STORAGE_KEY);
    if (rawUser) {
      const parsed = JSON.parse(rawUser) as { id?: string; email?: string } | null;
      if (parsed?.id) {
        const userKey = `${DEVICE_KEY}.${parsed.id}`;
        let id = localStorage.getItem(userKey);
        if (!id) {
          const legacy = localStorage.getItem(DEVICE_KEY);
          if (legacy && parsed.email?.trim().toLowerCase() === ADMIN_LEGACY_EMAIL) {
            id = legacy;
          } else {
            id = newUuid();
          }
          localStorage.setItem(userKey, id);
        }
        return id;
      }
    }
    const guestKey = `${DEVICE_KEY}.guest`;
    let guestId = localStorage.getItem(guestKey);
    if (!guestId) {
      guestId = newUuid();
      localStorage.setItem(guestKey, guestId);
    }
    return guestId;
  } catch {
    return `dev-fallback-${Math.random().toString(36).slice(2)}`;
  }
}
