import type { Enterprise, Industry } from '../types/enterprise'

/** Geographic coordinates are WGS84 longitude, latitude in decimal degrees. */
export interface MapNode {
  id: string
  name: string
  coordinates: [number, number]
  color: string
  featured: boolean
}

export const industryColors: Record<Industry, string> = {
  智能制造: '#50aaff',
  电子信息: '#4fc9bf',
  新能源: '#8ac56d',
  新材料: '#e0a36c',
  生物医药: '#ce95d9',
  人工智能: '#9f9afa',
}

export function toEnterpriseNode(enterprise: Enterprise, featured = false): MapNode {
  return {
    id: enterprise.id,
    name: enterprise.name,
    coordinates: [enterprise.longitude, enterprise.latitude],
    color: industryColors[enterprise.industry],
    featured,
  }
}
