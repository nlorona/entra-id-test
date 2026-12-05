import { useState } from 'react'

const DESCRIPTIONS = {
  ver: 'Versión del token',
  iss: 'Emisor del token',
  sub: 'Identificador del sujeto',
  oid: 'Object ID del usuario',
  tid: 'Tenant ID',
  name: 'Nombre para mostrar',
  preferred_username: 'Nombre de usuario preferido',
  email: 'Correo electrónico',
  roles: 'Roles asignados',
  iat: 'Emitido el',
  auth_time: 'Autenticado el',
  exp: 'Expira el',
}

const TIME_CLAIMS = new Set(['iat', 'auth_time', 'exp'])

function formatValue(key, value) {
  if (TIME_CLAIMS.has(key) && typeof value === 'number') {
    return `${new Date(value * 1000).toLocaleString('es')} (${value})`
  }
  if (Array.isArray(value)) return value.join(', ')
  return String(value)
}

export default function ClaimsInspector({ claims, provider }) {
  const [view, setView] = useState('table')
  const [copied, setCopied] = useState(false)
  const json = JSON.stringify({ provider, claims }, null, 2)

  async function copy() {
    try {
      await navigator.clipboard.writeText(json)
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    } catch {
      setCopied(false)
    }
  }

  const tab = (id, label) => (
    <button
      type="button"
      onClick={() => setView(id)}
      className={`rounded-md px-3 py-1.5 text-sm font-medium transition ${
        view === id
          ? 'bg-blue-600 text-white'
          : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
      }`}
    >
      {label}
    </button>
  )

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex gap-1">
          {tab('table', 'Tabla de claims')}
          {tab('json', 'JSON crudo')}
        </div>
        <button
          type="button"
          onClick={copy}
          className="rounded-md border border-slate-300 px-3 py-1.5 text-sm transition hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800"
        >
          {copied ? 'Copiado' : 'Copiar JSON'}
        </button>
      </div>

      {view === 'table' ? (
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="text-xs uppercase text-slate-500">
              <tr>
                <th className="py-2 pr-4">Claim</th>
                <th className="py-2 pr-4">Descripción</th>
                <th className="py-2">Valor</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {Object.entries(claims).map(([k, v]) => (
                <tr key={k}>
                  <td className="py-2 pr-4 font-mono text-xs">{k}</td>
                  <td className="py-2 pr-4 text-slate-500 dark:text-slate-400">
                    {DESCRIPTIONS[k] ?? '—'}
                  </td>
                  <td className="break-all py-2">{formatValue(k, v)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <pre className="mt-4 overflow-x-auto rounded-lg bg-slate-900 p-4 text-xs text-slate-100">
          {json}
        </pre>
      )}
    </div>
  )
}
