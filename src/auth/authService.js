// Adaptador de autenticación local (mock). Mantiene un contrato simple
// (signIn / signOut / getStoredSession) para poder reemplazarlo por MSAL / Entra ID.

const STORAGE_KEY = 'entra_id_test_session'
const SESSION_TTL_SECONDS = 60 * 60
const env = import.meta.env
const TENANT_ID = env.VITE_AUTH_TENANT_ID
const ORGANIZATION = env.VITE_AUTH_ORGANIZATION || 'Organización'
export const PROVIDER = 'mock-local'

export const DEMO_PASSWORD = env.VITE_AUTH_DEMO_PASSWORD

if (!TENANT_ID || !DEMO_PASSWORD) {
  console.warn(
    'Faltan variables de entorno (VITE_AUTH_TENANT_ID / VITE_AUTH_DEMO_PASSWORD). Copia .env.example a .env.',
  )
}

export const DEMO_ACCOUNTS = [
  {
    id: '00000000-0000-0000-0000-000000000001',
    name: 'Admin Demo',
    email: 'admin@demo.local',
    jobTitle: 'Administrador de plataforma',
    department: 'Tecnología',
    organization: ORGANIZATION,
    roles: ['leader'],
  },
  {
    id: '00000000-0000-0000-0000-000000000002',
    name: 'Ana García',
    email: 'ana.garcia@demo.local',
    jobTitle: 'Analista de producto',
    department: 'Producto',
    organization: ORGANIZATION,
    roles: ['developer'],
  },
]

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

function nameFromEmail(email) {
  return email
    .split('@')[0]
    .split(/[._-]+/)
    .filter(Boolean)
    .map((p) => p.charAt(0).toUpperCase() + p.slice(1))
    .join(' ')
}

function buildSession(profile) {
  const now = Math.floor(Date.now() / 1000)
  const user = { ...profile }
  const claims = {
    ver: '2.0',
    iss: `https://login.microsoftonline.com/${TENANT_ID}/v2.0`,
    sub: `sub-${profile.id}`,
    oid: profile.id,
    tid: TENANT_ID,
    name: profile.name,
    preferred_username: profile.email,
    email: profile.email,
    roles: profile.roles,
    iat: now,
    auth_time: now,
    exp: now + SESSION_TTL_SECONDS,
  }
  return { provider: PROVIDER, user, claims }
}

function persist(session) {
  sessionStorage.setItem(STORAGE_KEY, JSON.stringify(session))
}

export function getStoredSession() {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const session = JSON.parse(raw)
    if (!session?.claims?.exp || session.claims.exp * 1000 < Date.now()) {
      sessionStorage.removeItem(STORAGE_KEY)
      return null
    }
    return session
  } catch {
    sessionStorage.removeItem(STORAGE_KEY)
    return null
  }
}

export async function signIn({ email, password }) {
  await delay(350)
  const mail = (email ?? '').trim().toLowerCase()

  if (!mail || !password) {
    throw new Error('Ingresa tu correo y contraseña.')
  }
  if (!EMAIL_RE.test(mail)) {
    throw new Error('El correo electrónico no tiene un formato válido.')
  }

  const demo = DEMO_ACCOUNTS.find((a) => a.email === mail)
  let profile
  if (demo) {
    if (password !== DEMO_PASSWORD) {
      throw new Error('Credenciales incorrectas.')
    }
    profile = demo
  } else {
    if (password.length < 6) {
      throw new Error('La contraseña debe tener al menos 6 caracteres.')
    }
    profile = {
      id: crypto.randomUUID(),
      name: nameFromEmail(mail) || 'Usuario',
      email: mail,
      jobTitle: 'Colaborador',
      department: 'General',
      organization: ORGANIZATION,
      roles: ['developer'],
    }
  }

  const session = buildSession(profile)
  persist(session)
  return session
}

export async function signOut() {
  sessionStorage.removeItem(STORAGE_KEY)
}
