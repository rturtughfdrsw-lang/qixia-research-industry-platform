export const industries = [
  '智能制造', '电子信息', '新能源', '新材料', '生物医药', '人工智能',
] as const

export type Industry = typeof industries[number]

export interface Product {
  id: string
  name: string
  category: string
  description: string
  specifications: Record<string, string>
  usage: string
  image: string
}

export interface TechnicalNeed {
  id: string
  title: string
  field: string
  description: string
  technicalDifficulty: string
  expectedGoal: string
  cooperationModes: string[]
  status: string
}

export interface ProcurementNeed {
  id: string
  productName: string
  category: string
  specifications: string
  quantity: number | null
  unit: string | null
  cycle: string | null
  description: string
  status: string
}

export interface Cooperation {
  willingToCooperate: boolean
  directions: string[]
  modes: string[]
  previousProjects: string[]
  desiredResources: string[]
}

export interface Enterprise {
  id: string
  name: string
  category: string
  industry: Industry
  region: string
  address?: string
  longitude: number
  latitude: number
  introduction: string
  establishedAt?: string
  businessScope?: string
  mainBusiness?: string
  size?: string
  products?: Product[]
  technicalNeeds?: TechnicalNeed[]
  procurementNeeds?: ProcurementNeed[]
  cooperation?: Cooperation
  relatedResources?: { type: string; items: string[] }[]
  dataSource: string
  updatedAt: string
}
