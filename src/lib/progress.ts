import type { JuzukAllocation, ParticipantRecord, ReadingLog } from '../data/model'

export function participantAllocations(allocations: JuzukAllocation[], participantId: string) {
  return allocations.filter(item => (item.allocationType === 'individual' && item.participantId === participantId) || (item.allocationType === 'group' && item.claimedByParticipantId === participantId))
}
export function teamAllocations(allocations: JuzukAllocation[], businessId: string | null, departmentId: string | null) {
  if (!businessId || !departmentId) return []
  const priority: Record<JuzukAllocation['status'],number> = { available:0, assigned:0, 'in-progress':1, completed:2 }
  const unique = new Map<number,JuzukAllocation>()
  for (const item of allocations) if (item.allocationType === 'group' && item.businessId === businessId && item.departmentId === departmentId) {
    const current = unique.get(item.juzukNumber)
    if (!current || priority[item.status] > priority[current.status]) unique.set(item.juzukNumber,item)
  }
  return [...unique.values()]
}
export function allocationStats(allocations: JuzukAllocation[]) {
  const total = allocations.length
  const completed = allocations.filter(item => item.status === 'completed').length
  return { total, completed, remaining: total - completed, percent: total ? Math.round(completed / total * 100) : 0 }
}
export function businessStats(allocations: JuzukAllocation[], businessId: string) {
  const unique = new Map<string,JuzukAllocation>()
  const priority: Record<JuzukAllocation['status'],number> = { available:0, assigned:0, 'in-progress':1, completed:2 }
  for (const item of allocations) if (item.allocationType === 'group' && item.businessId === businessId) {
    const key=`${item.departmentId}:${item.juzukNumber}`,current=unique.get(key)
    if (!current || priority[item.status] > priority[current.status]) unique.set(key,item)
  }
  return allocationStats([...unique.values()])
}
export function participantActivity(logs: ReadingLog[], participantId: string) {
  return logs.filter(item => item.participantId === participantId).sort((a,b) => b.completionDate.localeCompare(a.completionDate) || b.createdAt.localeCompare(a.createdAt))
}
export function teamMembers(people: ParticipantRecord[], businessId: string | null, departmentId: string | null) {
  if (!businessId || !departmentId) return []
  return people.filter(person => person.role === 'participant' && person.accountStatus === 'active' && person.businessId === businessId && person.departmentId === departmentId)
}
