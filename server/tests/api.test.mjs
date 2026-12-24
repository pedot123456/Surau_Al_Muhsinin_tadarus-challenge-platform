import test, { before, after } from 'node:test'
import assert from 'node:assert/strict'
import { openDatabase } from '../db.mjs'
import { createAppServer } from '../index.mjs'

let server,db,base
const clients={}
before(async()=>{
  process.env.NODE_ENV='test';process.env.DEV_MAILBOX_ENABLED='true'
  db=openDatabase(':memory:');server=createAppServer({db})
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));base=`http://127.0.0.1:${server.address().port}`
})
after(async()=>{await new Promise(resolve=>server.close(resolve));db.close()})

async function request(path,{method='GET',body,client,csrf=true}={}){
  const headers={};if(body!==undefined)headers['content-type']='application/json'
  if(client?.cookies)headers.cookie=client.cookies.join('; ')
  if(method!=='GET'&&client?.csrf&&csrf)headers['x-csrf-token']=client.csrf
  const response=await fetch(base+path,{method,headers,body:body===undefined?undefined:JSON.stringify(body)})
  const setCookies=response.headers.getSetCookie?.()??[]
  if(client&&setCookies.length){client.cookies=setCookies.map(x=>x.split(';')[0]);client.csrf=client.cookies.find(x=>x.startsWith('tadarus_csrf='))?.slice('tadarus_csrf='.length)??null}
  const raw=await response.text();return {status:response.status,body:raw?JSON.parse(raw):null}
}
async function login(email){
  const client={cookies:[],csrf:null};let r=await request('/api/auth/login',{method:'POST',body:{email},client,csrf:false});assert.equal(r.status,202)
  const mail=await request('/api/dev/mailbox?email='+encodeURIComponent(email));assert.equal(mail.status,200)
  r=await request('/api/auth/verify',{method:'POST',body:{challenge_id:r.body.challenge_id,code:mail.body.code},client,csrf:false});assert.equal(r.status,200)
  return client
}

test('development seed is idempotent and public bootstrap exposes no participant emails',async()=>{
  const before=db.prepare('SELECT count(*) n FROM users').get().n
  const r=await request('/api/bootstrap');assert.equal(r.status,200);assert.equal(r.body.authenticated,false);assert.deepEqual(r.body.participants,[])
  const codes=await request('/api/invitation-codes');assert.equal(codes.status,401)
  assert.equal(db.prepare('SELECT count(*) n FROM users').get().n,before)
})

test('login returns a secure session cookie and logout revokes it',async()=>{
  const client=await login('ahmad@demo.test')
  assert.ok(client.cookies.some(x=>x.startsWith('tadarus_session=')))
  assert.ok(client.csrf)
  const me=await request('/api/auth/me',{client});assert.equal(me.status,200);assert.equal(me.body.user.email,'ahmad@demo.test')
  const out=await request('/api/auth/logout',{method:'POST',client});assert.equal(out.status,204)
  assert.equal((await request('/api/auth/me',{client})).status,401)
})

test('registration validates and consumes invitation use only after email verification',async()=>{
  const admin=await login('admin@demo.test')
  let r=await request('/api/invitation-codes',{method:'POST',client:admin,body:{code:'TEST-RACE',business_id:'business-downstream',department_id:'department-downstream-0',usage_limit:1}})
  assert.equal(r.status,201);assert.equal(r.body.invitationCode.code,'TEST-RACE')
  const emails=['race-one@demo.test','race-two@demo.test']
  const challenges=await Promise.all(emails.map(email=>request('/api/registrations',{method:'POST',csrf:false,body:{full_name:email.split('@')[0],email,invitation_code:'TEST-RACE',privacy_acknowledged:true,assignment_confirmed:true}})))
  assert.deepEqual(challenges.map(x=>x.status),[202,202])
  const verifications=await Promise.all(challenges.map((c,i)=>request('/api/dev/mailbox?email='+encodeURIComponent(emails[i])).then(m=>request('/api/registrations/verify',{method:'POST',csrf:false,body:{challenge_id:c.body.challenge_id,code:m.body.code}}))))
  assert.equal(verifications.filter(x=>x.status===200).length,1)
  assert.equal(db.prepare('SELECT usage_count FROM invitation_codes WHERE id=?').get(r.body.invitationCode.id).usage_count,1)
  assert.equal(db.prepare("SELECT count(*) n FROM users WHERE email LIKE 'race-%@demo.test'").get().n,1)
})

