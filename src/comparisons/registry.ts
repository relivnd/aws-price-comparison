import { lazy } from 'react'
import type { ComponentType } from 'react'

export interface ComparisonModule {
  id: string
  title: string
  path: string
  description: string
  component: React.LazyExoticComponent<ComponentType>
}

export const comparisons: ComparisonModule[] = [
  {
    id: 'api-gateway-vs-alb',
    title: 'API Gateway vs ALB',
    path: '/api-gateway-vs-alb',
    description: 'Compare costs between AWS API Gateway (REST & HTTP) and Application Load Balancer',
    component: lazy(() => import('./api-gateway-vs-alb/ApiGatewayVsAlb')),
  },
]
