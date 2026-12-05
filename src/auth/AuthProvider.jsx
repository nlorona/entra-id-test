import { useCallback, useMemo, useState } from 'react'
import { AuthContext } from './AuthContext.js'
import * as authService from './authService.js'
import * as msal from './msalService.js'

export function AuthProvider({ children }) {
  const [session, setSession] = useState(
    () => msal.getEntraSession() ?? authService.getStoredSession(),
  )

  const signIn = useCallback(async (credentials) => {
    const next = await authService.signIn(credentials)
    setSession(next)
    return next
  }, [])

  const signInWithMicrosoft = useCallback(() => msal.signInWithMicrosoft(), [])

  const signOut = useCallback(async () => {
    if (session?.provider === msal.ENTRA_PROVIDER) {
      // Redirige a Microsoft y vuelve a /login; la sesión MSAL se limpia allí.
      await msal.signOutMicrosoft()
      return
    }
    await authService.signOut()
    setSession(null)
  }, [session])

  const value = useMemo(
    () => ({
      user: session?.user ?? null,
      claims: session?.claims ?? null,
      provider: session?.provider ?? authService.PROVIDER,
      isAuthenticated: Boolean(session),
      isLoading: false,
      signIn,
      signInWithMicrosoft,
      signOut,
    }),
    [session, signIn, signInWithMicrosoft, signOut],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
