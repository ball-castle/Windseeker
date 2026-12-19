// Terrain, architecture and contacts share the same grid. Articulated
// characters are authored in metres and scaled once at the root.
export const METRES_PER_UNIT = 1.09
export const UNIT = 1 / METRES_PER_UNIT
export const metres = (distance: number) => Math.round(distance * METRES_PER_UNIT)
export const WALK_SPEED = 3.34
export const RUN_SPEED = 8.18
export const TOWER_TAPER = 0.923
