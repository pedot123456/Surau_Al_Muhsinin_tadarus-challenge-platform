import type { BusinessRecord, DepartmentRecord, InvitationCodeRecord, ParticipantRecord } from './model'

export const seedBusinesses: BusinessRecord[] = [
  { id: 'business-downstream', name: 'Downstream', status: 'active' },
  { id: 'business-upstream', name: 'Upstream', status: 'active' },
  { id: 'business-gas', name: 'Gas', status: 'active' },
  { id: 'business-maritime', name: 'Maritime', status: 'active' },
  { id: 'business-demo-inactive', name: 'Demo Inactive Business', status: 'inactive' },
]

export const seedDepartments: DepartmentRecord[] = [
  ...[
    ['downstream', 'Operations'], ['downstream', 'Technology'], ['downstream', 'Department A'],
    ['upstream', 'Exploration'], ['upstream', 'Development'], ['upstream', 'Department A'],
    ['gas', 'Operations'], ['gas', 'Commercial'], ['gas', 'Department A'],
    ['maritime', 'Operations'], ['maritime', 'Technical'], ['maritime', 'Department A'],
  ].map(([business, name], index) => ({ id: `department-${business}-${index}`, businessId: `business-${business}`, name, status: 'active' as const })),
  { id: 'department-demo-inactive-business', businessId: 'business-demo-inactive', name: 'Operations', status: 'active' },
  { id: 'department-demo-inactive', businessId: 'business-gas', name: 'Demo Inactive Department', status: 'inactive' },
]

const now = new Date().toISOString()
const codeRows: Array<[string, string, string, number | null, number, string | null, 'active' | 'inactive']> = [
  ['DOWN26-OPS','business-downstream','department-downstream-0',100,1,null,'active'],
  ['DOWN26-TECH','business-downstream','department-downstream-1',100,0,null,'active'],
  ['DOWN26-A','business-downstream','department-downstream-2',100,0,null,'active'],
  ['UP26-EXP','business-upstream','department-upstream-3',100,0,null,'active'],
  ['UP26-DEV','business-upstream','department-upstream-4',100,0,null,'active'],
  ['UP26-A','business-upstream','department-upstream-5',100,0,null,'active'],
  ['GAS26-OPS','business-gas','department-gas-6',100,0,null,'active'],
  ['GAS26-COM','business-gas','department-gas-7',100,0,null,'active'],
  ['GAS26-A','business-gas','department-gas-8',100,0,null,'active'],
  ['MAR26-OPS','business-maritime','department-maritime-9',100,0,null,'active'],
  ['MAR26-TECH','business-maritime','department-maritime-10',100,0,null,'active'],
  ['MAR26-A','business-maritime','department-maritime-11',100,0,null,'active'],
  ['EXPIRED26-OPS','business-downstream','department-downstream-0',100,0,'2020-01-01T00:00:00.000Z','active'],
  ['FULL26-OPS','business-downstream','department-downstream-0',1,1,null,'active'],
  ['INACTIVE26-OPS','business-downstream','department-downstream-0',100,0,null,'inactive'],
  ['INACTIVE-BUSINESS26','business-demo-inactive','department-demo-inactive-business',100,0,null,'active'],
  ['INACTIVE-DEPT26','business-gas','department-demo-inactive',100,0,null,'active'],
]

export const seedInvitationCodes: InvitationCodeRecord[] = codeRows.map(([code,businessId,departmentId,usageLimit,usageCount,expiryDate,status], index) => ({ id: `invite-${index + 1}`, code, businessId, departmentId, usageLimit, usageCount, expiryDate, status, createdAt: now }))

export const seedParticipants: ParticipantRecord[] = [
  { id: 'participant-ahmad-demo', fullName: 'Ahmad Demo', email: 'ahmad@demo.test', businessId: 'business-downstream', departmentId: 'department-downstream-0', invitationCodeId: 'invite-1', invitationCode: 'DOWN26-OPS', role: 'participant', registrationDate: now, accountStatus: 'active', emailVerified: true, createdAt: now, updatedAt: now },
  { id: 'admin-demo', fullName: 'Demo Administrator', email: 'admin@demo.test', businessId: null, departmentId: null, invitationCodeId: null, invitationCode: null, role: 'admin', registrationDate: now, accountStatus: 'active', emailVerified: true, createdAt: now, updatedAt: now },
  { id: 'participant-inactive-demo', fullName: 'Inactive Demo Account', email: 'inactive@demo.test', businessId: 'business-downstream', departmentId: 'department-downstream-0', invitationCodeId: null, invitationCode: null, role: 'participant', registrationDate: now, accountStatus: 'inactive', emailVerified: true, createdAt: now, updatedAt: now },
]
