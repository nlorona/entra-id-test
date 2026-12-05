import { useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext.js'
import ClaimsInspector from '../components/ClaimsInspector.jsx'
import LeaderSection from '../components/LeaderSection.jsx'
import { hasRole, ROLES } from '../auth/roles.js'

const card =
  'rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900'

function initials(name) {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('')
}

function Field({ label, value, mono }) {
  return (
    <div>
      <dt className="text-xs uppercase tracking-wide text-slate-500">{label}</dt>
      <dd className={`mt-0.5 break-all text-sm ${mono ? 'font-mono text-xs' : ''}`}>
        {value}
      </dd>
    </div>
  )
}

export default function ProfilePage() {
  const { user, claims, provider, signOut } = useAuth()
  const navigate = useNavigate()

  async function handleSignOut() {
    await signOut() // con Entra ID redirige a Microsoft y vuelve a /login
    navigate('/login', { replace: true })
  }

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-10 border-b border-slate-200 bg-white/80 backdrop-blur dark:border-slate-800 dark:bg-slate-900/80">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-3">
            <span className="font-semibold">Entra ID Test</span>
            <span className="hidden rounded-full bg-slate-100 px-2.5 py-0.5 text-xs text-slate-600 sm:inline dark:bg-slate-800 dark:text-slate-300">
              Proveedor: {provider}
            </span>
          </div>
          <button
            type="button"
            onClick={handleSignOut}
            className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white shadow transition hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-500/50"
          >
            Cerrar sesión
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-6 px-4 py-8">
        <section className={`${card} flex items-center gap-5`}>
          <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full bg-blue-600 text-2xl font-semibold text-white">
            {initials(user.name)}
          </div>
          <div className="min-w-0">
            <h1 className="truncate text-2xl font-semibold">{user.name}</h1>
            <p className="truncate text-sm text-slate-500 dark:text-slate-400">
              {user.email}
            </p>
            <p className="mt-1 text-sm">
              {user.jobTitle} · {user.department}
            </p>
            <span className="mt-2 inline-block rounded-full bg-green-100 px-2.5 py-0.5 text-xs font-medium text-green-700 dark:bg-green-500/20 dark:text-green-300">
              Sesión activa
            </span>
          </div>
        </section>

        <section className={card}>
          <h2 className="mb-4 text-lg font-semibold">Detalles de la cuenta</h2>
          <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <Field label="Nombre" value={user.name} />
            <Field label="Correo" value={user.email} />
            <Field label="Roles" value={(user.roles ?? []).join(', ') || '—'} />
            <Field label="Puesto" value={user.jobTitle} />
            <Field label="Departamento" value={user.department} />
            <Field label="Organización" value={user.organization} />
            <Field label="Object ID (oid)" value={claims.oid} mono />
            <Field label="Tenant ID (tid)" value={claims.tid} mono />
            <Field
              label="Sesión expira"
              value={new Date(claims.exp * 1000).toLocaleString('es')}
            />
          </dl>
        </section>

        {hasRole(user.roles, ROLES.LEADER) && <LeaderSection />}

        <section className={card}>
          <h2 className="mb-4 text-lg font-semibold">Sesión y claims</h2>
          <ClaimsInspector claims={claims} provider={provider} />
        </section>
      </main>
    </div>
  )
}
