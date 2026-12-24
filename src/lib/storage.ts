import { seedBusinesses, seedDepartments, seedInvitationCodes, seedParticipants } from '../data/seed'
import { demoAllocations, demoReadingLogs, demoTeamParticipants, defaultProgramme } from '../data/stage3Seed'
import { STORAGE_KEYS, type AdminActivity, type AuthSession, type BusinessRecord, type DepartmentRecord, type InvitationCodeRecord, type JuzukAllocation, type ParticipantRecord, type ProgrammeConfig, type ReadingLog } from '../data/model'
import { apiJson, apiRequest } from './api'

type RemoteBootstrap={authenticated:boolean;user?:{id:string;role:string};participants:ParticipantRecord[];businesses:BusinessRecord[];departments:DepartmentRecord[];invitationCodes:InvitationCodeRecord[];allocations:JuzukAllocation[];readingLogs:ReadingLog[];programme:ProgrammeConfig;leaderboardSettings:{overall:boolean;business:boolean;department:boolean;individual:boolean};faqs:import('../data/model').FAQRecord[];adminActivity:AdminActivity[];session:AuthSession|null}
let remoteState:RemoteBootstrap|null=null
let lastRemoteRegistrationId:string|null=null
export function hasRemoteState(){return remoteState!==null}
export function applyRemoteState(state:RemoteBootstrap){remoteState=state;window.dispatchEvent(new Event('tadarus:data-updated'));return state}
export async function loadRemoteState(){const state=await apiRequest<RemoteBootstrap>('/api/bootstrap');applyRemoteState(state);return state}
export async function refreshRemoteState(){return loadRemoteState()}

type Key = typeof STORAGE_KEYS[keyof typeof STORAGE_KEYS]
function copy<T>(value: T): T { return JSON.parse(JSON.stringify(value)) as T }

function readList<T>(key: Key, fallback: T[]): T[] {
  try {
    const raw = localStorage.getItem(key)
    if (raw === null) { localStorage.setItem(key, JSON.stringify(fallback)); return copy(fallback) }
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) throw new Error('Stored collection is invalid')
    return parsed as T[]
  } catch {
    try { localStorage.setItem(key, JSON.stringify(fallback)) } catch { /* storage may be unavailable */ }
    return copy(fallback)
  }
}

