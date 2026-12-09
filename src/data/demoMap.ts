import type { Feature, FeatureCollection, Geometry, LineString, Polygon } from 'geojson'
import type { StyleSpecification } from 'maplibre-gl'
import { enterprises, flagshipId } from './enterprises'

type Point = [number, number]

export const center: Point = [118.91, 32.14]
export const toLngLat = ([x, y]: Point): Point => [center[0] + x * .0106, center[1] + y * .009]
const flagship = enterprises.find(({ id }) => id === flagshipId)!

export const placeLabels = [
  { name: '江北创新园', position: [-2.15, 4.36], kind: 'park' },
  { name: '北岸制造片区', position: [-4.35, 3.75], kind: 'district' },
  { name: '滨江水道', position: [-3.85, 2.20], kind: 'water' },
  { name: '滨江生态廊道', position: [4.42, 4.45], kind: 'water' },
  { name: '临江智造园', position: [.6, 1.45], kind: 'park' },
  { name: '新港产业片区', position: [-3, -.93], kind: 'district' },
  { name: '栖霞科创走廊', position: [2.3, -.05], kind: 'district' },
  { name: '东部装备产业园', position: [5.3, 1.9], kind: 'park' },
  { name: '紫东材料产业园', position: [5.35, -1.8], kind: 'park' },
  { name: '仙林科创片区', position: [1.5, -3.2], kind: 'district' },
  { name: '紫金生态片区', position: [-1.85, -3.2], kind: 'wood' },
] as const

const palette = {
  stone: ['#2c3a3d', '#324144', '#354347', '#303e41', '#3d4748', '#333f46'],
  field: ['#324039', '#39473c', '#2c3d35', '#34463d', '#3e483d', '#293a36', '#394640'],
  forest: ['#243c34', '#2b4038', '#2e453c', '#253a32', '#32463a'],
  roof: ['#516471', '#596a77', '#4a606a', '#616f76', '#58636a', '#637780', '#465560'],
}

const extent: Point[] = [[-28, -20], [28, -20], [28, 20], [-28, 20]]
const boundary: Point[] = [[-6.4, 3.2], [-4.9, 4.9], [-2.5, 5.37], [-.36, 4.93],
  [2.03, 4.86], [4.68, 5.22], [7.04, 3.91], [7.6, 1.9], [7.05, .52], [6.93, -1.98],
  [5.45, -3.42], [3.32, -4.19], [1.12, -4.06], [-.75, -4.48], [-2.79, -4.17],
  [-5.4, -3.43], [-6.1, -1.64], [-5.87, .3], [-6.4, 3.2]]

const industrialParks: [number, number, number, number, number][] = [
  [.55, .7, 1.55, .85, .22], [-2.7, -.3, 1.15, .81, -.17], [2.9, -1.9, 1.18, .8, .08],
  [5.04, .38, 1.1, 1.55, .15], [-2.5, 4.37, 1.37, .55, .15],
]

const riverHeight = (x: number) => 2.2 + .19 * x + .89 * Math.sin((x + 3.6) * .57) + .21 * Math.sin(x * 1.38)
const riverWidth = (x: number) => .68 + .16 * Math.cos(x * .63)
const onLand = ([x, y]: Point, margin = 0) => Math.abs(y - riverHeight(x)) > riverWidth(x) + margin
const hill = (x: number, y: number) => 1.28 * Math.exp(-((x + 1.95) ** 2 / 4.2 + (y + 3.35) ** 2 / 2.5))
  + 1.05 * Math.exp(-((x - 6.6) ** 2 / 3 + (y - 1.6) ** 2 / 2))
  + 1.07 * Math.exp(-((x + 7) ** 2 / 13 + (y - 4.55) ** 2 / 4))
  + 1.12 * Math.exp(-((x - 6.7) ** 2 / 16 + (y + 6.85) ** 2 / 4.4))

function rectangle(x: number, y: number, w: number, h: number, angle = 0): Point[] {
  return ([[-w, -h], [w, -h], [w, h], [-w, h]] as Point[]).map(([dx, dy]) =>
    [x + dx * Math.cos(angle) - dy * Math.sin(angle), y + dx * Math.sin(angle) + dy * Math.cos(angle)])
}

function area(points: Point[], kind: string, properties = {}): Feature<Polygon> {
  return { type: 'Feature', properties: { kind, ...properties },
    geometry: { type: 'Polygon', coordinates: [[...points, points[0]].map(toLngLat)] } }
}

function line(points: Point[], kind: string): Feature<LineString> {
  return { type: 'Feature', properties: { kind }, geometry: { type: 'LineString', coordinates: points.map(toLngLat) } }
}

function collection(features: Feature[]): FeatureCollection<Geometry> {
  return { type: 'FeatureCollection', features }
}

