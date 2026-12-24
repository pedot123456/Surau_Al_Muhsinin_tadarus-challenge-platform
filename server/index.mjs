import { createServer } from 'node:http'
import { randomBytes, randomInt } from 'node:crypto'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'
import { openDatabase, seedDatabase, DEMO_PROGRAMME_ID, hashValue, newId, nowIso } from './db.mjs'
import { calculateAnalytics } from './analytics.mjs'

const SESSION_MS = 8 * 60 * 60 * 1000
const CHALLENGE_MS = 10 * 60 * 1000
const MAX_BODY = 64 * 1024
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const mailbox = new Map()
const limits = new Map()

class HttpError extends Error { constructor(status, code, message) { super(message); this.status=status; this.code=code } }
const fail=(status,code,message)=>{throw new HttpError(status,code,message)}
const text=(v,max=200)=>typeof v==='string'?v.trim().slice(0,max):''
const bool=v=>v===true||v===1
const intOrNull=v=>v===null||v===''?null:Number.isInteger(Number(v))?Number(v):NaN
const today=()=>new Date().toISOString().slice(0,10)

function rateLimit(req,key,maximum=30,windowMs=60_000){
  const now=Date.now(), ip=req.socket.remoteAddress??'local', token=`${ip}:${key}`
  const row=limits.get(token)
  if(!row||now-row.started>windowMs){limits.set(token,{started:now,count:1});return}
  if(row.count>=maximum)fail(429,'RATE_LIMITED','Too many requests. Please try again shortly.')
  row.count++
}
function send(res,status,value,headers={}){
  const body=value===undefined?'':JSON.stringify(value)
  res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'same-origin',...headers})
  res.end(body)
}
function sendError(res,error,requestId){
  const status=error instanceof HttpError?error.status:500
  const code=error instanceof HttpError?error.code:'INTERNAL_ERROR'
  const message=error instanceof HttpError?error.message:'The request could not be completed.'
  if(status>=500)console.error(`[api ${requestId}]`,error?.stack??error)
  send(res,status,{error:{code,message,request_id:requestId}})
}
async function readJson(req){
  let raw=''; for await(const chunk of req){raw+=chunk;if(raw.length>MAX_BODY)fail(413,'BODY_TOO_LARGE','Request body is too large.')}
  if(!raw)return {}
  try { const value=JSON.parse(raw); if(!value||Array.isArray(value)||typeof value!=='object')throw new Error(); return value }
  catch { fail(400,'INVALID_JSON','A JSON object is required.') }
}
function cookieMap(req){return Object.fromEntries((req.headers.cookie??'').split(';').map(x=>x.trim()).filter(Boolean).map(x=>{const i=x.indexOf('=');return [x.slice(0,i),decodeURIComponent(x.slice(i+1))]}))}
function setCookies(session,csrf){
  const secure=process.env.COOKIE_SECURE==='true'?'; Secure':''
  const maxAge=Math.max(0,Math.floor((Date.parse(session.expires_at)-Date.now())/1000))
  return [`tadarus_session=${encodeURIComponent(session.raw)}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${maxAge}${secure}`,`tadarus_csrf=${encodeURIComponent(csrf)}; Path=/; SameSite=Strict; Max-Age=${maxAge}${secure}`]
}
function clearCookies(){return ['tadarus_session=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0','tadarus_csrf=; Path=/; SameSite=Strict; Max-Age=0']}
function userRole(db,userId){return db.prepare('SELECT role FROM user_roles WHERE user_id=? ORDER BY CASE role WHEN \'super_admin\' THEN 0 WHEN \'programme_admin\' THEN 1 ELSE 2 END LIMIT 1').get(userId)?.role??null}
function sessionUser(db,req){
  const raw=cookieMap(req).tadarus_session
  if(!raw)return null
  const session=db.prepare(`SELECT s.*,u.full_name,u.email,u.status AS user_status FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.token_hash=?`).get(hashValue(raw))
  if(!session||session.revoked_at||session.user_status!=='active'||Date.parse(session.expires_at)<=Date.now())return null
  const role=userRole(db,session.user_id)
  const enrol=db.prepare('SELECT id,business_id,department_id,status FROM programme_participants WHERE programme_id=? AND user_id=?').get(DEMO_PROGRAMME_ID,session.user_id)
  return {...session,raw,role,enrol}
}
function requireUser(db,req){const user=sessionUser(db,req);if(!user)fail(401,'UNAUTHENTICATED','Please sign in again.');return user}
function requireParticipant(db,req){const u=requireUser(db,req);if(u.role!=='participant'||!u.enrol||u.enrol.status!=='active')fail(403,'FORBIDDEN','Participant access is required.');return u}
function requireAdmin(db,req){const u=requireUser(db,req);if(!['programme_admin','super_admin'].includes(u.role))fail(403,'FORBIDDEN','Administrator access is required.');return u}
function requireSuper(db,req){const u=requireUser(db,req);if(u.role!=='super_admin')fail(403,'FORBIDDEN','Super administrator access is required.');return u}
function checkCsrf(req,user){
  if(!['POST','PATCH','PUT','DELETE'].includes(req.method)||req.url==='/api/auth/verify'||req.url==='/api/registrations'||req.url==='/api/registrations/verify')return
  const cookie=cookieMap(req).tadarus_csrf, header=req.headers['x-csrf-token']
  if(!cookie||!header||cookie!==header||hashValue(header)!==user.csrf_hash)fail(403,'CSRF_REJECTED','Request security check failed.')
}
function audit(db,actor,action,targetType,targetId,description,reason=null,before=null,after=null,requestId=null){
  db.prepare(`INSERT INTO audit_logs(id,actor_id,programme_id,action_type,target_type,target_id,description,reason,previous_value,new_value,request_id,created_at)
    VALUES(?,?,?,?,?,?,?,?,?,?,?,?)`).run(newId('audit'),actor?.user_id??null,DEMO_PROGRAMME_ID,action,targetType,String(targetId),description,reason,before==null?null:JSON.stringify(before),after==null?null:JSON.stringify(after),requestId,nowIso())
}
function rowParticipant(db,row){
  if(!row)return null
  const role=row.role==='programme_admin'||row.role==='super_admin'?'admin':row.role
  return {id:row.id,fullName:row.full_name,email:row.email,businessId:row.business_id??null,departmentId:row.department_id??null,invitationCodeId:row.invitation_code_id??null,invitationCode:row.invitation_code??null,role,registrationDate:row.joined_at??row.created_at,accountStatus:row.user_status??row.status,emailVerified:!!row.email_verified_at,createdAt:row.created_at,updatedAt:row.updated_at}
}
function participantRows(db,scope='all',user=null){
  let sql=`SELECT u.id,u.full_name,u.email,u.status AS user_status,u.email_verified_at,u.created_at,u.updated_at,pp.id AS enrol_id,pp.business_id,pp.department_id,pp.invitation_code_id,ic.code_hint AS invitation_code,pp.joined_at,ur.role
    FROM users u JOIN user_roles ur ON ur.user_id=u.id LEFT JOIN programme_participants pp ON pp.user_id=u.id AND pp.programme_id=? LEFT JOIN invitation_codes ic ON ic.id=pp.invitation_code_id`
  let params=[DEMO_PROGRAMME_ID]
  if(scope==='participant'&&user){sql+=' WHERE (u.id=? OR (pp.business_id=? AND pp.department_id=? AND pp.status=\'active\' AND ur.role=\'participant\'))';params.push(user.user_id,user.enrol?.business_id,user.enrol?.department_id)}
  else if(scope==='public')sql+=" WHERE ur.role='participant' AND pp.status='active' AND u.status='active'"
  sql+=' ORDER BY u.full_name'
  return db.prepare(sql).all(...params).map(row=>rowParticipant(db,row))
}
function orgRows(db){
  const businesses=db.prepare('SELECT * FROM businesses ORDER BY name').all().map(x=>({id:x.id,name:x.name,description:x.description??undefined,status:x.status}))
  const departments=db.prepare('SELECT * FROM departments ORDER BY name').all().map(x=>({id:x.id,businessId:x.business_id,name:x.name,description:x.description??undefined,status:x.status}))
  return {businesses,departments}
}
function allocationRows(db){
  return db.prepare(`SELECT a.*,pp.id AS assigned_user_id,claim.id AS claimant_user_id FROM juzuk_allocations a
    LEFT JOIN programme_participants assigned ON assigned.id=a.participant_id LEFT JOIN users pp ON pp.id=assigned.user_id
    LEFT JOIN team_claims tc ON tc.allocation_id=a.id AND tc.released_at IS NULL LEFT JOIN programme_participants claimant ON claimant.id=tc.programme_participant_id LEFT JOIN users claim ON claim.id=claimant.user_id
    WHERE a.programme_id=? ORDER BY a.juzuk_number,a.allocation_type`).all(DEMO_PROGRAMME_ID).map(a=>({id:a.id,allocationType:a.allocation_type,participantId:a.assigned_user_id??null,businessId:a.business_id,departmentId:a.department_id,juzukNumber:a.juzuk_number,status:a.status,claimedByParticipantId:a.claimant_user_id??null,assignedDate:a.assigned_date??null,completedDate:a.completed_at??null,createdAt:a.created_at,updatedAt:a.updated_at}))
}
function readingRows(db,scope='all',user=null){
  let sql=`SELECT r.*,u.id AS user_id FROM reading_logs r JOIN programme_participants pp ON pp.id=r.participant_id JOIN users u ON u.id=pp.user_id WHERE r.programme_id=?`,params=[DEMO_PROGRAMME_ID]
  if(scope==='me'){sql+=' AND u.id=?';params.push(user.user_id)}
  else if(scope==='team'){sql+=' AND pp.business_id=? AND pp.department_id=?';params.push(user.enrol.business_id,user.enrol.department_id)}
  sql+=' ORDER BY r.completion_date DESC,r.created_at DESC'
  return db.prepare(sql).all(...params).map(x=>({id:x.id,participantId:x.user_id,allocationId:x.allocation_id,juzukNumber:x.juzuk_number,allocationType:x.allocation_type,completionDate:x.completion_date,selfVerified:!!x.self_verified,createdAt:x.created_at}))
}
function codeRows(db){return db.prepare('SELECT * FROM invitation_codes WHERE programme_id=? ORDER BY created_at,id').all(DEMO_PROGRAMME_ID).map(x=>({id:x.id,code:`•••${x.code_hint}`,businessId:x.business_id,departmentId:x.department_id,usageLimit:x.usage_limit,usageCount:x.usage_count,expiryDate:x.expiry_date??null,status:x.status,createdAt:x.created_at,description:x.description??undefined,revokedAt:x.revoked_at??undefined}))}
function programmeRow(db){const p=db.prepare('SELECT * FROM programmes WHERE id=?').get(DEMO_PROGRAMME_ID),s=db.prepare('SELECT * FROM programme_settings WHERE programme_id=?').get(DEMO_PROGRAMME_ID);return {name:p.name,tagline:p.tagline,description:p.description,status:p.status,startDate:p.start_date,endDate:p.end_date,registrationOpensAt:p.registration_opens_at,registrationClosesAt:p.registration_closes_at,registrationEnabled:bool(p.registration_enabled),individualAllocationEnabled:bool(p.individual_allocation_enabled),groupAllocationEnabled:bool(p.group_allocation_enabled),selfVerificationText:p.self_verification_text,leaderboardVisibility:{overall:bool(s.leaderboard_overall),business:bool(s.leaderboard_business),department:bool(s.leaderboard_department),individual:bool(s.leaderboard_individual)}}}
function faqRows(db,activeOnly=false){return db.prepare(`SELECT id,question,answer,active,display_order FROM faqs WHERE programme_id=? ${activeOnly?'AND active=1':''} ORDER BY display_order,id`).all(DEMO_PROGRAMME_ID).map(x=>({id:x.id,question:x.question,answer:x.answer,active:bool(x.active),order:x.display_order}))}
function currentParticipant(db,user){if(!user.enrol)return null;return participantRows(db,'all').find(p=>p.id===user.user_id)??null}
function createChallenge(db,email,purpose,registration=null){
  rateLimit({socket:{remoteAddress:'local'}},`auth:${email}`,10,60_000)
  const id=newId('challenge'),code=String(randomInt(100000,1_000_000)),now=Date.now(),expires=new Date(now+CHALLENGE_MS).toISOString()
  db.prepare('INSERT INTO auth_challenges(id,email,purpose,code_hash,registration_json,attempts,expires_at,created_at) VALUES(?,?,?,?,?,0,?,?)').run(id,email,purpose,hashValue(`${id}:${code}`),registration?JSON.stringify(registration):null,expires,new Date(now).toISOString())
  mailbox.set(email,{code,challengeId:id,expiresAt:expires})
  console.info(`[mock-mailbox] verification message queued for ${email}; retrieve at GET /api/dev/mailbox?email=${encodeURIComponent(email)}`)
  return {challenge_id:id,expires_at:expires}
}
function makeSession(db,userId){
  const raw=randomBytes(32).toString('base64url'),csrf=randomBytes(24).toString('base64url'),created=nowIso(),expires=new Date(Date.now()+SESSION_MS).toISOString()
  db.prepare('INSERT INTO sessions(token_hash,user_id,created_at,expires_at,csrf_hash) VALUES(?,?,?,?,?)').run(hashValue(raw),userId,created,expires,hashValue(csrf))
  return {raw,csrf,expires_at:expires}
}
function tx(db,fn){db.exec('BEGIN IMMEDIATE');try{const value=fn();db.exec('COMMIT');return value}catch(error){try{db.exec('ROLLBACK')}catch{};throw error}}
function selectedOne(db,sql,...args){return db.prepare(sql).get(...args)}
function requireReason(body){const reason=text(body.reason,500);if(reason.length<3)fail(422,'REASON_REQUIRED','Provide a reason of at least three characters.');return reason}
function validateCodeRow(db,row){
  const generic=()=>fail(422,'INVITATION_INVALID','This invitation code is not available.')
  if(!row||row.status!=='active'||row.revoked_at||row.expiry_date&&row.expiry_date<today()||row.usage_limit!==null&&row.usage_count>=row.usage_limit)generic()
  const b=selectedOne(db,'SELECT status FROM businesses WHERE id=?',row.business_id),d=selectedOne(db,'SELECT status FROM departments WHERE id=? AND business_id=?',row.department_id,row.business_id)
  if(b?.status!=='active'||d?.status!=='active')generic()
  return row
}
function validCode(db,raw){
  const code=text(raw,80).replace(/\s+/g,'').toUpperCase();if(!code)fail(422,'INVITATION_INVALID','This invitation code is not available.')
  const row=selectedOne(db,'SELECT * FROM invitation_codes WHERE programme_id=? AND code_hash=?',DEMO_PROGRAMME_ID,hashValue(code))
  return {row:validateCodeRow(db,row),code}
}
function getRoleView(db,user){
  const roles=db.prepare('SELECT role,programme_id FROM user_roles WHERE user_id=?').all(user.user_id).map(x=>x.role==='programme_admin'?'admin':x.role)
  const person=currentParticipant(db,user)
  return {id:user.user_id,fullName:user.full_name,email:user.email,role:user.role==='programme_admin'?'admin':user.role,roles,participant:person,businessId:user.enrol?.business_id??null,departmentId:user.enrol?.department_id??null,expiresAt:user.expires_at}
}
function apiBootstrap(db,req){
  const user=sessionUser(db,req),{businesses,departments}=orgRows(db),program=programmeRow(db),settings=program.leaderboardVisibility
  const participants=user?.role==='programme_admin'||user?.role==='super_admin'?participantRows(db):user?.role==='participant'?participantRows(db,'participant',user).map(p=>p.id===user.user_id?p:{...p,email:''}):[]
  const allAlloc=allocationRows(db),allocations=user?.role==='programme_admin'||user?.role==='super_admin'?allAlloc:user?.role==='participant'?allAlloc.filter(a=>a.participantId===user.user_id||a.businessId===user.enrol?.business_id&&a.departmentId===user.enrol?.department_id):[]
  const readingLogs=user?.role==='programme_admin'||user?.role==='super_admin'?readingRows(db):user?.role==='participant'?readingRows(db,'team',user):[]
  return {authenticated:!!user,user:user?getRoleView(db,user):null,participants,businesses:businesses.filter(x=>x.status==='active'||user?.role!=='participant'),departments:departments.filter(x=>x.status==='active'||user?.role!=='participant'),invitationCodes:['programme_admin','super_admin'].includes(user?.role)?codeRows(db):[],allocations,readingLogs,programme:program,leaderboardSettings:settings,faqs:faqRows(db,!['programme_admin','super_admin'].includes(user?.role)),adminActivity:['programme_admin','super_admin'].includes(user?.role)?db.prepare('SELECT * FROM audit_logs WHERE programme_id=? ORDER BY created_at DESC LIMIT 500').all(DEMO_PROGRAMME_ID).map(a=>({id:a.id,adminId:a.actor_id??'system',adminName:db.prepare('SELECT full_name FROM users WHERE id=?').get(a.actor_id)?.full_name??'Programme system',actionType:a.action_type,targetId:a.target_id,timestamp:a.created_at,description:a.description,reason:a.reason??undefined,before:a.previous_value?JSON.parse(a.previous_value):undefined,after:a.new_value?JSON.parse(a.new_value):undefined})):[],session:user?{participantId:user.user_id,role:user.role==='programme_admin'?'admin':user.role,authenticated:true,loginTimestamp:user.created_at}:null}
}
function analyticsData(db,filter={}){
  const p=participantRows(db)
  return calculateAnalytics({participants:p,businesses:orgRows(db).businesses,departments:orgRows(db).departments,allocations:allocationRows(db),logs:readingRows(db)},filter)
}
function analyticsFilter(url){
  const f={startDate:url.searchParams.get('start_date')||undefined,endDate:url.searchParams.get('end_date')||undefined,businessId:url.searchParams.get('business_id')||undefined,departmentId:url.searchParams.get('department_id')||undefined,allocationType:url.searchParams.get('allocation_type')||undefined}
  if(f.startDate&&!/^\d{4}-\d{2}-\d{2}$/.test(f.startDate)||f.endDate&&!/^\d{4}-\d{2}-\d{2}$/.test(f.endDate)||f.startDate&&f.endDate&&f.startDate>f.endDate||f.allocationType&&!['all','individual','group'].includes(f.allocationType))fail(400,'FILTER_INVALID','Analytics filters are invalid.')
  return f
}