export function initializeStore() {
  readList<BusinessRecord>(STORAGE_KEYS.businesses, seedBusinesses)
  readList<DepartmentRecord>(STORAGE_KEYS.departments, seedDepartments)
  readList<InvitationCodeRecord>(STORAGE_KEYS.codes, seedInvitationCodes)
  readList<ParticipantRecord>(STORAGE_KEYS.participants, seedParticipants)
  synchronizeInvitationUsageCounts()
}
export function initializeStageThreeStore() {
  const people = getParticipants()
  const byId = new Set(people.map(person => person.id))
  const byEmail = new Set(people.map(person => person.email.toLowerCase()))
  const added = demoTeamParticipants.filter(person => !byId.has(person.id) && !byEmail.has(person.email.toLowerCase()))
  if (added.length) { try { localStorage.setItem(STORAGE_KEYS.participants, JSON.stringify([...people, ...added])) } catch { /* sample roster is optional if storage is unavailable */ } }
  readList<JuzukAllocation>(STORAGE_KEYS.allocations, demoAllocations)
  readList<ReadingLog>(STORAGE_KEYS.readingLogs, demoReadingLogs)
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.programme)
    if (!raw) localStorage.setItem(STORAGE_KEYS.programme, JSON.stringify(defaultProgramme))
    else { const parsed = JSON.parse(raw); if (!parsed || typeof parsed !== 'object' || typeof parsed.name !== 'string') localStorage.setItem(STORAGE_KEYS.programme, JSON.stringify(defaultProgramme)) }
  } catch { try { localStorage.setItem(STORAGE_KEYS.programme, JSON.stringify(defaultProgramme)) } catch { /* local data is best effort */ } }
}
export function getBusinesses() { return remoteState?.businesses??readList<BusinessRecord>(STORAGE_KEYS.businesses, seedBusinesses) }
export function getDepartments() { return remoteState?.departments??readList<DepartmentRecord>(STORAGE_KEYS.departments, seedDepartments) }
export function getInvitationCodes() { return remoteState?.invitationCodes??readList<InvitationCodeRecord>(STORAGE_KEYS.codes, seedInvitationCodes) }
export function getParticipants() { return remoteState?.participants??readList<ParticipantRecord>(STORAGE_KEYS.participants, seedParticipants) }
export function getAllocations() { return remoteState?.allocations??readList<JuzukAllocation>(STORAGE_KEYS.allocations, demoAllocations) }
export function getReadingLogs() { return remoteState?.readingLogs??readList<ReadingLog>(STORAGE_KEYS.readingLogs, demoReadingLogs) }
export function getAdminActivity() { return remoteState?.adminActivity??readList<AdminActivity>(STORAGE_KEYS.adminActivity, []) }
export function getFaqRecords(){return remoteState?.faqs??[]}
export function appendAdminActivity(event:Omit<AdminActivity,'id'|'timestamp'>) {
  const activity:AdminActivity={...event,id:`admin-event-${globalThis.crypto?.randomUUID?.()??Date.now()}`,timestamp:new Date().toISOString()}
  try { localStorage.setItem(STORAGE_KEYS.adminActivity,JSON.stringify([activity,...getAdminActivity()].slice(0,500))) } catch { /* keep the current admin operation best effort */ }
  return activity
}
export function synchronizeInvitationUsageCounts() {
  const participants=getParticipants(),codes=getInvitationCodes()
  // Preserve illustrative preloaded counts while reconciling any higher count
  // recorded by successful registrations; failed registration never increments it.
  const next=codes.map(code=>({...code,usageCount:Math.max(code.usageCount??0,participants.filter(person=>person.invitationCodeId===code.id).length)}))
  if(next.some((item,index)=>item.usageCount!==codes[index]?.usageCount))try{localStorage.setItem(STORAGE_KEYS.codes,JSON.stringify(next))}catch{/* registration records remain authoritative */}
}
export function getProgramme(): ProgrammeConfig {
  if(remoteState)return remoteState.programme
  try { const value = localStorage.getItem(STORAGE_KEYS.programme); if (!value) { localStorage.setItem(STORAGE_KEYS.programme, JSON.stringify(defaultProgramme)); return { ...defaultProgramme } }; const parsed = JSON.parse(value) as ProgrammeConfig; return parsed && typeof parsed.name === 'string' ? parsed : { ...defaultProgramme } } catch { return { ...defaultProgramme } }
}
export function getSession(): AuthSession | null {
  if(remoteState)return remoteState.session
  try { const value = localStorage.getItem(STORAGE_KEYS.session); if (!value) return null; const parsed = JSON.parse(value) as AuthSession; return parsed?.authenticated && parsed.participantId && parsed.role ? parsed : null } catch { return null }
}
export function setSession(participant: ParticipantRecord) {
  const session: AuthSession = { participantId: participant.id, role: participant.role, authenticated: true, loginTimestamp: new Date().toISOString() }
  try { localStorage.setItem(STORAGE_KEYS.session, JSON.stringify(session)) } catch { /* handled by route guard as a demo session */ }
  return session
}
export async function clearSession() { if(remoteState){try{await apiJson('/api/auth/logout','POST')}catch{}remoteState={...remoteState,authenticated:false,session:null,user:undefined};return}try { localStorage.removeItem(STORAGE_KEYS.session) } catch { /* no-op */ } }
export function getCurrentParticipant() { const session=getSession();if(!session)return null;return getParticipants().find(person=>person.id===session.participantId)??getCurrentFromRemote() }
function getCurrentFromRemote(){const id=remoteState?.user?.id;return id?getParticipants().find(person=>person.id===id)??null:null}
export function getLastRegistrationId() { if(remoteState)return lastRemoteRegistrationId??sessionStorage.getItem('tadarus_last_registration_id');try { return localStorage.getItem(STORAGE_KEYS.lastRegistration) } catch { return null } }
export async function resetDemoData() {
  if(remoteState){await apiJson('/api/dev/reset','POST',{confirm:'RESET_DEMO_ONLY'});remoteState=null;lastRemoteRegistrationId=null;sessionStorage.removeItem('tadarus_last_registration_id');await loadRemoteState();return}
  try {
    localStorage.setItem(STORAGE_KEYS.businesses, JSON.stringify(seedBusinesses))
    localStorage.setItem(STORAGE_KEYS.departments, JSON.stringify(seedDepartments))
    localStorage.setItem(STORAGE_KEYS.codes, JSON.stringify(seedInvitationCodes))
    localStorage.setItem(STORAGE_KEYS.participants, JSON.stringify(seedParticipants))
    localStorage.setItem(STORAGE_KEYS.allocations, JSON.stringify(demoAllocations))
    localStorage.setItem(STORAGE_KEYS.readingLogs, JSON.stringify(demoReadingLogs))
    localStorage.setItem(STORAGE_KEYS.programme, JSON.stringify(defaultProgramme))
    localStorage.setItem(STORAGE_KEYS.adminActivity, JSON.stringify([]))
    localStorage.removeItem(STORAGE_KEYS.adminConfig)
    localStorage.removeItem(STORAGE_KEYS.leaderboard)
    localStorage.setItem(STORAGE_KEYS.participants, JSON.stringify([...seedParticipants, ...demoTeamParticipants]))
    localStorage.removeItem(STORAGE_KEYS.session)
    localStorage.removeItem(STORAGE_KEYS.lastRegistration)
  } catch { /* development-only reset is best effort */ }
}