test('role checks reject participant admin access and reject writes without CSRF',async()=>{
  const participant=await login('ahmad@demo.test')
  assert.equal((await request('/api/participants',{client:participant})).status,403)
  assert.equal((await request('/api/participants/me',{client:participant})).status,200)
  assert.equal((await request('/api/allocations/claim',{method:'POST',client:participant,csrf:false,body:{allocation_id:'group-downstream-ops-6'}})).status,403)
})

test('administrator can create and reassign an individual allocation by participant user id',async()=>{
  const admin=await login('admin@demo.test')
  let r=await request('/api/allocations',{method:'POST',client:admin,body:{allocation_type:'individual',participant_id:'participant-sarah-demo',business_id:'business-downstream',department_id:'department-downstream-0',juzuk_number:29}})
  assert.equal(r.status,201);assert.equal(r.body.allocation.participantId,'participant-sarah-demo')
  r=await request('/api/allocations/'+encodeURIComponent(r.body.allocation.id),{method:'PATCH',client:admin,body:{participant_id:'participant-amir-demo',juzuk_number:28,reason:'Demo reassignment'}})
  assert.equal(r.status,200);assert.equal(r.body.allocation.participantId,'participant-amir-demo');assert.equal(r.body.allocation.juzukNumber,28)
})

test('development mailbox and reset routes stay unavailable outside development/test',async()=>{
  const admin=await login('admin@demo.test');process.env.NODE_ENV='staging'
  try{
    assert.equal((await request('/api/dev/mailbox?email=admin%40demo.test')).status,404)
    assert.equal((await request('/api/dev/reset',{method:'POST',client:admin,body:{confirm:'RESET_DEMO_ONLY'}})).status,404)
  }finally{process.env.NODE_ENV='test'}
})

test('only one concurrent participant can claim a shared Department Juzuk',async()=>{
  const [sarah,amir]=await Promise.all([login('sarah@demo.test'),login('amir@demo.test')])
  const results=await Promise.all([sarah,amir].map(client=>request('/api/allocations/claim',{method:'POST',client,body:{allocation_id:'group-downstream-ops-6'}})))
  assert.equal(results.filter(x=>x.status===200).length,1)
  assert.equal(results.filter(x=>x.status===409).length,1)
  assert.equal(db.prepare("SELECT count(*) n FROM team_claims WHERE allocation_id='group-downstream-ops-6' AND released_at IS NULL").get().n,1)
})

test('reading completion enforces ownership, declaration and duplicate protection',async()=>{
  const ahmad=await login('ahmad@demo.test')
  let r=await request('/api/reading-logs',{method:'POST',client:ahmad,body:{allocation_id:'individual-ahmad-1',completion_date:new Date().toISOString().slice(0,10),self_verified:true}})
  assert.equal(r.status,201);assert.equal(r.body.readingLog.selfVerified,true)
  r=await request('/api/reading-logs',{method:'POST',client:ahmad,body:{allocation_id:'individual-ahmad-1',completion_date:new Date().toISOString().slice(0,10),self_verified:true}})
  assert.equal(r.status,409)
  r=await request('/api/reading-logs',{method:'POST',client:ahmad,body:{allocation_id:'group-downstream-ops-6',completion_date:new Date().toISOString().slice(0,10),self_verified:false}})
  assert.equal(r.status,422)
  assert.equal((await request('/api/reading-logs/me',{client:ahmad})).status,200)
})

test('admin corrections preserve history and analytics are server-calculated',async()=>{
  const admin=await login('admin@demo.test')
  const logId='reading-ahmad-individual-2'
  const correction=await request(`/api/reading-logs/${logId}/corrections`,{method:'POST',client:admin,body:{completion_date:'2026-03-04',reason:'Corrected from participant support request.'}})
  assert.equal(correction.status,200)
  assert.equal(db.prepare('SELECT count(*) n FROM reading_corrections WHERE reading_log_id=?').get(logId).n,1)
  assert.equal((await request('/api/analytics/overview',{client:admin})).status,200)
  assert.equal((await request('/api/leaderboard/business')).status,200)
  assert.ok(db.prepare("SELECT count(*) n FROM audit_logs WHERE action_type='reading.correct'").get().n>=1)
})
