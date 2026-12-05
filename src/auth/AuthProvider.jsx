import { useCallback, useMemo, useState } from 'react'
import { AuthContext } from './AuthContext.js'
import * as authService from './authService.js'

export function AuthProvider({ children }) {
  const [session, setSession] = useState(() => authService.getStoredSession())

  const signIn = useCallback(async (credentials) => {
    const next = await authService.signIn(credentials)
    setSession(next)
    return next
  }, [])

  const signOut = useCallback(async () => {
    await authService.signOut()
    setSession(null)
  }, [])

  const value = useMemo(
    () => ({
      user: session?.user ?? null,
      claims: session?.claims ?? null,
      provider: session?.provider ?? authService.PROVIDER,
      isAuthenticated: Boolean(session),
      isLoading: false,
      signIn,
      signOut,
    }),
    [session, signIn, signOut],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