function authorizedParticipant(participantId: string) {
  const session = getSession()
  const person = getCurrentParticipant()
  if (!session?.authenticated || session.role !== 'participant' || person?.id !== participantId || person.accountStatus !== 'active') throw new Error('unauthorized')
  return person
}
function makeId(prefix: string) { return `${prefix}-${globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`}` }
function saveCollections(allocations: JuzukAllocation[], logs: ReadingLog[]) {
  const oldAllocations = localStorage.getItem(STORAGE_KEYS.allocations)
  const oldLogs = localStorage.getItem(STORAGE_KEYS.readingLogs)
  try { localStorage.setItem(STORAGE_KEYS.allocations, JSON.stringify(allocations)); localStorage.setItem(STORAGE_KEYS.readingLogs, JSON.stringify(logs)) }
  catch (error) { try { if (oldAllocations) localStorage.setItem(STORAGE_KEYS.allocations, oldAllocations); if (oldLogs) localStorage.setItem(STORAGE_KEYS.readingLogs, oldLogs) } catch { /* rollback is best effort */ }; throw error }
}
export function claimAllocation(allocationId: string, participantId: string) {
  if(remoteState)return apiJson<{allocation:JuzukAllocation}>('/api/allocations/claim','POST',{allocation_id:allocationId}).then(async result=>{await refreshRemoteState();return result.allocation})
  const person = authorizedParticipant(participantId)
  const allocations = getAllocations()
  const index = allocations.findIndex(item => item.id === allocationId)
  const allocation = allocations[index]
  if (!allocation || allocation.allocationType !== 'group' || allocation.status !== 'available' || allocation.businessId !== person.businessId || allocation.departmentId !== person.departmentId) throw new Error('unavailable')
  const duplicateTeamJuzuk = allocations.some(item => item.id !== allocationId && item.allocationType === 'group' && item.businessId === allocation.businessId && item.departmentId === allocation.departmentId && item.juzukNumber === allocation.juzukNumber && item.status !== 'available')
  if (duplicateTeamJuzuk) throw new Error('duplicate')
  const now = new Date().toISOString()
  allocations[index] = { ...allocation, status: 'in-progress', claimedByParticipantId: participantId, assignedDate: now.slice(0,10), updatedAt: now }
  saveCollections(allocations, getReadingLogs())
  return allocations[index]
}
export function releaseClaim(allocationId: string, participantId: string) {
  if(remoteState)return apiJson<{allocation:JuzukAllocation}>('/api/allocations/release','POST',{allocation_id:allocationId}).then(async result=>{await refreshRemoteState();return result.allocation})
  authorizedParticipant(participantId)
  const allocations = getAllocations()
  const index = allocations.findIndex(item => item.id === allocationId)
  const allocation = allocations[index]
  if (!allocation || allocation.allocationType !== 'group' || allocation.status !== 'in-progress' || allocation.claimedByParticipantId !== participantId) throw new Error('unavailable')
  const now = new Date().toISOString()
  allocations[index] = { ...allocation, status: 'available', claimedByParticipantId: null, assignedDate: null, updatedAt: now }
  saveCollections(allocations, getReadingLogs())
  return allocations[index]
}
export function completeAllocation(allocationId: string, participantId: string, completionDate: string) {
  if(remoteState)return apiJson<{readingLog:ReadingLog}>('/api/reading-logs','POST',{allocation_id:allocationId,completion_date:completionDate,self_verified:true}).then(async result=>{await refreshRemoteState();return result.readingLog})
  const person = authorizedParticipant(participantId)
  if (!/^\d{4}-\d{2}-\d{2}$/.test(completionDate) || Number.isNaN(Date.parse(`${completionDate}T00:00:00`)) || completionDate > new Date().toLocaleDateString('en-CA')) throw new Error('date')
  const allocations = getAllocations()
  const index = allocations.findIndex(item => item.id === allocationId)
  const allocation = allocations[index]
  const ownsIndividual = allocation?.allocationType === 'individual' && allocation.participantId === participantId && (allocation.status === 'assigned' || allocation.status === 'in-progress')
  const ownsGroup = allocation?.allocationType === 'group' && allocation.claimedByParticipantId === participantId && allocation.status === 'in-progress'
  if (!allocation || allocation.businessId !== person.businessId || allocation.departmentId !== person.departmentId || (!ownsIndividual && !ownsGroup) || allocation.status === 'completed') throw new Error('unavailable')
  const logs = getReadingLogs()
  if (logs.some(log => log.allocationId === allocationId)) throw new Error('duplicate')
  const now = new Date().toISOString()
  const log: ReadingLog = { id: makeId('reading'), participantId, allocationId, juzukNumber: allocation.juzukNumber, allocationType: allocation.allocationType, completionDate, selfVerified: true, createdAt: now }
  allocations[index] = { ...allocation, status: 'completed', completedDate: completionDate, updatedAt: now }
  logs.push(log)
  saveCollections(allocations, logs)
  return log
}

export function createRegistration(input: { fullName: string; email: string; invitationCodeId: string; invitationCode: string; businessId: string; departmentId: string }) {
  const adminConfig=(()=>{try{return JSON.parse(localStorage.getItem(STORAGE_KEYS.adminConfig)??'{"registrationEnabled":true}') as {registrationEnabled?:boolean}}catch{return {registrationEnabled:true}}})()
  const programme=getProgramme(),now=Date.now()
  if(adminConfig.registrationEnabled===false||programme.registrationEnabled===false||(programme.registrationOpensAt&&Date.parse(programme.registrationOpensAt)>now)||(programme.registrationClosesAt&&Date.parse(programme.registrationClosesAt.length===10?`${programme.registrationClosesAt}T23:59:59.999`:programme.registrationClosesAt)<now))throw new Error('registration-closed')
  const participants = getParticipants()
  const codes = getInvitationCodes()
  if (participants.some(person => person.email === input.email)) throw new Error('duplicate')
  const codeIndex = codes.findIndex(code => code.id === input.invitationCodeId)
  if (codeIndex < 0) throw new Error('code')
  const code = codes[codeIndex]
  if (code.status !== 'active' || (code.expiryDate && Date.parse(code.expiryDate) < Date.now()) || (code.usageLimit !== null && code.usageCount >= code.usageLimit)) throw new Error('code')
  const timestamp = new Date().toISOString()
  const participant: ParticipantRecord = {
    id: globalThis.crypto?.randomUUID?.() ?? `participant-${Date.now()}`,
    fullName: input.fullName.trim(), email: input.email.trim().toLowerCase(), businessId: input.businessId,
    departmentId: input.departmentId, invitationCodeId: code.id, invitationCode: code.code,
    role: 'participant', registrationDate: timestamp, accountStatus: 'active', emailVerified: false,
    createdAt: timestamp, updatedAt: timestamp,
  }
  const oldParticipants = localStorage.getItem(STORAGE_KEYS.participants)
  const oldCodes = localStorage.getItem(STORAGE_KEYS.codes)
  try {
    participants.push(participant)
    codes[codeIndex] = { ...code, usageCount: code.usageCount + 1 }
    localStorage.setItem(STORAGE_KEYS.participants, JSON.stringify(participants))
    localStorage.setItem(STORAGE_KEYS.codes, JSON.stringify(codes))
    localStorage.setItem(STORAGE_KEYS.lastRegistration, participant.id)
    appendAdminActivity({adminId:'system',adminName:'Programme system',actionType:'participant.registration',targetId:participant.id,description:`Registered ${participant.fullName} through ${code.code}`})
    return participant
  } catch (error) {
    if (oldParticipants !== null) localStorage.setItem(STORAGE_KEYS.participants, oldParticipants)
    if (oldCodes !== null) localStorage.setItem(STORAGE_KEYS.codes, oldCodes)
    throw error
  }
}

export function markEmailVerified(participantId: string) {
  const participants = getParticipants()
  const index = participants.findIndex(person => person.id === participantId)
  if (index < 0) return null
  const updated = { ...participants[index], emailVerified: true, updatedAt: new Date().toISOString() }
  participants[index] = updated
  try { localStorage.setItem(STORAGE_KEYS.participants, JSON.stringify(participants)) } catch { /* demo state remains usable for this page */ }
  return updated
}
