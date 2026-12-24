import { useEffect, useState, type FormEvent } from 'react'
import { ArrowLeft, ArrowRight, ArrowUpRight, Check, CircleAlert, LockKeyhole, ShieldCheck, Sparkles } from 'lucide-react'
import type { ReactNode } from 'react'
import { normalizeCode, normalizeEmail, validEmail } from '../lib/auth'
import { clearSession, getBusinesses, getCurrentParticipant, getDepartments, getLastRegistrationId, getParticipants, getSession, loadRemoteState, resetDemoData } from '../lib/storage'
import { apiJson, getDevelopmentCode } from '../lib/api'

function AuthShell({ children, mode }: { children: ReactNode; mode: 'register' | 'login' | 'success' | 'protected' }) {
  return <><div className="auth-top"><a className="auth-back" href="/"><ArrowLeft size={15}/> Back to home</a><span className="auth-secure"><ShieldCheck size={14}/> PRIVATE DEMONSTRATION</span></div><main className={`auth-page auth-${mode}`}><div className="auth-main">{children}</div><aside className="auth-aside"><div className="auth-aside-pattern"/><div className="auth-aside-content"><span className="auth-symbol">âœ³</span><span className="eyebrow">A SHARED JOURNEY</span><h2>Make space<br/>for <em>meaning.</em></h2><p>A little time in reflection can bring us closer to ourselves, to one another, and to a shared purpose.</p><div className="auth-quote"><span>â€œ</span><p>Together in Recitation,<br/>United in Purpose.</p><small>PETRONAS TADARUS CHALLENGE</small></div></div><span className="auth-aside-foot">RAMADAN Â· 1447 AH <i/> CONCEPT PREVIEW</span></aside></main></>
}
function Notice({ children, tone = 'error' }: { children: ReactNode; tone?: 'error' | 'success' }) { return <div className={`auth-notice notice-${tone}`} role="status">{tone === 'success' ? <Check size={16}/> : <CircleAlert size={16}/>}<span>{children}</span></div> }
function DemoTools() {
  if (!import.meta.env.DEV) return null
  return <div className="demo-tools"><span>DEVELOPMENT DEMO</span><button onClick={async() => { if (window.confirm('Reset the isolated development database to fictional seed data?')) { try{await resetDemoData();window.location.assign('/login')}catch{window.alert('The development database could not be reset.')} } }}>Reset Demo Environment</button></div>
}

