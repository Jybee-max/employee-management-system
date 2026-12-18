import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { getSession, signIn, signOut, type Session } from '@/utils/auth'
import { supabaseRest } from '@/utils/supabaseRest'

interface AuthState {
    session: Session | null
    email: string
    isAdmin: boolean
    loading: boolean
    login: (email: string, password: string) => Promise<boolean>
    logout: () => Promise<void>
}

const AuthContext = createContext<AuthState | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
    const [session, setSession] = useState<Session | null>(() => getSession())
    const [isAdmin, setIsAdmin] = useState(false)
    const [loading, setLoading] = useState(() => getSession() !== null)

    // Ask the database (not the browser) whether this user is an admin.
    useEffect(() => {
        if (!session) { setIsAdmin(false); setLoading(false); return }
        let active = true
        setLoading(true)
        supabaseRest<boolean>('rpc/is_admin', { method: 'POST', body: '{}' }).then(({ ok, data }) => {
            if (!active) return
            setIsAdmin(ok && data === true)
            if (!getSession()) setSession(null) // token expired and could not be refreshed
            setLoading(false)
        })
        return () => { active = false }
    }, [session])

    const value = useMemo<AuthState>(() => ({
        session,
        email: session?.email ?? '',
        isAdmin,
        loading,
        login: async (email, password) => {
            const next = await signIn(email, password)
            if (!next) return false
            setSession(next)
            return true
        },
        logout: async () => {
            await signOut()
            setSession(null)
        },
    }), [session, isAdmin, loading])

    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthState {
    const ctx = useContext(AuthContext)
    if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>')
    return ctx
}
