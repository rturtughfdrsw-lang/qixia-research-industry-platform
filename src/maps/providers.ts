import type { StyleSpecification } from 'maplibre-gl'
import { demoStyle } from '../data/demoMap'
import { sentinelBasemap } from './sentinel'

export interface Basemap {
  id: 'satellite' | 'authorized' | 'sentinel' | 'demo'
  label: string
  style: () => string | StyleSpecification
  attribution?: string
  maptiler?: boolean
  bounds?: [[number, number], [number, number]]
}

// Business pages use only the project-owned style until a licensed source is approved.
export const registryBasemap: Basemap = { id: 'demo', label: '本地模拟底图', style: demoStyle }

const api = 'https://api.maptiler.com'
const mapTilerCredit = '<a href="https://www.maptiler.com/copyright/" target="_blank" rel="noopener">© MapTiler</a>'
const osmCredit = '<a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap</a>'

function satelliteStyle(key: string): StyleSpecification {
  return {
    version: 8,
    name: 'MapTiler Satellite',
    sources: {
      imagery: { type: 'raster', url: `${api}/tiles/satellite-v2/tiles.json?key=${key}`, attribution: mapTilerCredit },
      planet: { type: 'vector', url: `${api}/tiles/v3/tiles.json?key=${key}`, attribution: `${mapTilerCredit} ${osmCredit}` },
    },
    layers: [
      { id: 'satellite', type: 'raster', source: 'imagery', paint: { 'raster-saturation': -.36, 'raster-brightness-max': .8 } },
      {
        id: 'satellite-buildings', type: 'fill-extrusion', source: 'planet', 'source-layer': 'building', minzoom: 14,
        filter: ['!=', ['get', 'hide_3d'], true],
        paint: {
          'fill-extrusion-color': '#8497a4',
          'fill-extrusion-height': ['coalesce', ['get', 'render_height'], 6],
          'fill-extrusion-base': ['coalesce', ['get', 'render_min_height'], 0],
          'fill-extrusion-opacity': .88,
        },
      },
    ],
  }
}

export function getBasemaps(): Basemap[] {
  const options: Basemap[] = []
  const url = import.meta.env.VITE_AUTHORIZED_STYLE_URL?.trim()
  const attribution = import.meta.env.VITE_AUTHORIZED_ATTRIBUTION?.trim()
  if (url && attribution) options.push({ id: 'authorized', label: '授权底图', style: () => url, attribution })

  const key = encodeURIComponent(import.meta.env.VITE_MAPTILER_KEY?.trim() || '')
  if (key) options.push({ id: 'satellite', label: 'MapTiler 卫星影像', maptiler: true, style: () => satelliteStyle(key) })

  options.push(sentinelBasemap)
  options.push({ ...registryBasemap, label: '本地模拟地图' })
  return options
}