export function RegistrationPage() {
  const [fullName,setFullName]=useState(''),[email,setEmail]=useState(''),[code,setCode]=useState('')
  const [privacy,setPrivacy]=useState(false),[assignmentConfirmed,setAssignmentConfirmed]=useState(false)
  const [checking,setChecking]=useState(false),[saving,setSaving]=useState(false)
  const [invitation,setInvitation]=useState<{ok:true;code:string;businessId:string;departmentId:string;businessName:string;departmentName:string}|{ok:false}|null>(null)
  const [challengeId,setChallengeId]=useState(''),[verification,setVerification]=useState(''),[devCode,setDevCode]=useState('')
  const [errors,setErrors]=useState<{name?:string;email?:string;code?:string;privacy?:string;assignment?:string}>({}),[notice,setNotice]=useState('')
  const codeIsValid=invitation?.ok===true
  const verify=async()=>{
    setNotice('');setInvitation(null);setAssignmentConfirmed(false);setChecking(true)
    try{const result=await apiJson<{valid:boolean;business?:{id:string;name:string};department?:{id:string;name:string}}>('/api/invitation-codes/validate','POST',{code:normalizeCode(code)})
      if(result.valid&&result.business&&result.department){setInvitation({ok:true,code:normalizeCode(code),businessId:result.business.id,departmentId:result.department.id,businessName:result.business.name,departmentName:result.department.name});setErrors(current=>({...current,code:undefined}))}
      else{setInvitation({ok:false});setErrors(current=>({...current,code:'This invitation code is unavailable. Check the code or contact your programme coordinator.'}))}
    }catch(e){setErrors(current=>({...current,code:e instanceof Error?e.message:'The local API could not validate this code.'}))}finally{setChecking(false)}
  }
  const submit=async(event:FormEvent)=>{
    event.preventDefault();setNotice('');setSaving(true)
    try{
      if(challengeId){
        const result=await apiJson<{user:{id:string}}>('/api/registrations/verify','POST',{challenge_id:challengeId,code:verification})
        sessionStorage.setItem('tadarus_last_registration_id',result.user.id);await loadRemoteState();window.location.assign('/register/success');return
      }
      const next:typeof errors={};if(fullName.trim().length<2)next.name='Enter your full name (at least 2 characters).';if(!validEmail(email))next.email='Enter a valid email address.'
      if(!codeIsValid)next.code='Verify a valid invitation code before continuing.';if(codeIsValid&&!assignmentConfirmed)next.assignment='Confirm your Business and Department assignment to continue.';if(!privacy)next.privacy='Please acknowledge the privacy notice to continue.'
      setErrors(next);if(Object.keys(next).length){setSaving(false);return}
      const result=await apiJson<{challenge_id:string}>('/api/registrations','POST',{full_name:fullName.trim(),email:normalizeEmail(email),invitation_code:codeIsValid?invitation.code:code,privacy_acknowledged:privacy,assignment_confirmed:assignmentConfirmed})
      setChallengeId(result.challenge_id);setNotice('A verification code was placed in the local development mailbox.')
      try{const mailbox=await getDevelopmentCode(normalizeEmail(email));setDevCode(mailbox.code)}catch{setDevCode('Use the local development mailbox endpoint or server console.')}
    }catch(e){setNotice(e instanceof Error?e.message:'Registration could not be completed. Please retry.')}finally{setSaving(false)}
  }
  return <AuthShell mode="register"><div className="auth-form-wrap"><div className="auth-kicker"><span className="auth-step">01</span> YOUR JOURNEY STARTS HERE</div><h1>Join the<br/><em>challenge.</em></h1><p className="auth-intro">Be part of a collective journey of Quran recitation. Register with your email and invitation code.</p><div className="auth-progress"><i className="current"/><i/><i/></div><div className="auth-progress-label"><span>{challengeId?'EMAIL VERIFICATION':'YOUR DETAILS'}</span><span>{challengeId?'STEP 2 OF 3':'STEP 1 OF 3'}</span></div>
  <form className="auth-form" onSubmit={submit} noValidate>{!challengeId?<>
    <label className="auth-field"><span>Full name</span><input value={fullName} onChange={e=>setFullName(e.target.value)} placeholder="Your name as you'd like it shown" autoComplete="name" aria-invalid={!!errors.name}/>{errors.name&&<small className="field-error">{errors.name}</small>}</label>
    <label className="auth-field"><span>Email address</span><input value={email} onChange={e=>setEmail(e.target.value)} placeholder="name@example.test" type="email" autoComplete="email" aria-invalid={!!errors.email}/>{errors.email&&<small className="field-error">{errors.email}</small>}</label>
    <label className="auth-field"><span>Invitation code <small>ASSIGNMENT REQUIRED</small></span><div className={`code-control ${codeIsValid?'code-verified':''}`}><input value={code} onChange={e=>{setCode(normalizeCode(e.target.value));setInvitation(null);setAssignmentConfirmed(false);setErrors(current=>({...current,code:undefined,assignment:undefined}))}} placeholder="e.g. DOWN26-OPS" autoCapitalize="characters" autoComplete="off" aria-invalid={!!errors.code}/><button type="button" onClick={verify} disabled={checking||!code.trim()}>{checking?<span className="spinner"/>:'Verify code'}</button></div>{errors.code&&<small className="field-error">{errors.code}</small>}<small className="field-hint">Use a fictional demo code for this isolated local environment.</small></label>
    {codeIsValid&&invitation?.ok&&<div className="assignment-card"><div className="assignment-top"><span className="verified-icon"><Check size={14}/></span><span><b>Invitation code verified</b><small>Your team is assigned through this code</small></span><span className="verified-pill">VERIFIED</span></div><div className="assignment-values"><div><span>BUSINESS</span><b>{invitation.businessName}</b></div><ArrowRight size={15}/><div><span>DEPARTMENT</span><b>{invitation.departmentName}</b></div></div><label className="assignment-confirm"><input type="checkbox" checked={assignmentConfirmed} onChange={e=>setAssignmentConfirmed(e.target.checked)}/><span>I confirm this is my Business and Department team.</span></label>{errors.assignment&&<small className="field-error">{errors.assignment}</small>}</div>}
    <label className="privacy-check"><input type="checkbox" checked={privacy} onChange={e=>setPrivacy(e.target.checked)}/><span>I acknowledge the <a href="#privacy" onClick={e=>{e.preventDefault();setNotice('Development demonstration: registration details are stored by the local backend.')}}>Privacy Notice</a> and consent to the use of my registration details for this programme.</span></label>{errors.privacy&&<small className="field-error privacy-error">{errors.privacy}</small>}
    <button className="button button-primary auth-submit" type="submit" disabled={saving}>{saving?<><span className="spinner spinner-light"/> Sending verification</>:'Continue registration'}{!saving&&<ArrowUpRight size={16}/>}</button>
  </>:<><div className="verification-card"><span className="verification-icon"><Sparkles size={18}/></span><b>Local development mailbox</b><p>No external email is sent. Use the verification code from the development mailbox.</p><div className="demo-code">{devCode||'Loading code…'}</div><small>EXPIRES IN 10 MINUTES</small></div><label className="auth-field"><span>6-digit verification code</span><input inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={verification} onChange={e=>setVerification(e.target.value.replace(/\D/g,''))} placeholder="Enter verification code"/></label><button className="button button-primary auth-submit" disabled={saving||verification.length!==6}>{saving?'Verifying…':'Verify and create account'} <ArrowUpRight size={16}/></button></>}
    {notice&&<Notice tone="success">{notice}</Notice>}
  </form><p className="auth-switch">Already registered? <a href="/login">Log in <ArrowRight size={14}/></a></p><DemoTools/><p className="auth-legal">Isolated development demonstration. Use fictional identities only.</p></div></AuthShell>
}
export function LoginPage() {
  const [email,setEmail]=useState(''),[verification,setVerification]=useState(''),[challengeId,setChallengeId]=useState(''),[devCode,setDevCode]=useState('')
  const [busy,setBusy]=useState(false),[error,setError]=useState('')
  const requestCode=async()=>{
    setError('');if(!validEmail(email)){setError('Enter a valid email address.');return}
    setBusy(true)
    try{const result=await apiJson<{challenge_id:string}>('/api/auth/login','POST',{email:normalizeEmail(email)});setChallengeId(result.challenge_id);const message=await getDevelopmentCode(normalizeEmail(email));setDevCode(message.code)}
    catch(e){setError(e instanceof Error?e.message:'The local verification mailbox is unavailable.')}
    finally{setBusy(false)}
  }
  const sendCode=async(event:FormEvent)=>{event.preventDefault();await requestCode()}
  const verifyCode=async(event:FormEvent)=>{
    event.preventDefault();setError('');setBusy(true)
    try{const result=await apiJson<{user:{role:string}}>('/api/auth/verify','POST',{challenge_id:challengeId,code:verification});await loadRemoteState();const returnTo=new URLSearchParams(window.location.search).get('returnTo'),safe=returnTo?.startsWith('/')&&!returnTo.startsWith('//')?returnTo:null;const isAdmin=result.user.role==='admin'||result.user.role==='super_admin';window.location.assign(isAdmin?(safe?.startsWith('/admin')?safe:'/admin'):(safe&&!safe.startsWith('/admin')?safe:'/dashboard'))}
    catch(e){setError(e instanceof Error?e.message:'Verification failed. Request a new code and retry.')}finally{setBusy(false)}
  }
  return <AuthShell mode="login"><div className="auth-form-wrap login-wrap"><div className="auth-kicker"><span className="auth-step">02</span> WELCOME BACK</div><h1>Good to see<br/><em>you again.</em></h1><p className="auth-intro">Sign in with your email. A one-time code is placed in the local development mailbox.</p><div className="login-lock"><LockKeyhole size={17}/><span>Password-free development access</span><i/></div>{!challengeId?<form className="auth-form" onSubmit={sendCode} noValidate><label className="auth-field"><span>Email address</span><input type="email" value={email} onChange={e=>setEmail(normalizeEmail(e.target.value))} placeholder="name@example.test" autoComplete="email" aria-invalid={!!error}/></label>{error&&<Notice>{error}</Notice>}<button className="button button-primary auth-submit" disabled={busy}>{busy?<><span className="spinner spinner-light"/> Checking account</>:'Continue with email'}{!busy&&<ArrowUpRight size={16}/>}</button></form>:<form className="auth-form" onSubmit={verifyCode} noValidate><div className="verification-card"><span className="verification-icon"><Sparkles size={18}/></span><b>Local development mailbox</b><p>No real email is sent. Enter the code from the local mailbox.</p><div className="demo-code">{devCode||'Code unavailable'}</div><small>EXPIRES IN 10 MINUTES</small></div><label className="auth-field"><span>6-digit verification code</span><input inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={verification} onChange={e=>setVerification(e.target.value.replace(/\D/g,''))} placeholder="Enter verification code" aria-invalid={!!error}/></label>{error&&<Notice>{error}</Notice>}<button className="button button-primary auth-submit" disabled={busy||verification.length!==6}>{busy?'Verifying…':'Verify and continue'} <ArrowUpRight size={16}/></button><button className="resend-code" type="button" disabled={busy} onClick={()=>{setChallengeId('');setVerification('');setDevCode('');void requestCode()}}>Request a fresh code</button></form>}<p className="auth-switch">New to the challenge? <a href="/register">Create an account <ArrowRight size={14}/></a></p><DemoTools/><div className="demo-accounts"><span>DEMO ACCOUNTS</span><button type="button" onClick={()=>{setEmail('ahmad@demo.test');setError('')}}>ahmad@demo.test <small>participant</small></button><button type="button" onClick={()=>{setEmail('admin@demo.test');setError('')}}>admin@demo.test <small>admin</small></button></div></div></AuthShell>
}
export function SuccessPage() {
  const id=getLastRegistrationId()
  const participant=id && getSession()?.participantId===id ? getParticipants().find(item=>item.id===id) : undefined
  if(!participant) return <AuthShell mode="success"><div className="success-card"><CircleAlert size={30}/><h1>Registration not found</h1><p>Please start a new registration or log in to your account.</p><a className="button button-primary" href="/register">Register <ArrowRight size={16}/></a></div></AuthShell>
  const business=getBusinesses().find(item=>item.id===participant.businessId)?.name??'â€”'
  const department=getDepartments().find(item=>item.id===participant.departmentId)?.name??'â€”'
  return <AuthShell mode="success"><div className="success-card"><div className="success-emblem"><Check size={27}/></div><span className="eyebrow">REGISTRATION CONFIRMED</span><h1>Youâ€™re in,<br/><em>{participant.fullName.split(' ')[0]}.</em></h1><p>Your registration has been recorded. Youâ€™re part of a team making space for a shared journey this Ramadan.</p><div className="success-details"><div><span>PARTICIPANT</span><b>{participant.fullName}</b></div><div><span>EMAIL ADDRESS</span><b>{participant.email}</b></div><div><span>BUSINESS</span><b>{business}</b></div><div><span>DEPARTMENT</span><b>{department}</b></div><div><span>REGISTRATION STATUS</span><b><i/> Active</b></div></div><a className="button button-primary auth-submit" href="/dashboard">Continue to my dashboard <ArrowUpRight size={16}/></a><p className="success-note">Your dashboard and reading tracker are ready whenever you are.</p></div></AuthShell>
}

