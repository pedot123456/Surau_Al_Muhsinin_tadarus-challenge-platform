import type { JuzukAllocation, ParticipantRecord, ProgrammeConfig, ReadingLog } from './model'

const createdAt = '2026-03-01T09:00:00.000Z'
export const demoTeamParticipants: ParticipantRecord[] = [
  ['participant-sarah-demo','Sarah Demo','sarah@demo.test'],
  ['participant-amir-demo','Amir Demo','amir@demo.test'],
  ['participant-aisyah-demo','Aisyah Demo','aisyah@demo.test'],
  ['participant-danish-demo','Danish Demo','danish@demo.test'],
].map(([id,fullName,email]) => ({ id, fullName, email, businessId:'business-downstream', departmentId:'department-downstream-0', invitationCodeId:null, invitationCode:null, role:'participant', registrationDate:createdAt, accountStatus:'active', emailVerified:true, createdAt, updatedAt:createdAt }))

export const demoAllocations: JuzukAllocation[] = [
  { id:'individual-ahmad-1', allocationType:'individual', participantId:'participant-ahmad-demo', businessId:'business-downstream', departmentId:'department-downstream-0', juzukNumber:1, status:'assigned', claimedByParticipantId:null, assignedDate:'2026-03-01', completedDate:null, createdAt, updatedAt:createdAt },
  { id:'individual-ahmad-2', allocationType:'individual', participantId:'participant-ahmad-demo', businessId:'business-downstream', departmentId:'department-downstream-0', juzukNumber:2, status:'completed', claimedByParticipantId:null, assignedDate:'2026-03-01', completedDate:'2026-03-05', createdAt, updatedAt:createdAt },
  ...Array.from({length:10},(_,index)=>{
    const juzukNumber=index+1
    const status: JuzukAllocation['status'] = [1,2,5].includes(juzukNumber) ? 'completed' : [4,7].includes(juzukNumber) ? 'in-progress' : 'available'
    const claimedByParticipantId = juzukNumber===1 || juzukNumber===4 ? 'participant-sarah-demo' : juzukNumber===2 || juzukNumber===7 ? 'participant-amir-demo' : juzukNumber===5 ? 'participant-danish-demo' : null
    const completedDate = status==='completed' ? `2026-03-${String(4+juzukNumber).padStart(2,'0')}` : null
    return { id:`group-downstream-ops-${juzukNumber}`, allocationType:'group' as const, participantId:null, businessId:'business-downstream', departmentId:'department-downstream-0', juzukNumber, status, claimedByParticipantId, assignedDate:status==='available'?null:completedDate??'2026-03-02', completedDate, createdAt, updatedAt:createdAt }
  }),
]

export const demoReadingLogs: ReadingLog[] = [
  { id:'reading-ahmad-individual-2', participantId:'participant-ahmad-demo', allocationId:'individual-ahmad-2', juzukNumber:2, allocationType:'individual', completionDate:'2026-03-05', selfVerified:true, createdAt:'2026-03-05T19:24:00.000Z' },
  { id:'reading-sarah-group-1', participantId:'participant-sarah-demo', allocationId:'group-downstream-ops-1', juzukNumber:1, allocationType:'group', completionDate:'2026-03-05', selfVerified:true, createdAt:'2026-03-05T20:10:00.000Z' },
  { id:'reading-amir-group-2', participantId:'participant-amir-demo', allocationId:'group-downstream-ops-2', juzukNumber:2, allocationType:'group', completionDate:'2026-03-06', selfVerified:true, createdAt:'2026-03-06T18:45:00.000Z' },
  { id:'reading-danish-group-5', participantId:'participant-danish-demo', allocationId:'group-downstream-ops-5', juzukNumber:5, allocationType:'group', completionDate:'2026-03-09', selfVerified:true, createdAt:'2026-03-09T21:05:00.000Z' },
]

export const defaultProgramme: ProgrammeConfig = { name:'PETRONAS Tadarus Challenge', tagline:'Together in Recitation, United in Purpose.', description:'A shared Ramadan reading journey for PETRONAS employees.', status:'upcoming', startDate:null, endDate:null, registrationOpensAt:null, registrationClosesAt:null, registrationEnabled:true, individualAllocationEnabled:true, groupAllocationEnabled:true, selfVerificationText:'I confirm that I have completed reading this assigned Juzuk.', leaderboardVisibility:{overall:true,business:true,department:true,individual:true} }
