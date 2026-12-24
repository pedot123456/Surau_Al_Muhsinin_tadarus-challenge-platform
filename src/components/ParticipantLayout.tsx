import type { ReactNode } from 'react'
import { ArrowLeft, BookOpenCheck, BookMarked, LayoutDashboard, LogOut, Sparkles, Trophy, UsersRound, UserRound } from 'lucide-react'
import type { ParticipantRecord } from '../data/model'
import { clearSession, getBusinesses, getDepartments } from '../lib/storage'
import { Brand } from './ui'

const items = [
  { label:'My Dashboard', href:'/dashboard', icon:LayoutDashboard },
  { label:'My Reading Tracker', href:'/my-tracker', icon:BookOpenCheck },
  { label:'My Juzuk Allocation', href:'/my-allocation', icon:BookMarked },
  { label:'My Team', href:'/my-team', icon:UsersRound },
  { label:'Leaderboard', href:'/leaderboard', icon:Trophy },
  { label:'My Profile', href:'/profile', icon:UserRound },
]
export default function ParticipantLayout({ participant, active, children }: { participant:ParticipantRecord; active:string; children:ReactNode }) {
  const business=getBusinesses().find(item=>item.id===participant.businessId)?.name??'Business not assigned'
  const department=getDepartments().find(item=>item.id===participant.departmentId)?.name??'Department not assigned'
  const logout=async()=>{await void clearSession().then(()=>window.location.assign('/'))}
  return <div className="participant-app"><aside className="participant-sidebar"><div className="participant-brand"><Brand/></div><div className="sidebar-caption">YOUR TADARUS SPACE</div><nav className="participant-nav" aria-label="Participant navigation">{items.map(({label,href,icon:Icon})=><a key={label} href={href} className={active===href?'selected':''}><Icon size={17} strokeWidth={1.7}/><span>{label}</span>{active===href&&<i/>}</a>)}</nav><div className="sidebar-user"><div className="sidebar-avatar">{participant.fullName.trim().charAt(0).toUpperCase()}</div><div><b>{participant.fullName}</b><span>{business} Â· {department}</span></div></div><button className="sidebar-logout" onClick={logout}><LogOut size={16}/> Log out</button>{import.meta.env.DEV&&<a className="back-public" href="/login" onClick={event=>{event.preventDefault();void clearSession().then(()=>window.location.assign('/login'))}}><UserRound size={13}/> Switch demo account</a>}<a className="back-public" href="/"><ArrowLeft size={13}/> Public programme site</a></aside><div className="participant-main"><header className="participant-topbar"><div><span className="topbar-eyebrow">RAMADAN Â· A SHARED JOURNEY</span><span className="topbar-name">PETRONAS Tadarus Challenge</span></div>{import.meta.env.DEV&&<button className="participant-demo-switch" onClick={()=>{void clearSession().then(()=>window.location.assign('/login'))}}>Switch demo</button>}<a href="/profile" className="topbar-profile"><span className="sidebar-avatar">{participant.fullName.trim().charAt(0).toUpperCase()}</span><span>{participant.fullName.split(' ')[0]}</span></a></header><div className="demo-data-note"><Sparkles size={13}/><span><b>DEMONSTRATION DATA</b> Team participants and reading activity are fictional sample records.</span></div><div className="participant-content">{children}</div></div><nav className="participant-mobile-nav" aria-label="Mobile participant navigation">{items.slice(0,5).map(({label,href,icon:Icon})=><a key={label} href={href} className={active===href?'selected':''} aria-label={label}><Icon size={18}/><span>{label.replace('My ','')}</span></a>)}</nav></div>
}