function buildBasemap() {
  let seed = 9241
  const random = () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return seed / 4294967296
  }
  const shade = (colors: string[]) => colors[Math.floor(random() * colors.length)]
  const features: Feature[] = [area(extent, 'land'), area(boundary, 'boundary')]
  const buildings: Feature[] = []
  const siteX = (flagship.longitude - center[0]) / .0106
  const siteY = (flagship.latitude - center[1]) / .009

  for (let x = -22; x < 22; x += .49) {
    for (let y = -16; y < 16; y += .42) {
      const cx = x + (random() - .5) * .24
      const cy = y + (random() - .5) * .24
      const raised = hill(cx, cy) + .12 * Math.cos(cx * 2.6 + cy * 2)
      const urban = Math.cos((cx + cy * .6) * .67) + .63 * Math.cos(cy * 1.65 - cx * .12)
      const colors = raised > .46 ? palette.forest : urban > .15 ? palette.stone : palette.field
      const corners = rectangle(cx, cy, .20 + random() * .11, .15 + random() * .12,
        .14 * Math.sin(cx * .7) + (random() - .5) * .23)
      features.push(area(corners, 'landcover', { color: shade(colors) }))
      if ((raised > .28 || urban < -.5) && random() > .66) {
        features.push(area(rectangle(cx, cy, .07 + random() * .08, .11, -.4), 'landcover', { color: shade(colors) }))
      }
    }
  }

  for (const [cx, cy, w, h, rotation] of industrialParks) {
    features.push(area(rectangle(cx, cy, w, h, rotation), 'park'))
  }

  const settlements: [number, number, number, number, number, number][] = [
    [-8.8, -.7, 3.6, 2.5, .31, .27], [-8.0, 4.6, 3, 1.8, .6, .25], [-5.7, -4.6, 2.3, 2, -.11, .26],
    [-3.9, -.36, 2.9, 1.95, -.18, .24], [-2.3, 4.4, 3.6, 1.6, .26, .28],
    [.65, .38, 2.8, 1.9, .19, .2], [1.5, -4.6, 2.7, 1.9, .31, .25],
    [4.03, -1.55, 2.4, 1.9, -.14, .22], [5.48, 1.22, 2.35, 2.1, .47, .23],
    [5.05, 5.3, 2.66, 1.55, .16, .28], [9.1, 1, 3.5, 3.05, -.11, .26],
    [10, -4.3, 3.5, 2.5, -.29, .3], [-12, -4.2, 3.05, 2.45, -.2, .31],
    [1.6, 7.8, 2.75, 2.45, -.4, .27], [-1.9, -7.9, 3, 2.34, .3, .27],
  ]
  for (const [cx, cy, width, height, angle, step] of settlements) {
    const warp = (x: number, y: number): Point => [
      cx + x * Math.cos(angle) - y * Math.sin(angle) + .09 * Math.sin(y * 2.1 + cx),
      cy + x * Math.sin(angle) + y * Math.cos(angle) + .1 * Math.sin(x * 1.4 + cy) + y * .025 * x,
    ]
    const inDistrict = (x: number, y: number, margin = .09) => {
      const point = warp(x, y)
      return (x / width) ** 2 + (y / height) ** 2 < 1.05 + .16 * Math.sin(x * 2.9 + y * 1.9)
        && onLand(point, margin) && hill(...point) < .78
    }
    for (let x = -width; x < width; x += step) {
      for (let y = -height; y < height; y += step) {
        if (!inDistrict(x, y)) continue
        if (inDistrict(x + step, y, .03)) features.push(line([warp(x, y), warp(x + step / 2, y), warp(x + step, y)], 'street'))
        if (inDistrict(x, y + step, .03)) features.push(line([warp(x, y), warp(x, y + step / 2), warp(x, y + step)], 'street'))
        if (!inDistrict(x + step, y + step) || random() < .06) continue
        const corners = rectangle(x + step / 2, y + step / 2, step * .43, step * .43).map(([u, v]) => warp(u, v))
        features.push(area(corners, 'parcel', { color: shade(palette.stone) }))
        const big = random() < .24
        const count = big ? 1 : 4
        for (let i = 0; i < count; i++) {
          if (!big && random() < .12) continue
          const u = x + step * (big ? .5 : .26 + .47 * (i % 2)) + (random() - .5) * step * .07
          const v = y + step * (big ? .5 : .26 + .47 * Math.floor(i / 2)) + (random() - .5) * step * .07
          const location = warp(u, v)
          const footprint = rectangle(u, v, step * (big ? .35 : .11 + random() * .06),
            step * (big ? .24 + random() * .08 : .079 + random() * .07)).map(([a, b]) => warp(a, b))
          const color = shade(palette.roof)
          const buildingHeight = Math.floor(8 + random() ** 1.7 * 58)
          if (Math.abs(location[0] - siteX) < .15 && Math.abs(location[1] - siteY) < .12) continue
          buildings.push(area(footprint, 'building', { color, height: buildingHeight }))
        }
      }
    }
  }

  for (const [cx, cy, rx, ry] of [[-1.9, -3.3, 2.1, 1.48], [6.5, 1.58, 1.35, 1.1], [-7.2, 4.7, 2.0, 1.3], [7.1, -6.7, 3.2, 1.4]]) {
    for (let ring = 0; ring < 9; ring++) {
      const points: Point[] = Array.from({ length: 101 }, (_, index) => {
        const theta = index / 100 * 2 * Math.PI
        const radius = (1 - ring * .082) * (1 + .125 * Math.sin(theta * 3 + .4) + .075 * Math.cos(theta * 5))
        return [cx + Math.cos(theta) * radius * rx, cy + Math.sin(theta) * radius * ry]
      })
      features.push(line(points, 'contour'))
    }
  }

  const shore = (side: number): Point[] => Array.from({ length: 449 }, (_, i) => {
    const x = -28 + i / 8
    return [x, riverHeight(x) + side * (riverWidth(x) + .045 * Math.sin(x * 6) + .022 * Math.sin(x * 13))]
  })
  const north = shore(1)
  const south = shore(-1)
  features.push(area([...north, ...south.slice().reverse()], 'water'), line(north, 'shore'), line(south, 'shore'))
  const island = [[-4.95, 1.84], [-4.55, 2.02], [-3.93, 2.12], [-3.27, 2.36], [-3.56, 2.43], [-4.18, 2.31], [-4.68, 2.12]] as Point[]
  features.push(area(island, 'island'), line([...island, island[0]], 'shore'))

  const secondary: Point[][] = [
    [[-12, -2.9], [-8.5, -2.6], [-6.5, -1.7], [-4.25, -.56], [-2.4, -.2], [0, .18], [2.15, .53], [4.15, .92], [6.3, 1.9], [10, 2.0]],
    [[-7.3, -6.8], [-5.85, -3.85], [-4.5, -2.9], [-3.3, -2.75], [-2.2, -2.3], [-.8, -1.75], [.78, -1.8], [2.55, -1.47], [5.5, -1.1], [9.1, -1.62]],
    [[-7, 5.43], [-5, 4.23], [-3.41, 3.95], [-1.9, 4.0], [-.08, 4.3], [2.7, 4.48], [5.5, 5.43], [8.4, 5.85]],
    [[-6.0, -5.0], [-5.68, -3.0], [-5.4, -1.35], [-5.83, -.05], [-5.22, 3.24], [-4.6, 5.3], [-4.12, 7.0]],
    [[1.41, -6.9], [.98, -4.53], [1.34, -2.57], [1.95, -1.17], [3.0, .0], [3.9, 1.14], [4.63, 3.24], [5.05, 5.42], [4.72, 7.98]],
    [[6.8, -5.4], [6.04, -3.05], [5.4, -1.4], [5.05, .20], [5.8, 1.8], [7.6, 2.85], [10.2, 3.24]],
    [[-5.9, -.8], [-3.7, .6], [-1.6, 1.42], [.4, 1.37], [2.2, 1.42], [4.02, 1.37]],
  ]
  const trunk: Point[][] = [
    [[-15, -5.5], [-10.8, -3.9], [-8.35, -3.25], [-5.67, -2.26], [-3.1, -1.55], [-.85, -.95], [1.75, -.83], [4.2, -.32], [6.41, .34], [8.7, .63], [12, .15]],
    [[-9.0, 6.62], [-5.63, 5.65], [-2.63, 5.08], [-1.36, 4.21], [-.65, 3.48], [-.3, 2.17], [-.59, .62], [-.75, -1.02], [-.53, -2.46], [.35, -3.75], [2.1, -4.71], [5, -5.16], [8.38, -5.6]],
    [[-14, 6.04], [-10, 6.15], [-5.9, 5.85], [-2.46, 5.86], [1.66, 5.43], [5.67, 6.32], [8.55, 6.47], [12, 5.8]],
  ]
  for (const points of secondary) features.push(line(smooth(points), 'arterial'))
  for (const points of trunk) features.push(line(smooth(points), 'trunk'))
  buildings.push(area(rectangle(siteX + .021, siteY + .011, .087, .047, .2),
    'building', { color: '#6c8192', height: 23, enterprise: flagshipId }))
  return { shapes: collection(features), buildings: collection(buildings) }
}

