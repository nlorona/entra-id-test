export const ROLES = { LEADER: 'leader', DEVELOPER: 'developer' }

export const hasRole = (roles, role) =>
  (roles ?? []).some((r) => String(r).toLowerCase() === role)
