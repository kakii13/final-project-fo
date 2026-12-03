import type { FacultyRecord, PortfolioRecord } from './firebase'

export type Role = 'admin' | 'faculty'
export type Status = 'Submitted' | 'Pending' | 'Incomplete'
export type Faculty = FacultyRecord
export type PortfolioFile = PortfolioRecord
export type PortfolioReviewStatus = NonNullable<PortfolioFile['reviewStatus']>
export type UserSession = {
  role: Role
  facultyId?: string
  name: string
  email?: string
  rank?: string
  department?: string
}
