import { PublicClientApplication } from '@azure/msal-browser'

const env = import.meta.env
const GUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

const tenantId = env.VITE_AUTH_TENANT_ID
const clientId = env.VITE_AUTH_CLIENT_ID
const redirectUri = env.VITE_AUTH_REDIRECT_URI || `${window.location.origin}/login`

export const ENTRA_PROVIDER = 'entra-id'
export const SCOPES = ['openid', 'profile', 'email']

export const isEntraConfigured =
  GUID_RE.test(tenantId ?? '') &&
  GUID_RE.test(clientId ?? '') &&
  clientId !== '00000000-0000-0000-0000-000000000000'

let msalInstance = null
if (isEntraConfigured) {
  msalInstance = new PublicClientApplication({
    auth: {
      clientId,
      authority: `https://login.microsoftonline.com/${tenantId}`,
      redirectUri,
      postLogoutRedirectUri: redirectUri,
    },
    cache: { cacheLocation: 'sessionStorage' },
  })
}

// Debe completarse antes de montar la app para procesar el retorno del redirect.
export async function initMsal() {
  if (!msalInstance) return
  await msalInstance.initialize()
  try {
    const result = await msalInstance.handleRedirectPromise()
    if (result?.account) {
      msalInstance.setActiveAccount(result.account)
    } else if (!msalInstance.getActiveAccount()) {
      const [first] = msalInstance.getAllAccounts()
      if (first) msalInstance.setActiveAccount(first)
    }
  } catch (err) {
    console.error('Error procesando el login de Microsoft:', err)
    sessionStorage.setItem('entra_login_error', err.message ?? 'Error de autenticación')
  }
}

export function consumeEntraError() {
  const msg = sessionStorage.getItem('entra_login_error')
  if (msg) sessionStorage.removeItem('entra_login_error')
  return msg
}

export function getEntraSession() {
  const account = msalInstance?.getActiveAccount()
  if (!account) return null
  const claims = account.idTokenClaims ?? {}
  const roles = claims.roles ?? []
  return {
    provider: ENTRA_PROVIDER,
    user: {
      id: claims.oid ?? account.localAccountId,
      name: account.name || claims.name || account.username,
      email: account.username,
      jobTitle: '—',
      department: '—',
      organization: account.tenantId ?? tenantId,
      roles,
    },
    claims: {
      ...claims,
      oid: claims.oid ?? account.localAccountId,
      tid: claims.tid ?? account.tenantId,
    },
  }
}

export async function signInWithMicrosoft() {
  if (!msalInstance) throw new Error('Entra ID no está configurado (revisa .env).')
  await msalInstance.loginRedirect({ scopes: SCOPES })
}

export async function signOutMicrosoft() {
  if (!msalInstance) return
  await msalInstance.logoutRedirect({ account: msalInstance.getActiveAccount() })
}
