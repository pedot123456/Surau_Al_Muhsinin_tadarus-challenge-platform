import type { ParticipantRecord } from '../data/model'
import { getBusinesses, getDepartments, getInvitationCodes, getParticipants } from './storage'

export type InviteError = 'invalid' | 'inactive' | 'expired' | 'limit' | 'business' | 'department'
export type InvitationResult = { ok: true; code: NonNullable<ReturnType<typeof findCode>>; businessName: string; departmentName: string } | { ok: false; error: InviteError }
function findCode(value: string) { return getInvitationCodes().find(item => item.code === normalizeCode(value)) }
export function normalizeEmail(email: string) { return email.trim().toLowerCase() }
export function normalizeCode(code: string) { return code.trim().replace(/\s+/g, '').toUpperCase() }
export function validEmail(email: string) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizeEmail(email)) }
export const DEMO_VERIFICATION_CODE = '123456'
export const DEMO_VERIFICATION_TTL = 10 * 60 * 1000
export function checkDemoVerification(input: string, expiresAt: number, now = Date.now()): 'valid' | 'invalid' | 'expired' {
  if (now > expiresAt) return 'expired'
  return input.trim() === DEMO_VERIFICATION_CODE ? 'valid' : 'invalid'
}
export function validateInvitation(value: string): InvitationResult {
  const code = findCode(value)
  if (!code) return { ok: false, error: 'invalid' }
  if (code.status !== 'active') return { ok: false, error: 'inactive' }
  if (code.expiryDate) {
    const expiry = Date.parse(code.expiryDate.length === 10 ? `${code.expiryDate}T23:59:59.999` : code.expiryDate)
    if (!Number.isFinite(expiry) || expiry <= Date.now()) return { ok: false, error: 'expired' }
  }
  if (code.usageLimit !== null && code.usageCount >= code.usageLimit) return { ok: false, error: 'limit' }
  const business = getBusinesses().find(item => item.id === code.businessId)
  if (!business || business.status !== 'active') return { ok: false, error: 'business' }
  const department = getDepartments().find(item => item.id === code.departmentId && item.businessId === business.id)
  if (!department || department.status !== 'active') return { ok: false, error: 'department' }
  return { ok: true, code, businessName: business.name, departmentName: department.name }
}
export function duplicateEmail(email: string) { return getParticipants().some(person => normalizeEmail(person.email) === normalizeEmail(email)) }
export function findParticipant(email: string): ParticipantRecord | undefined { return getParticipants().find(person => normalizeEmail(person.email) === normalizeEmail(email)) }
