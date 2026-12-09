import type { Basemap } from './providers'
import { buildingLayer, buildingSource } from './buildings'

// Corners of the EPSG:3857 crop, expressed as WGS84 longitude and latitude.
const west = 118.68
const east = 119.14
const south = 31.99
const north = 32.29

export const sentinelBasemap: Basemap = {
  id: 'sentinel',
  label: 'Sentinel-2 卫星影像',
  attribution: 'Contains modified Copernicus Sentinel data 2024',
  bounds: [[west, south], [east, north]],
  style: () => ({
    version: 8,
    name: '栖霞及周边 · Sentinel-2A · 2024-10-02',
    sources: {
      'osm-buildings': buildingSource,
      imagery: {
        type: 'image',
        url: import.meta.env.BASE_URL + 'maps/qixia-sentinel2-20241002.webp',
        coordinates: [[west, north], [east, north], [east, south], [west, south]],
      },
    },
    layers: [
      { id: 'background', type: 'background', paint: { 'background-color': '#172735' } },
      { id: 'sentinel-true-color', type: 'raster', source: 'imagery',
        paint: { 'raster-fade-duration': 0, 'raster-saturation': -0.12 } },
      buildingLayer,
    ],
  }),
}
