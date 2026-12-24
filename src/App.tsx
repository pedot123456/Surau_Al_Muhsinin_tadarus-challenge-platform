import { useEffect, useState } from 'react'
import LandingPage from './pages/LandingPage'
import { LoginPage, RegistrationPage, SuccessPage } from './pages/AuthPages'
import ParticipantPages from './pages/ParticipantPages'
import AdminPages from './pages/AdminPages'
import { PublicInfoPage } from './pages/AdminPages'
import { LeaderboardPages } from './pages/LeaderboardPages'
import { useMotionEnhancements } from './hooks/useMotionEnhancements'
import { clearSession, loadRemoteState, resetDemoData } from './lib/storage'
import './styles/auth.css'
import './styles/mobile-auth.css'
import './styles/participant.css'
import './styles/participant-note.css'
import './styles/admin.css'
import './styles/stage05.css'
import './styles/motion.css'

function App() {
  useMotionEnhancements()
  const path = window.location.pathname.replace(/\/$/, '') || '/'
  const [ready,setReady]=useState(false),[loadError,setLoadError]=useState(''),[,setRevision]=useState(0)
  useEffect(() => {
    loadRemoteState().then(()=>setReady(true)).catch(error=>setLoadError(error instanceof Error?error.message:'Could not load the development backend.'))
    const expired=()=>{setReady(false);setLoadError('Your session has expired. Please sign in again.');if(['/dashboard','/my-tracker','/my-allocation','/my-team','/profile'].includes(window.location.pathname)||window.location.pathname.startsWith('/admin'))window.location.replace(`/login?returnTo=${encodeURIComponent(window.location.pathname)}`)}
    window.addEventListener('tadarus:session-expired',expired)
    const changed=()=>setRevision(x=>x+1);window.addEventListener('tadarus:data-updated',changed)
    return ()=>{window.removeEventListener('tadarus:session-expired',expired);window.removeEventListener('tadarus:data-updated',changed)}
  },[])
  useEffect(() => {
    if (window.location.pathname === '/logout') {
      void clearSession().finally(()=>window.location.replace('/'))
      return
    }
    const params = new URLSearchParams(window.location.search)
    if (import.meta.env.DEV && params.get('reset-demo') === '1') {
      void resetDemoData()
      window.history.replaceState({}, '', window.location.pathname)
    }
  }, [])
  if(!ready)return <main style={{minHeight:'100vh',display:'grid',placeItems:'center',padding:24,color:'#18332d'}}><section style={{maxWidth:480,textAlign:'center'}}><h1 style={{fontSize:26}}>Tadarus development environment</h1><p>{loadError||'Connecting to the local API and loading the development database…'}</p>{loadError&&<><p>Start both services with <code>npm run dev</code>, then retry.</p><button className="button button-primary" onClick={()=>{setLoadError('');loadRemoteState().then(()=>setReady(true)).catch(e=>setLoadError(e.message))}}>Retry connection</button></>}</section></main>
  if (path === '/logout') return null
  if (path === '/register') return <RegistrationPage />
  if (path === '/register/success') return <SuccessPage />
  if (path === '/login') return <LoginPage />
  if (path === '/admin' || path.startsWith('/admin/')) return <AdminPages path={path} />
  if (['/dashboard','/my-tracker','/my-allocation','/my-team','/profile'].includes(path)) return <ParticipantPages path={path} />
  if (path === '/leaderboard' || path.startsWith('/leaderboard/')) return <LeaderboardPages path={path} />
  if (path === '/faq') return <PublicInfoPage kind="faq" />
  if (['/','/about','/how-it-works'].includes(path)) return <LandingPage />
  return <main className="route-not-found"><span className="eyebrow">404 · NOT FOUND</span><h1>This page is<br/><em>not here yet.</em></h1><a className="button button-primary" href="/">Return to home</a></main>
}
export default App
