import type { FillExtrusionLayerSpecification, GeoJSONSourceSpecification } from 'maplibre-gl'

export const buildingSource: GeoJSONSourceSpecification = {
  type: 'geojson',
  data: import.meta.env.BASE_URL + 'maps/qixia-buildings.geojson',
  attribution: '<a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap contributors</a>',
}

export const buildingLayer: FillExtrusionLayerSpecification = {
  id: 'osm-buildings-3d',
  type: 'fill-extrusion',
  source: 'osm-buildings',
  minzoom: 13.5,
  paint: {
    'fill-extrusion-color': '#a4b9bb',
    // The extracted ways have footprints only. This height illustrates the outlines.
    'fill-extrusion-height': 8,
    'fill-extrusion-base': 0,
    'fill-extrusion-opacity': 0.8,
  },
}