export function ProtectedPage({ path }: { path: string }) {
  const session=getSession()
  const person=getCurrentParticipant()
  const allowed=!!session&&!!person&&person.accountStatus==='active'
  useEffect(()=>{if(!allowed){void clearSession().finally(()=>window.location.replace(`/login?returnTo=${encodeURIComponent(path)}`))}},[allowed,path])
  if(!allowed) return null
  if(session.role!=='participant') return <AuthShell mode="protected"><div className="success-card"><span className="eyebrow">ROLE RESTRICTED</span><h1>This area is<br/><em>for participants.</em></h1><p>Youâ€™re signed in as an administrator demo account. Participant routes are limited to participant accounts.</p><a className="button button-primary" href="/">Return home <ArrowRight size={16}/></a></div></AuthShell>
  const business=getBusinesses().find(item=>item.id===person.businessId)?.name
  const department=getDepartments().find(item=>item.id===person.departmentId)?.name
  return <AuthShell mode="protected"><div className="success-card protected-card"><div className="success-emblem"><Check size={27}/></div><span className="eyebrow">PARTICIPANT ACCESS VERIFIED</span><h1>Welcome,<br/><em>{person.fullName.split(' ')[0]}.</em></h1><p>Your registration and team assignment are ready. Open your dashboard to view allocations and track your reading progress.</p><div className="success-details"><div><span>BUSINESS</span><b>{business}</b></div><div><span>DEPARTMENT</span><b>{department}</b></div><div><span>ACCESS ROLE</span><b>{session.role}</b></div></div><a className="button button-primary auth-submit" href="/dashboard">Continue to my dashboard <ArrowUpRight size={16}/></a><a className="protected-logout" href="/" onClick={event=>{event.preventDefault();void clearSession().then(()=>window.location.assign('/'))}}>Log out</a></div></AuthShell>
}