function smooth(points: Point[]): Point[] {
  const result: Point[] = [points[0]]
  for (let i = 1; i < points.length - 1; i++) {
    const a = points[i - 1], b = points[i], c = points[i + 1]
    const start: Point = [b[0] * .83 + a[0] * .17, b[1] * .83 + a[1] * .17]
    const end: Point = [b[0] * .83 + c[0] * .17, b[1] * .83 + c[1] * .17]
    for (let t = 0; t <= 1; t += .125) {
      const mt = 1 - t
      result.push([mt * mt * start[0] + 2 * mt * t * b[0] + t * t * end[0],
        mt * mt * start[1] + 2 * mt * t * b[1] + t * t * end[1]])
    }
  }
  result.push(points[points.length - 1])
  return result
}

let basemap: ReturnType<typeof buildBasemap> | undefined
const kind = (id: string): ['==', ['get', string], string] => ['==', ['get', 'kind'], id]

export function demoStyle(): StyleSpecification {
  basemap ??= buildBasemap()
  return {
    version: 8, name: '栖霞产业示范区 · 本地模拟',
    light: { anchor: 'viewport', position: [1.45, 210, 50], intensity: .4, color: '#dceeff' },
    sources: {
      landscape: { type: 'geojson', data: basemap.shapes },
      structures: { type: 'geojson', data: basemap.buildings },
    },
    layers: [
      { id: 'background', type: 'background', paint: { 'background-color': '#253334' } },
      { id: 'land', type: 'fill', source: 'landscape', filter: kind('land'), paint: { 'fill-color': '#293634' } },
      { id: 'landcover', type: 'fill', source: 'landscape', filter: kind('landcover'),
        paint: { 'fill-color': ['get', 'color'], 'fill-opacity': .67, 'fill-antialias': false } },
      { id: 'park', type: 'fill', source: 'landscape', filter: kind('park'),
        paint: { 'fill-color': '#548183', 'fill-opacity': .19, 'fill-outline-color': '#58797b' } },
      { id: 'parcels', type: 'fill', source: 'landscape', filter: kind('parcel'), paint: { 'fill-color': ['get', 'color'], 'fill-opacity': .74 } },
      { id: 'contours', type: 'line', source: 'landscape', filter: kind('contour'),
        paint: { 'line-color': '#6d8061', 'line-width': .65, 'line-opacity': .28 } },
      { id: 'water', type: 'fill', source: 'landscape', filter: kind('water'), paint: { 'fill-color': '#183347' } },
      { id: 'island', type: 'fill', source: 'landscape', filter: kind('island'), paint: { 'fill-color': '#354941' } },
      { id: 'shore', type: 'line', source: 'landscape', filter: kind('shore'),
        paint: { 'line-color': '#557782', 'line-width': 1, 'line-opacity': .52 } },
      { id: 'streets', type: 'line', source: 'landscape', filter: kind('street'), minzoom: 10.5,
        paint: { 'line-color': '#718086', 'line-opacity': .48, 'line-width': ['interpolate', ['linear'], ['zoom'], 11, .3, 13, 1, 16, 2.8] } },
      { id: 'footprints', type: 'fill', source: 'structures', minzoom: 11.6,
        paint: { 'fill-color': ['get', 'color'], 'fill-opacity': ['interpolate', ['linear'], ['zoom'], 11.6, .22, 13.1, .64, 16, .85] } },
      { id: 'arterial', type: 'line', source: 'landscape', filter: kind('arterial'), layout: { 'line-join': 'round' },
        paint: { 'line-color': '#839092', 'line-opacity': .68, 'line-width': ['interpolate', ['linear'], ['zoom'], 10, .45, 13, 1.45, 16, 6] } },
      { id: 'trunk-outline', type: 'line', source: 'landscape', filter: kind('trunk'), layout: { 'line-join': 'round' },
        paint: { 'line-color': '#263139', 'line-width': ['interpolate', ['linear'], ['zoom'], 11, 1.7, 13, 3.4, 16, 10] } },
      { id: 'trunk-road', type: 'line', source: 'landscape', filter: kind('trunk'), layout: { 'line-join': 'round' },
        paint: { 'line-color': '#b7ac85', 'line-opacity': .78, 'line-width': ['interpolate', ['linear'], ['zoom'], 11, .7, 13, 1.9, 16, 6.9] } },
      { id: 'district-fill', type: 'fill', source: 'landscape', filter: kind('boundary'),
        paint: { 'fill-color': '#3063a2', 'fill-opacity': .10 } },
      { id: 'district-border', type: 'line', source: 'landscape', filter: kind('boundary'),
        paint: { 'line-color': '#8fb8df', 'line-width': 1.1, 'line-opacity': .68, 'line-dasharray': [4, 4] } },
      { id: 'buildings-3d', type: 'fill-extrusion', source: 'structures', minzoom: 13.6,
        paint: { 'fill-extrusion-color': ['get', 'color'], 'fill-extrusion-height': ['get', 'height'], 'fill-extrusion-opacity': .96 } },
    ],
  }
}
