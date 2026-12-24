export type RecordStatus = 'active' | 'inactive'
export type ParticipantRole = 'participant' | 'admin'
export type AllocationType = 'individual' | 'group'
export type AllocationStatus = 'assigned' | 'in-progress' | 'completed' | 'available'

export interface BusinessRecord { id: string; name: string; status: RecordStatus; description?: string }
export interface DepartmentRecord { id: string; businessId: string; name: string; status: RecordStatus; description?: string }
export interface InvitationCodeRecord {
  id: string; code: string; businessId: string; departmentId: string
  usageLimit: number | null; usageCount: number; expiryDate: string | null
  status: RecordStatus; createdAt: string; description?: string; revokedAt?: string | null
}
export interface ParticipantRecord {
  id: string; fullName: string; email: string; businessId: string | null; departmentId: string | null
  invitationCodeId: string | null; invitationCode: string | null; role: ParticipantRole
  registrationDate: string; accountStatus: RecordStatus; emailVerified: boolean
  createdAt: string; updatedAt: string
}
export interface AuthSession { participantId: string; role: ParticipantRole; authenticated: boolean; loginTimestamp: string }
export interface JuzukAllocation {
  id: string; allocationType: AllocationType; participantId: string | null; businessId: string; departmentId: string
  juzukNumber: number; status: AllocationStatus; claimedByParticipantId: string | null
  assignedDate: string | null; completedDate: string | null; createdAt: string; updatedAt: string
}
export interface ReadingLog {
  id: string; participantId: string; allocationId: string; juzukNumber: number; allocationType: AllocationType
  completionDate: string; selfVerified: true; createdAt: string
  correctionReason?: string; originalCompletionDate?: string; correctedByAdminId?: string; correctedAt?: string
}
export interface ProgrammeConfig {
  name: string; tagline?: string; description?: string; status: 'upcoming' | 'active' | 'completed'
  startDate: string | null; endDate: string | null; registrationOpensAt?: string | null; registrationClosesAt?: string | null
  registrationEnabled?: boolean; individualAllocationEnabled?: boolean; groupAllocationEnabled?: boolean
  selfVerificationText?: string; leaderboardVisibility?: { overall: boolean; business: boolean; department: boolean; individual: boolean }
}
export interface FAQRecord { id:string; question:string; answer:string; active:boolean; order:number }
export interface AdminActivity {
  id:string; adminId:string; adminName:string; actionType:string; targetId:string; timestamp:string
  description:string; reason?:string; before?:unknown; after?:unknown
}
export interface AdminConfig { registrationEnabled:boolean; faqs:FAQRecord[] }
export interface LeaderboardSettings { overall:boolean; business:boolean; department:boolean; individual:boolean }
export const DEFAULT_LEADERBOARD_SETTINGS:LeaderboardSettings = { overall:true,business:true,department:true,individual:true }

export const STORAGE_KEYS = {
  participants: 'tadarus_participants', businesses: 'tadarus_businesses',
  departments: 'tadarus_departments', codes: 'tadarus_invitation_codes',
  session: 'tadarus_session', lastRegistration: 'tadarus_last_registration_id',
  allocations: 'tadarus_allocations', readingLogs: 'tadarus_reading_logs', programme: 'tadarus_programme_config',
  adminActivity:'tadarus_admin_activity', adminConfig:'tadarus_admin_config', leaderboard:'tadarus_leaderboard_settings',
} as const
