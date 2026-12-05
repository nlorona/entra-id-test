export default function LeaderSection() {
  return (
    <section className="rounded-2xl border border-amber-300 bg-amber-50 p-6 shadow-sm dark:border-amber-500/40 dark:bg-amber-500/10">
      <div className="mb-2 flex items-center gap-2">
        <h2 className="text-lg font-semibold">Sección de liderazgo</h2>
        <span className="rounded-full bg-amber-200 px-2.5 py-0.5 text-xs font-medium text-amber-800 dark:bg-amber-500/30 dark:text-amber-200">
          Solo leader
        </span>
      </div>
      <p className="text-sm">
        Este contenido solo puede verlo un usuario con el perfil leader.
      </p>
    </section>
  )
}
