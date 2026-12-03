// Extent and offset are local layout units. Omitting extent exposes the whole host.
export interface OpenReading {
  extent?: number;
  offset: number;
  waypointId?: string;
}
export interface SurfaceExposure {
  furled: boolean;
  open: OpenReading;
}
export const fullReading: SurfaceExposure = { furled: false, open: { offset: 0 } };
export const maximumExtent = 1_000_000;
export function validExposure(value: unknown): value is SurfaceExposure {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const r = value as SurfaceExposure, o = r.open;
  return Object.keys(r).every(k => k === 'furled' || k === 'open') &&
    typeof r.furled === 'boolean' && !!o && typeof o === 'object' && !Array.isArray(o) &&
    Object.keys(o).every(k => ['extent','offset','waypointId'].includes(k)) &&
    Number.isFinite(o.offset) && o.offset >= 0 && o.offset <= maximumExtent &&
    (o.extent === undefined || (Number.isFinite(o.extent) && o.extent > 0 && o.extent <= maximumExtent)) &&
    (o.waypointId === undefined || (typeof o.waypointId === 'string' && o.waypointId.length > 0 && o.waypointId.length <= 1024));
}
export function exposeTo(extent: number, capacity: number, previous: OpenReading): SurfaceExposure {
  if (extent <= 0) return { furled: true, open: previous };
  if (extent >= capacity) return { furled: false, open: { offset: previous.offset } };
  return { furled: false, open: { ...previous, extent: Math.min(maximumExtent, extent) } };
}