export function createAppServer({db:providedDb,dbPath,seed=true}={}){
  const db=providedDb??openDatabase(dbPath)
  if(seed)seedDatabase(db)
  const handler=async(req,res)=>{
    const requestId=newId('req')
    try{
      const url=new URL(req.url,'http://localhost'),path=url.pathname.replace(/\/$/,'')||'/',method=req.method??'GET'
      if(path==='/health'&&method==='GET')return send(res,200,{status:'ok',database:'connected'})
      if(path.startsWith('/api/dev/mailbox')&&method==='GET'){
        if(!['development','test'].includes(process.env.NODE_ENV)||process.env.DEV_MAILBOX_ENABLED!=='true')fail(404,'NOT_FOUND','Resource not found.')
        const email=text(url.searchParams.get('email'),254).toLowerCase(),message=mailbox.get(email)
        if(!message||Date.parse(message.expiresAt)<=Date.now())fail(404,'MAIL_NOT_FOUND','No current development verification message is available.')
        return send(res,200,{email,code:message.code,expires_at:message.expiresAt})
      }
      const user=sessionUser(db,req)
      if(path.startsWith('/api/')&&['POST','PATCH','PUT','DELETE'].includes(method)&&user)checkCsrf(req,user)
      if(path==='/api/bootstrap'&&method==='GET')return send(res,200,apiBootstrap(db,req))
      if(path==='/api/auth/login'&&method==='POST'){
        rateLimit(req,'login',15)
        const body=await readJson(req),email=text(body.email,254).toLowerCase()
        if(!emailPattern.test(email))fail(400,'EMAIL_INVALID','Enter a valid email address.')
        const account=selectedOne(db,'SELECT id,status FROM users WHERE email=?',email)
        if(!account||account.status!=='active')return send(res,202,{challenge_id:'unavailable',expires_at:new Date(Date.now()+CHALLENGE_MS).toISOString()})
        return send(res,202,createChallenge(db,email,'login'))
      }
      if(path==='/api/registrations'&&method==='POST'){
        rateLimit(req,'register',10)
        const body=await readJson(req),name=text(body.full_name,120),email=text(body.email,254).toLowerCase(),code=text(body.invitation_code,80).replace(/\s+/g,'').toUpperCase()
        if(body.privacy_acknowledged!==true||body.assignment_confirmed!==true)fail(422,'CONSENT_REQUIRED','Acknowledge the privacy notice and confirm the invitation assignment before registering.')
        if(name.length<2||!emailPattern.test(email)||!code)fail(422,'REGISTRATION_INVALID','Provide a valid name, email address and invitation code.')
        const program=selectedOne(db,'SELECT registration_enabled,registration_opens_at,registration_closes_at FROM programmes WHERE id=?',DEMO_PROGRAMME_ID)
        if(!bool(program.registration_enabled)||program.registration_opens_at&&program.registration_opens_at>nowIso()||program.registration_closes_at&&program.registration_closes_at<nowIso())fail(403,'REGISTRATION_CLOSED','Registration is currently closed.')
        const invitation=validCode(db,code)
        if(selectedOne(db,'SELECT id FROM users WHERE email=?',email))fail(409,'EMAIL_REGISTERED','This email is already registered.')
        return send(res,202,createChallenge(db,email,'registration',{full_name:name,invitation_code_id:invitation.row.id}))
      }
      if((path==='/api/auth/verify'||path==='/api/registrations/verify')&&method==='POST'){
        rateLimit(req,'verify',20)
        const body=await readJson(req),challengeId=text(body.challenge_id,100),code=text(body.code,10)
        if(!challengeId||!/^\d{6}$/.test(code))fail(400,'CODE_INVALID','Enter the six-digit verification code.')
        const challenge=selectedOne(db,'SELECT * FROM auth_challenges WHERE id=?',challengeId)
        if(!challenge||challenge.consumed_at||Date.parse(challenge.expires_at)<=Date.now())fail(410,'CHALLENGE_EXPIRED','The verification challenge has expired. Request a new code.')
        if(challenge.attempts>=5)fail(429,'CHALLENGE_LOCKED','Too many incorrect codes. Request a new code.')
        if(challenge.code_hash!==hashValue(`${challenge.id}:${code}`)){db.prepare('UPDATE auth_challenges SET attempts=attempts+1 WHERE id=?').run(challengeId);fail(401,'CODE_INVALID','The verification code is incorrect.')}
        const created=tx(db,()=>{
          const fresh=selectedOne(db,'SELECT * FROM auth_challenges WHERE id=?',challengeId)
          if(!fresh||fresh.consumed_at||Date.parse(fresh.expires_at)<=Date.now())fail(410,'CHALLENGE_EXPIRED','The verification challenge has expired.')
          let userId
          if(fresh.purpose==='registration'){
            const payload=JSON.parse(fresh.registration_json??'{}')
            if(selectedOne(db,'SELECT id FROM users WHERE email=?',fresh.email))fail(409,'EMAIL_REGISTERED','This email is already registered.')
            const row=validateCodeRow(db,selectedOne(db,'SELECT * FROM invitation_codes WHERE id=? AND programme_id=?',payload.invitation_code_id,DEMO_PROGRAMME_ID))
            userId=newId('participant');const timestamp=nowIso()
            db.prepare('INSERT INTO users(id,full_name,email,status,email_verified_at,created_at,updated_at) VALUES(?,?,?,\'active\',?,?,?)').run(userId,payload.full_name,fresh.email,timestamp,timestamp,timestamp)
            db.prepare('INSERT INTO user_roles(user_id,role,programme_id) VALUES(?,\'participant\',?)').run(userId,DEMO_PROGRAMME_ID)
            const enrolId=`enrol-${userId}`
            db.prepare(`INSERT INTO programme_participants(id,programme_id,user_id,business_id,department_id,invitation_code_id,status,joined_at,updated_at)
              VALUES(?,?,?,?,?,?,\'active\',?,?)`).run(enrolId,DEMO_PROGRAMME_ID,userId,row.business_id,row.department_id,row.id,timestamp,timestamp)
            const changed=db.prepare('UPDATE invitation_codes SET usage_count=usage_count+1,updated_at=? WHERE id=? AND status=\'active\' AND (usage_limit IS NULL OR usage_count<usage_limit)').run(timestamp,row.id)
            if(changed.changes!==1)fail(409,'INVITATION_LIMIT_REACHED','This invitation code is no longer available.')
            db.prepare('INSERT INTO invitation_redemptions(id,invitation_code_id,programme_participant_id,redeemed_at) VALUES(?,?,?,?)').run(newId('redemption'),row.id,enrolId,timestamp)
            audit(db,{user_id:userId},'participant.registration','participant',userId,`Registered participant using invitation ${row.code_hint}`,null,null,{business_id:row.business_id,department_id:row.department_id},requestId)
          }else{
            const account=selectedOne(db,'SELECT id,status FROM users WHERE email=?',fresh.email)
            if(!account||account.status!=='active')fail(401,'ACCOUNT_UNAVAILABLE','This account is unavailable.')
            userId=account.id
          }
          db.prepare('UPDATE auth_challenges SET consumed_at=? WHERE id=?').run(nowIso(),challengeId)
          return {userId,session:makeSession(db,userId)}
        })
        mailbox.delete(challenge.email)
        const role=userRole(db,created.userId),headers={'Set-Cookie':setCookies(created.session,created.session.csrf)}
        return send(res,200,{user:getRoleView(db,{...created.session,user_id:created.userId,full_name:selectedOne(db,'SELECT full_name FROM users WHERE id=?',created.userId).full_name,email:challenge.email,role,enrol:selectedOne(db,'SELECT id,business_id,department_id,status FROM programme_participants WHERE programme_id=? AND user_id=?',DEMO_PROGRAMME_ID,created.userId)})},headers)
      }
      if(path==='/api/auth/me'&&method==='GET'){
        const u=requireUser(db,req),csrf=cookieMap(req).tadarus_csrf
        return send(res,200,{user:getRoleView(db,u),csrf_token:csrf})
      }
      if(path==='/api/auth/logout'&&method==='POST'){
        const u=requireUser(db,req);db.prepare('UPDATE sessions SET revoked_at=? WHERE token_hash=?').run(nowIso(),u.token_hash)
        return send(res,204,undefined,{'Set-Cookie':clearCookies()})
      }
      if(path==='/api/programme'&&method==='GET')return send(res,200,{programme:programmeRow(db),faqs:faqRows(db,!['programme_admin','super_admin'].includes(user?.role))})
      if(path==='/api/faqs'&&method==='GET')return send(res,200,{items:faqRows(db,!['programme_admin','super_admin'].includes(user?.role))})

      // Public hierarchy selectors expose active labels only.
      if(path==='/api/businesses'&&method==='GET'){
        const rows=orgRows(db).businesses.filter(x=>x.status==='active'||['programme_admin','super_admin'].includes(user?.role));return send(res,200,{items:rows})
      }
      if(path==='/api/departments'&&method==='GET'){
        const businessId=url.searchParams.get('business_id'),rows=orgRows(db).departments.filter(x=>(!businessId||x.businessId===businessId)&&(x.status==='active'||['programme_admin','super_admin'].includes(user?.role)));return send(res,200,{items:rows})
      }

      // Public invitation pre-validation is deliberately generic and never consumes a use.
      if(path==='/api/invitation-codes/validate'&&method==='POST'){
        rateLimit(req,'invite-validation',20);const b=await readJson(req)
        try{const {row}=validCode(db,b.code);const o=orgRows(db);return send(res,200,{valid:true,business:o.businesses.find(x=>x.id===row.business_id),department:o.departments.find(x=>x.id===row.department_id)})}
        catch{return send(res,200,{valid:false})}
      }
      if(path==='/api/invitation-codes'&&method==='GET'){requireAdmin(db,req);return send(res,200,{items:codeRows(db)})}
      if(path==='/api/participants'&&method==='GET'){
        const u=requireAdmin(db,req),rows=participantRows(db).filter(p=>(!url.searchParams.get('business_id')||p.businessId===url.searchParams.get('business_id'))&&(!url.searchParams.get('department_id')||p.departmentId===url.searchParams.get('department_id'))&&(!url.searchParams.get('status')||p.accountStatus===url.searchParams.get('status')))
        return send(res,200,{items:rows})
      }
      if(path==='/api/participants/me'&&method==='GET'){
        const u=requireParticipant(db,req);return send(res,200,{participant:currentParticipant(db,u)})
      }
      if(path==='/api/participants'&&method==='POST'){
        const u=requireAdmin(db,req),b=await readJson(req),email=text(b.email,254).toLowerCase(),name=text(b.full_name,120)
        if(!emailPattern.test(email)||name.length<2)fail(422,'PARTICIPANT_INVALID','Provide a valid name and email.')
        if(selectedOne(db,'SELECT id FROM users WHERE email=?',email))fail(409,'EMAIL_REGISTERED','This email is already registered.')
        const org=selectedOne(db,'SELECT d.id,d.business_id FROM departments d JOIN businesses b ON b.id=d.business_id WHERE d.id=? AND d.business_id=? AND d.status=\'active\' AND b.status=\'active\'',text(b.department_id,100),text(b.business_id,100))
        if(!org)fail(422,'ORGANISATION_INVALID','Select an active Department in the selected Business.')
        const id=newId('participant'),ts=nowIso()
        tx(db,()=>{db.prepare('INSERT INTO users(id,full_name,email,status,created_at,updated_at) VALUES(?,?,?,\'active\',?,?)').run(id,name,email,ts,ts);db.prepare('INSERT INTO user_roles(user_id,role,programme_id) VALUES(?,\'participant\',?)').run(id,DEMO_PROGRAMME_ID);db.prepare('INSERT INTO programme_participants(id,programme_id,user_id,business_id,department_id,status,joined_at,updated_at) VALUES(?,?,?,?,?,\'active\',?,?)').run(`enrol-${id}`,DEMO_PROGRAMME_ID,id,org.business_id,org.id,ts,ts);audit(db,u,'participant.create','participant',id,`Created participant ${name}`,null,null,{email,business_id:org.business_id,department_id:org.id},requestId)})
        return send(res,201,{participant:participantRows(db).find(p=>p.id===id)})
      }
      let match=path.match(/^\/api\/participants\/([^/]+)$/)
      if(match&&method==='GET'){const u=requireUser(db,req),target=match[1];if(u.role==='participant'&&target!==u.user_id)fail(404,'NOT_FOUND','Participant not found.');if(u.role!=='participant'&&!['programme_admin','super_admin'].includes(u.role))fail(403,'FORBIDDEN','Administrator access is required.');const p=participantRows(db).find(x=>x.id===target);if(!p)fail(404,'NOT_FOUND','Participant not found.');return send(res,200,{participant:p})}
      if(match&&method==='PATCH'){
        const u=requireUser(db,req),target=match[1],b=await readJson(req),self=u.role==='participant'&&target===u.user_id
        if(!self&&!['programme_admin','super_admin'].includes(u.role))fail(403,'FORBIDDEN','Administrator access is required.')
        const before=participantRows(db).find(x=>x.id===target);if(!before)fail(404,'NOT_FOUND','Participant not found.')
        const name=b.full_name===undefined?before.fullName:text(b.full_name,120);if(name.length<2)fail(422,'NAME_INVALID','Enter a valid name.')
        if(!self&&b.department_id&&b.business_id){const ok=selectedOne(db,'SELECT id FROM departments WHERE id=? AND business_id=? AND status=\'active\'',b.department_id,b.business_id);if(!ok)fail(422,'ORGANISATION_INVALID','Select a valid active Business and Department.')}
        const reason=self?null:requireReason(b),after=tx(db,()=>{db.prepare('UPDATE users SET full_name=?,updated_at=? WHERE id=?').run(name,nowIso(),target);if(!self&&b.department_id)db.prepare('UPDATE programme_participants SET business_id=?,department_id=?,updated_at=? WHERE programme_id=? AND user_id=?').run(b.business_id,b.department_id,nowIso(),DEMO_PROGRAMME_ID,target);audit(db,u,'participant.update','participant',target,`Updated participant ${name}`,reason,before,{...before,fullName:name,businessId:b.business_id??before.businessId,departmentId:b.department_id??before.departmentId},requestId);return participantRows(db).find(x=>x.id===target)})
        return send(res,200,{participant:after})
      }
      match=path.match(/^\/api\/participants\/([^/]+)\/status$/)
      if(match&&method==='PATCH'){
        const u=requireAdmin(db,req),target=match[1],b=await readJson(req),reason=requireReason(b);if(!['active','inactive'].includes(b.status))fail(422,'STATUS_INVALID','Status must be active or inactive.')
        const before=participantRows(db).find(x=>x.id===target);if(!before)fail(404,'NOT_FOUND','Participant not found.')
        tx(db,()=>{db.prepare('UPDATE users SET status=?,updated_at=? WHERE id=?').run(b.status,nowIso(),target);if(before.role==='participant')db.prepare('UPDATE programme_participants SET status=?,updated_at=? WHERE programme_id=? AND user_id=?').run(b.status,nowIso(),DEMO_PROGRAMME_ID,target);audit(db,u,'participant.status','participant',target,`${b.status==='active'?'Activated':'Deactivated'} ${before.fullName}`,reason,before,{...before,accountStatus:b.status},requestId)})
        return send(res,200,{participant:participantRows(db).find(x=>x.id===target)})
      }

      // Admin organisation writes
      if(path==='/api/businesses'&&method==='POST'){
        const u=requireAdmin(db,req),b=await readJson(req),name=text(b.name,120);if(name.length<2)fail(422,'NAME_INVALID','Business name is required.')
        const id=newId('business'),ts=nowIso();try{db.prepare('INSERT INTO businesses(id,name,description,status,created_at,updated_at) VALUES(?,?,?,\'active\',?,?)').run(id,name,text(b.description,500)||null,ts,ts)}catch(e){if(String(e).includes('UNIQUE'))fail(409,'BUSINESS_EXISTS','A Business with this name already exists.');throw e}
        audit(db,u,'business.create','business',id,`Created Business ${name}`,null,null,{id,name,status:'active'},requestId);return send(res,201,{business:orgRows(db).businesses.find(x=>x.id===id)})
      }
      match=path.match(/^\/api\/businesses\/([^/]+)$/)
      if(match&&method==='PATCH'){
        const u=requireAdmin(db,req),id=match[1],b=await readJson(req),old=selectedOne(db,'SELECT * FROM businesses WHERE id=?',id);if(!old)fail(404,'NOT_FOUND','Business not found.')
        const reason=requireReason(b),name=b.name===undefined?old.name:text(b.name,120),status=b.status??old.status;if(!['active','inactive'].includes(status)||name.length<2)fail(422,'BUSINESS_INVALID','Provide a valid name and status.')
        try{db.prepare('UPDATE businesses SET name=?,description=?,status=?,updated_at=? WHERE id=?').run(name,b.description===undefined?old.description:text(b.description,500)||null,status,nowIso(),id)}catch(e){if(String(e).includes('UNIQUE'))fail(409,'BUSINESS_EXISTS','A Business with this name already exists.');throw e}
        if(status==='inactive')tx(db,()=>{db.prepare('UPDATE departments SET status=\'inactive\',updated_at=? WHERE business_id=?').run(nowIso(),id);db.prepare('UPDATE invitation_codes SET status=\'inactive\',updated_at=? WHERE business_id=?').run(nowIso(),id)})
        audit(db,u,'business.update','business',id,`Updated Business ${name}`,reason,old,{id,name,status},requestId);return send(res,200,{business:orgRows(db).businesses.find(x=>x.id===id)})
      }
      if(path==='/api/departments'&&method==='POST'){
        const u=requireAdmin(db,req),b=await readJson(req),name=text(b.name,120),businessId=text(b.business_id,100)
        if(name.length<2||!selectedOne(db,'SELECT id FROM businesses WHERE id=? AND status=\'active\'',businessId))fail(422,'ORGANISATION_INVALID','Choose an active Business and enter a Department name.')
        const id=newId('department'),ts=nowIso();try{db.prepare('INSERT INTO departments(id,business_id,name,description,status,created_at,updated_at) VALUES(?,?,?,?,\'active\',?,?)').run(id,businessId,name,text(b.description,500)||null,ts,ts)}catch(e){if(String(e).includes('UNIQUE'))fail(409,'DEPARTMENT_EXISTS','This Department already exists under the Business.');throw e}
        audit(db,u,'department.create','department',id,`Created Department ${name}`,null,null,{id,businessId},requestId);return send(res,201,{department:orgRows(db).departments.find(x=>x.id===id)})
      }
      match=path.match(/^\/api\/departments\/([^/]+)$/)
      if(match&&method==='PATCH'){
        const u=requireAdmin(db,req),id=match[1],b=await readJson(req),old=selectedOne(db,'SELECT * FROM departments WHERE id=?',id);if(!old)fail(404,'NOT_FOUND','Department not found.')
        const reason=requireReason(b),name=b.name===undefined?old.name:text(b.name,120),status=b.status??old.status,businessId=b.business_id??old.business_id
        if(!['active','inactive'].includes(status)||name.length<2||!selectedOne(db,'SELECT id FROM businesses WHERE id=?',businessId))fail(422,'DEPARTMENT_INVALID','Department values are invalid.')
        const used=selectedOne(db,'SELECT 1 FROM programme_participants WHERE department_id=? UNION SELECT 1 FROM juzuk_allocations WHERE department_id=? UNION SELECT 1 FROM invitation_codes WHERE department_id=? LIMIT 1',id,id,id)
        if(used&&businessId!==old.business_id)fail(409,'DEPARTMENT_IN_USE','Business mapping cannot change while records reference this Department.')
        try{db.prepare('UPDATE departments SET business_id=?,name=?,description=?,status=?,updated_at=? WHERE id=?').run(businessId,name,b.description===undefined?old.description:text(b.description,500)||null,status,nowIso(),id)}catch(e){if(String(e).includes('UNIQUE'))fail(409,'DEPARTMENT_EXISTS','This Department already exists under the Business.');throw e}
        if(status==='inactive')db.prepare('UPDATE invitation_codes SET status=\'inactive\',updated_at=? WHERE department_id=?').run(nowIso(),id)
        audit(db,u,'department.update','department',id,`Updated Department ${name}`,reason,old,{id,businessId,name,status},requestId);return send(res,200,{department:orgRows(db).departments.find(x=>x.id===id)})
      }

      // Invitation administration; raw codes are returned only once at creation.
      if(path==='/api/invitation-codes'&&method==='POST'){
        const u=requireAdmin(db,req),b=await readJson(req),code=text(b.code,80).replace(/\s+/g,'').toUpperCase(),businessId=text(b.business_id,100),departmentId=text(b.department_id,100),limit=intOrNull(b.usage_limit),expiry=b.expiry_date?text(b.expiry_date,10):null
        if(!/^[A-Z0-9]+(?:-[A-Z0-9]+)+$/.test(code)||!Number.isInteger(limit)&&limit!==null)fail(422,'INVITATION_INVALID','Invitation values are invalid.')
        const org=selectedOne(db,'SELECT d.id FROM departments d JOIN businesses b ON b.id=d.business_id WHERE d.id=? AND d.business_id=? AND d.status=\'active\' AND b.status=\'active\'',departmentId,businessId);if(!org)fail(422,'ORGANISATION_INVALID','Choose an active Business and Department.')
        const id=newId('invite'),ts=nowIso();try{db.prepare('INSERT INTO invitation_codes(id,programme_id,code_hash,code_hint,business_id,department_id,usage_limit,usage_count,expiry_date,status,description,created_at,updated_at) VALUES(?,?,?,?,?,?,?,0,?,\'active\',?,?,?)').run(id,DEMO_PROGRAMME_ID,hashValue(code),code.slice(-3),businessId,departmentId,limit,expiry,text(b.description,500)||null,ts,ts)}catch(e){if(String(e).includes('UNIQUE'))fail(409,'INVITATION_EXISTS','This invitation code already exists.');throw e}
        audit(db,u,'invitation.create','invitation',id,'Created invitation code',null,null,{businessId,departmentId,expiry,limit},requestId);return send(res,201,{invitationCode:{...codeRows(db).find(x=>x.id===id),code}})
      }
      match=path.match(/^\/api\/invitation-codes\/([^/]+)$/)
      if(match&&method==='PATCH'){
        const u=requireAdmin(db,req),id=match[1],b=await readJson(req),old=selectedOne(db,'SELECT * FROM invitation_codes WHERE id=?',id);if(!old)fail(404,'NOT_FOUND','Invitation code not found.')
        const reason=requireReason(b),limit=b.usage_limit===undefined?old.usage_limit:intOrNull(b.usage_limit),status=b.status??old.status,expiry=b.expiry_date===undefined?old.expiry_date:b.expiry_date||null
        if(limit!==null&&(!Number.isInteger(limit)||limit<old.usage_count)||!['active','inactive'].includes(status)||status==='active'&&(old.revoked_at||!selectedOne(db,'SELECT 1 FROM businesses b JOIN departments d ON d.business_id=b.id WHERE b.id=? AND d.id=? AND b.status=\'active\' AND d.status=\'active\'',old.business_id,old.department_id)))fail(422,'INVITATION_INVALID','Invitation settings are invalid.')
        db.prepare('UPDATE invitation_codes SET usage_limit=?,expiry_date=?,status=?,description=?,revoked_at=?,updated_at=? WHERE id=?').run(limit,expiry,status,b.description===undefined?old.description:text(b.description,500)||null,status==='inactive'?old.revoked_at??null:old.revoked_at,nowIso(),id)
        audit(db,u,'invitation.update','invitation',id,'Updated invitation code settings',reason,{usage_limit:old.usage_limit,status:old.status,expiry_date:old.expiry_date},{usage_limit:limit,status,expiry_date:expiry},requestId)
        return send(res,200,{invitationCode:codeRows(db).find(x=>x.id===id)})
      }

      if(path==='/api/allocations'&&method==='GET'){
        const u=requireUser(db,req);let rows=allocationRows(db)
        if(u.role==='participant')rows=rows.filter(a=>a.participantId===u.user_id||a.businessId===u.enrol?.business_id&&a.departmentId===u.enrol?.department_id)
        else if(!['programme_admin','super_admin'].includes(u.role))fail(403,'FORBIDDEN','Access is not permitted.')
        return send(res,200,{items:rows})
      }
      if(path==='/api/allocations'&&method==='POST'){
        const u=requireAdmin(db,req),b=await readJson(req),type=b.allocation_type,juzuk=Number(b.juzuk_number),businessId=text(b.business_id,100),departmentId=text(b.department_id,100),participantId=b.participant_id?text(b.participant_id,100):null
        if(!['individual','group'].includes(type)||!Number.isInteger(juzuk)||juzuk<1||juzuk>30)fail(422,'ALLOCATION_INVALID','Allocation type or Juzuk number is invalid.')
        const org=selectedOne(db,'SELECT id FROM departments WHERE id=? AND business_id=? AND status=\'active\'',departmentId,businessId);if(!org)fail(422,'ORGANISATION_INVALID','Select an active Department in the selected Business.')
        let person=null;if(type==='individual'){person=selectedOne(db,'SELECT pp.id FROM programme_participants pp JOIN users u ON u.id=pp.user_id WHERE u.id=? AND pp.programme_id=? AND pp.business_id=? AND pp.department_id=? AND pp.status=\'active\' AND u.status=\'active\'',participantId,DEMO_PROGRAMME_ID,businessId,departmentId);if(!person)fail(422,'PARTICIPANT_INVALID','Select an active participant from this Department.')}
        const id=newId('allocation'),ts=nowIso();try{db.prepare('INSERT INTO juzuk_allocations(id,programme_id,allocation_type,participant_id,business_id,department_id,juzuk_number,status,created_at,updated_at) VALUES(?,?,?,?,?,?,?,\'available\',?,?)').run(id,DEMO_PROGRAMME_ID,type,person?.id??null,businessId,departmentId,juzuk,ts,ts)}catch(e){if(String(e).includes('UNIQUE'))fail(409,'ALLOCATION_EXISTS','This Juzuk is already allocated in this scope.');throw e}
        audit(db,u,'allocation.create','allocation',id,'Created Juzuk allocation',null,null,{type,businessId,departmentId,juzuk},requestId);return send(res,201,{allocation:allocationRows(db).find(x=>x.id===id)})
      }
      if(path==='/api/allocations/claim'&&method==='POST'){
        const u=requireParticipant(db,req),b=await readJson(req),id=text(b.allocation_id,100)
        const result=tx(db,()=>{
          const a=selectedOne(db,'SELECT * FROM juzuk_allocations WHERE id=? AND programme_id=?',id,DEMO_PROGRAMME_ID)
          if(!a||a.allocation_type!=='group'||a.status!=='available'||a.business_id!==u.enrol.business_id||a.department_id!==u.enrol.department_id)fail(409,'ALLOCATION_UNAVAILABLE','This shared Juzuk is no longer available.')
          const changed=db.prepare("UPDATE juzuk_allocations SET status='in-progress',assigned_date=?,updated_at=? WHERE id=? AND status='available'").run(today(),nowIso(),id)
          if(changed.changes!==1)fail(409,'ALLOCATION_UNAVAILABLE','This shared Juzuk is no longer available.')
          db.prepare('INSERT INTO team_claims(id,allocation_id,programme_participant_id,claimed_at) VALUES(?,?,?,?)').run(newId('claim'),id,u.enrol.id,nowIso())
          audit(db,u,'allocation.claim','allocation',id,`Claimed Juzuk ${a.juzuk_number}`,null,null,{participantId:u.user_id},requestId)
        })
        return send(res,200,{allocation:allocationRows(db).find(x=>x.id===id)})
      }
      if(path==='/api/allocations/release'&&method==='POST'){
        const u=requireParticipant(db,req),b=await readJson(req),id=text(b.allocation_id,100)
        tx(db,()=>{const a=selectedOne(db,'SELECT * FROM juzuk_allocations WHERE id=?',id);const claim=selectedOne(db,'SELECT tc.* FROM team_claims tc JOIN programme_participants pp ON pp.id=tc.programme_participant_id WHERE tc.allocation_id=? AND tc.released_at IS NULL AND pp.user_id=?',id,u.user_id);if(!a||a.status!=='in-progress'||!claim)fail(409,'CLAIM_UNAVAILABLE','This claim cannot be released.');db.prepare('UPDATE team_claims SET released_at=? WHERE id=?').run(nowIso(),claim.id);db.prepare("UPDATE juzuk_allocations SET status='available',assigned_date=NULL,updated_at=? WHERE id=?").run(nowIso(),id);audit(db,u,'allocation.release','allocation',id,`Released Juzuk ${a.juzuk_number}`,null,null,null,requestId)})
        return send(res,200,{allocation:allocationRows(db).find(x=>x.id===id)})
      }
      match=path.match(/^\/api\/allocations\/([^/]+)$/)
      if(match&&method==='PATCH'){
        const u=requireAdmin(db,req),id=match[1],b=await readJson(req),a=selectedOne(db,'SELECT * FROM juzuk_allocations WHERE id=?',id);if(!a)fail(404,'NOT_FOUND','Allocation not found.')
        const reason=requireReason(b)
        if(a.allocation_type==='individual'&&(b.participant_id!==undefined||b.juzuk_number!==undefined)){
          if(a.status!=='available')fail(409,'ALLOCATION_NOT_PENDING','Only an unclaimed pending allocation can be reassigned.')
          const number=b.juzuk_number===undefined?a.juzuk_number:Number(b.juzuk_number),participant=text(b.participant_id,100)
          if(!Number.isInteger(number)||number<1||number>30)fail(422,'ALLOCATION_INVALID','Juzuk number must be between 1 and 30.')
          const person=selectedOne(db,'SELECT pp.id,pp.business_id,pp.department_id FROM programme_participants pp JOIN users u ON u.id=pp.user_id WHERE u.id=? AND pp.programme_id=? AND pp.status=\'active\' AND u.status=\'active\'',participant,DEMO_PROGRAMME_ID)
          if(!person)fail(422,'PARTICIPANT_INVALID','Select an active participant.')
          try{tx(db,()=>{db.prepare('UPDATE juzuk_allocations SET participant_id=?,business_id=?,department_id=?,juzuk_number=?,updated_at=? WHERE id=?').run(person.id,person.business_id,person.department_id,number,nowIso(),id);audit(db,u,'allocation.individual.reassign','allocation',id,'Reassigned pending individual Juzuk',reason,a,{participant_id:participant,juzuk_number:number},requestId)})}catch(e){if(String(e).includes('UNIQUE'))fail(409,'ALLOCATION_EXISTS','This Juzuk is already allocated in this scope.');throw e}
          return send(res,200,{allocation:allocationRows(db).find(x=>x.id===id)})
        }
        if(b.action==='release'){
          if(a.status==='completed')fail(409,'ALLOCATION_COMPLETED','Completed allocation cannot be released.')
          tx(db,()=>{db.prepare('UPDATE team_claims SET released_at=?,released_by=?,release_reason=? WHERE allocation_id=? AND released_at IS NULL').run(nowIso(),u.user_id,reason,id);db.prepare("UPDATE juzuk_allocations SET status='available',assigned_date=NULL,updated_at=? WHERE id=?").run(nowIso(),id);audit(db,u,'allocation.admin_release','allocation',id,'Administrator released shared Juzuk',reason,a,{status:'available'},requestId)})
          return send(res,200,{allocation:allocationRows(db).find(x=>x.id===id)})
        }
        if(b.status&&!['available','assigned','in-progress','completed'].includes(b.status))fail(422,'STATUS_INVALID','Allocation status is invalid.')
        if(b.status==='completed')fail(422,'USE_READING_LOG','Record completion through the reading correction workflow.')
        const status=b.status??a.status
        db.prepare('UPDATE juzuk_allocations SET status=?,updated_at=? WHERE id=?').run(status,nowIso(),id);audit(db,u,'allocation.update','allocation',id,'Updated allocation status',reason,a,{...a,status},requestId);return send(res,200,{allocation:allocationRows(db).find(x=>x.id===id)})
      }

      if(path==='/api/reading-logs/me'&&method==='GET'){const u=requireParticipant(db,req);return send(res,200,{items:readingRows(db,'me',u)})}
      if(path==='/api/reading-logs/team'&&method==='GET'){const u=requireParticipant(db,req);return send(res,200,{items:readingRows(db,'team',u)})}
      if(path==='/api/reading-logs'&&method==='GET'){requireAdmin(db,req);return send(res,200,{items:readingRows(db)})}
      if(path==='/api/reading-logs'&&method==='POST'){
        const u=requireParticipant(db,req),b=await readJson(req),allocationId=text(b.allocation_id,100),completion=text(b.completion_date,10)
        if(b.self_verified!==true||!/^\d{4}-\d\d-\d\d$/.test(completion)||Number.isNaN(Date.parse(`${completion}T00:00:00Z`))||completion>today())fail(422,'READING_INVALID','Confirm the self-verification declaration and enter a valid completion date.')
        let record
        tx(db,()=>{
          const a=selectedOne(db,'SELECT * FROM juzuk_allocations WHERE id=? AND programme_id=?',allocationId,DEMO_PROGRAMME_ID)
          const activeClaim=a?.allocation_type==='group'?selectedOne(db,'SELECT tc.id FROM team_claims tc WHERE tc.allocation_id=? AND tc.programme_participant_id=? AND tc.released_at IS NULL',allocationId,u.enrol.id):null
          if(selectedOne(db,'SELECT id FROM reading_logs WHERE allocation_id=?',allocationId))fail(409,'ALREADY_COMPLETED','This allocation already has a completion record.')
          const owns=a?.allocation_type==='individual'?a.participant_id===u.enrol.id:!!activeClaim
          if(!a||a.business_id!==u.enrol.business_id||a.department_id!==u.enrol.department_id||!owns||!['assigned','in-progress'].includes(a.status))fail(403,'ALLOCATION_NOT_OWNED','This allocation cannot be completed by your account.')
          const timestamp=nowIso(),id=newId('reading')
          db.prepare('INSERT INTO reading_logs(id,programme_id,participant_id,allocation_id,juzuk_number,allocation_type,completion_date,self_verified,self_verified_at,created_at) VALUES(?,?,?,?,?,?,?,1,?,?)').run(id,DEMO_PROGRAMME_ID,u.enrol.id,a.id,a.juzuk_number,a.allocation_type,completion,timestamp,timestamp)
          db.prepare("UPDATE juzuk_allocations SET status='completed',completed_at=?,updated_at=? WHERE id=?").run(completion,timestamp,a.id)
          audit(db,u,'reading.complete','reading_log',id,`Self-verified completion of Juzuk ${a.juzuk_number}`,null,null,{allocation_id:a.id,completion_date:completion,self_verified:true},requestId)
          record={id,participantId:u.user_id,allocationId:a.id,juzukNumber:a.juzuk_number,allocationType:a.allocation_type,completionDate:completion,selfVerified:true,createdAt:timestamp}
        })
        return send(res,201,{readingLog:record})
      }
      match=path.match(/^\/api\/reading-logs\/([^/]+)\/corrections$/)
      if(match&&method==='POST'){
        const u=requireAdmin(db,req),b=await readJson(req),reason=requireReason(b),id=match[1],old=selectedOne(db,'SELECT * FROM reading_logs WHERE id=?',id);if(!old)fail(404,'NOT_FOUND','Reading record not found.')
        const date=text(b.completion_date,10);if(!/^\d{4}-\d\d-\d\d$/.test(date)||date>today()||Number.isNaN(Date.parse(`${date}T00:00:00Z`)))fail(422,'DATE_INVALID','Use a valid completion date not later than today.')
        tx(db,()=>{db.prepare('INSERT INTO reading_corrections(id,reading_log_id,actor_id,previous_value,new_value,reason,created_at) VALUES(?,?,?,?,?,?,?)').run(newId('correction'),id,u.user_id,old.completion_date,date,reason,nowIso());db.prepare('UPDATE reading_logs SET completion_date=? WHERE id=?').run(date,id);db.prepare('UPDATE juzuk_allocations SET completed_at=?,updated_at=? WHERE id=?').run(date,nowIso(),old.allocation_id);audit(db,u,'reading.correct','reading_log',id,'Corrected self-reported completion date',reason,{completion_date:old.completion_date},{completion_date:date},requestId)})
        return send(res,200,{readingLog:readingRows(db).find(x=>x.id===old.id)})
      }

      if(path==='/api/programme-settings'&&method==='GET')return send(res,200,{programme:programmeRow(db)})
      if(path==='/api/programme-settings'&&method==='PATCH'){
        const u=requireAdmin(db,req),b=await readJson(req),reason=requireReason(b),old=programmeRow(db),p=b.programme??b
        const name=text(p.name??old.name,160),status=p.status??old.status;if(name.length<2||!['upcoming','active','completed'].includes(status))fail(422,'PROGRAMME_INVALID','Programme name or status is invalid.')
        tx(db,()=>{db.prepare(`UPDATE programmes SET name=?,tagline=?,description=?,status=?,start_date=?,end_date=?,registration_enabled=?,individual_allocation_enabled=?,group_allocation_enabled=?,self_verification_text=?,updated_at=? WHERE id=?`).run(name,text(p.tagline??old.tagline,300)||null,text(p.description??old.description,1000)||null,status,p.startDate??old.startDate,p.endDate??old.endDate,p.registrationEnabled===undefined?Number(old.registrationEnabled):Number(!!p.registrationEnabled),p.individualAllocationEnabled===undefined?Number(old.individualAllocationEnabled):Number(!!p.individualAllocationEnabled),p.groupAllocationEnabled===undefined?Number(old.groupAllocationEnabled):Number(!!p.groupAllocationEnabled),text(p.selfVerificationText??old.selfVerificationText,500),nowIso(),DEMO_PROGRAMME_ID)
          const vis=p.leaderboardVisibility??old.leaderboardVisibility
          db.prepare('UPDATE programme_settings SET leaderboard_overall=?,leaderboard_business=?,leaderboard_department=?,leaderboard_individual=?,updated_at=? WHERE programme_id=?').run(Number(!!vis.overall),Number(!!vis.business),Number(!!vis.department),Number(!!vis.individual),nowIso(),DEMO_PROGRAMME_ID)
          audit(db,u,'programme.settings','programme',DEMO_PROGRAMME_ID,'Updated programme settings',reason,old,programmeRow(db),requestId)})
        return send(res,200,{programme:programmeRow(db)})
      }
      if(path==='/api/faqs'&&method==='POST'){
        const u=requireAdmin(db,req),b=await readJson(req),q=text(b.question,300),a=text(b.answer,2000);if(q.length<3||a.length<3)fail(422,'FAQ_INVALID','Question and answer are required.')
        const id=newId('faq'),order=Number.isInteger(b.order)?b.order:(faqRows(db).length+1);db.prepare('INSERT INTO faqs(id,programme_id,question,answer,active,display_order,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?)').run(id,DEMO_PROGRAMME_ID,q,a,b.active===false?0:1,order,nowIso(),nowIso());audit(db,u,'faq.create','faq',id,'Created FAQ entry',null,null,{question:q,order},requestId);return send(res,201,{faq:faqRows(db).find(x=>x.id===id)})
      }
      match=path.match(/^\/api\/faqs\/([^/]+)$/)
      if(match&&method==='PATCH'){
        const u=requireAdmin(db,req),b=await readJson(req),id=match[1],old=selectedOne(db,'SELECT * FROM faqs WHERE id=? AND programme_id=?',id,DEMO_PROGRAMME_ID);if(!old)fail(404,'NOT_FOUND','FAQ not found.')
        const q=b.question===undefined?old.question:text(b.question,300),a=b.answer===undefined?old.answer:text(b.answer,2000),active=b.active===undefined?bool(old.active):!!b.active,order=Number.isInteger(b.order)?b.order:old.display_order
        if(q.length<3||a.length<3)fail(422,'FAQ_INVALID','Question and answer are required.')
        db.prepare('UPDATE faqs SET question=?,answer=?,active=?,display_order=?,updated_at=? WHERE id=?').run(q,a,Number(active),order,nowIso(),id);audit(db,u,'faq.update','faq',id,'Updated FAQ entry',requireReason(b),old,{question:q,answer:a,active,order},requestId);return send(res,200,{faq:faqRows(db).find(x=>x.id===id)})
      }

      if(path==='/api/audit-logs'&&method==='GET'){
        requireAdmin(db,req);const rows=db.prepare('SELECT * FROM audit_logs WHERE programme_id=? ORDER BY created_at DESC LIMIT 500').all(DEMO_PROGRAMME_ID).map(a=>({id:a.id,adminId:a.actor_id??'system',adminName:db.prepare('SELECT full_name FROM users WHERE id=?').get(a.actor_id)?.full_name??'Programme system',actionType:a.action_type,targetId:a.target_id,timestamp:a.created_at,description:a.description,reason:a.reason??undefined,before:a.previous_value?JSON.parse(a.previous_value):undefined,after:a.new_value?JSON.parse(a.new_value):undefined}));return send(res,200,{items:rows})
      }
      if(path==='/api/reports/export'&&method==='GET'){
        requireAdmin(db,req);const kind=url.searchParams.get('type')??'participants';let rows,headers
        if(kind==='reading'){headers=['Participant ID','Juzuk','Allocation Type','Completion Date','Self Verified'];rows=readingRows(db).map(r=>[r.participantId,r.juzukNumber,r.allocationType,r.completionDate,r.selfVerified])}
        else if(kind==='allocations'){headers=['Allocation ID','Type','Participant ID','Business ID','Department ID','Juzuk','Status','Completed Date'];rows=allocationRows(db).map(a=>[a.id,a.allocationType,a.participantId??'',a.businessId,a.departmentId,a.juzukNumber,a.status,a.completedDate??''])}
        else {headers=['Participant ID','Full Name','Email','Business ID','Department ID','Status'];rows=participantRows(db).filter(p=>p.role==='participant').map(p=>[p.id,p.fullName,p.email,p.businessId??'',p.departmentId??'',p.accountStatus])}
        const csv=[headers,...rows].map(row=>row.map(v=>{let value=String(v??'');if(/^[\s]*[=+@-]/.test(value))value=`'${value}`;return `"${value.replaceAll('"','""')}"`}).join(',')).join('\r\n')
        return send(res,200,{filename:`tadarus-${kind}.csv`,csv})
      }

      const lb=path.match(/^\/api\/leaderboard\/(business|departments|individual)$/)
      if(lb&&method==='GET'){
        const u=sessionUser(db,req),category=lb[1]==='business'?'business':lb[1]==='departments'?'department':'individual',visibility=programmeRow(db).leaderboardVisibility
        if(!visibility[category]&&!['programme_admin','super_admin'].includes(u?.role))fail(404,'NOT_FOUND','Leaderboard category is not available.')
        const data=analyticsData(db,analyticsFilter(url)),items=category==='business'?data.businesses:category==='department'?data.departments:data.individuals
        const publicItems=items.map(row=>({rank:row.rank,id:row.id,name:row.name,businessId:row.businessId,departmentId:row.departmentId,total:row.total,completed:row.completed,remaining:row.remaining,percent:row.percent,participants:row.participants,departments:row.departments}))
        return send(res,200,{category,items:publicItems,generated_at:nowIso()})
      }
      if(path==='/api/analytics/overview'&&method==='GET'){
        requireAdmin(db,req);const data=analyticsData(db,analyticsFilter(url));return send(res,200,{...data,validLogs:undefined,generated_at:nowIso()})
      }
      if(path==='/api/analytics/reading-progress'&&method==='GET'){
        requireAdmin(db,req);const data=analyticsData(db,analyticsFilter(url));return send(res,200,{daily_activity:data.dailyActivity,registrations:data.registrations,reading_participants:data.readingParticipants,participants_with_reading:data.participantsWithReading,participants_without_reading:data.participantsWithoutReading,generated_at:nowIso()})
      }

      if(path==='/api/dev/reset'&&method==='POST'){
        if(!['development','test'].includes(process.env.NODE_ENV))fail(404,'NOT_FOUND','Resource not found.')
        const u=requireAdmin(db,req),b=await readJson(req);if(b.confirm!=='RESET_DEMO_ONLY')fail(400,'CONFIRMATION_REQUIRED','Explicit development reset confirmation is required.')
        // Development-only full seed reset: preserve schema, replace all demo rows, revoke sessions.
        tx(db,()=>{db.exec('DELETE FROM sessions; DELETE FROM audit_logs; DELETE FROM reading_corrections; DELETE FROM reading_logs; DELETE FROM team_claims; DELETE FROM juzuk_allocations; DELETE FROM invitation_redemptions; DELETE FROM invitation_codes; DELETE FROM programme_participants; DELETE FROM user_roles; DELETE FROM faqs; DELETE FROM programme_settings; DELETE FROM programmes; DELETE FROM departments; DELETE FROM businesses; DELETE FROM users;');seedDatabase(db)})
        return send(res,200,{reset:true,notice:'Fictional development seed data was restored.'},{'Set-Cookie':clearCookies()})
      }
      if(path.startsWith('/api/'))fail(404,'NOT_FOUND','API endpoint not found.')
      fail(404,'NOT_FOUND','Resource not found.')
    }catch(error){sendError(res,error,newId('req'))}
  }
  const server=createServer((req,res)=>{void handler(req,res)})
  server.on('close',()=>{if(!providedDb)db.close()})
  return server
}

if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
  if(process.env.NODE_ENV==='production')throw new Error('This backend is development-only and refuses NODE_ENV=production.')
  const server=createAppServer(),port=Number(process.env.API_PORT??4174),host=process.env.API_HOST??'127.0.0.1'
  server.listen(port,host,()=>console.log(`Tadarus development API listening at http://${host}:${port}`))
  const stop=()=>server.close(()=>process.exit(0));process.on('SIGINT',stop);process.on('SIGTERM',stop)
}
