const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL as string | undefined
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined
const STORAGE_KEY = 'ems-session'

export interface Session {
    access_token: string
    refresh_token: string
    expires_at: number // unix seconds
    email: string
}

const save = (s: Session) => sessionStorage.setItem(STORAGE_KEY, JSON.stringify(s))

export function getSession(): Session | null {
    try {
        const raw = sessionStorage.getItem(STORAGE_KEY)
        return raw ? (JSON.parse(raw) as Session) : null
    } catch {
        return null
    }
}

export const clearSession = () => sessionStorage.removeItem(STORAGE_KEY)

async function tokenRequest(grant: 'password' | 'refresh_token', body: object): Promise<Session | null> {
    if (!SUPABASE_URL || !SUPABASE_ANON_KEY) return null
    try {
        const res = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=${grant}`, {
            method: 'POST',
            headers: { apikey: SUPABASE_ANON_KEY, 'Content-Type': 'application/json' },
            body: JSON.stringify(body),
        })
        if (!res.ok) return null
        const d = await res.json()
        return {
            access_token: d.access_token,
            refresh_token: d.refresh_token,
            expires_at: Math.floor(Date.now() / 1000) + Number(d.expires_in ?? 3600),
            email: String(d.user?.email ?? ''),
        }
    } catch {
        return null
    }
}

export async function signIn(email: string, password: string): Promise<Session | null> {
    const session = await tokenRequest('password', { email: email.trim(), password })
    if (session) save(session)
    return session
}

export async function signOut(): Promise<void> {
    const s = getSession()
    clearSession()
    if (!s || !SUPABASE_URL || !SUPABASE_ANON_KEY) return
    try {
        await fetch(`${SUPABASE_URL}/auth/v1/logout`, {
            method: 'POST',
            headers: { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${s.access_token}` },
        })
    } catch {
        /* session already cleared locally */
    }
}

let refreshing: Promise<string | null> | null = null

/** Returns a valid access token, refreshing it when it is about to expire. */
export async function getAccessToken(): Promise<string | null> {
    const s = getSession()
    if (!s) return null
    if (s.expires_at - 30 > Math.floor(Date.now() / 1000)) return s.access_token
    refreshing ??= tokenRequest('refresh_token', { refresh_token: s.refresh_token })
        .then((next) => {
            if (!next) {
                clearSession()
                return null
            }
            save(next)
            return next.access_token
        })
        .finally(() => { refreshing = null })
    return refreshing
}
