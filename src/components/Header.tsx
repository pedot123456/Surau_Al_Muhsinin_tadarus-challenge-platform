import { useState } from 'react'
import { Menu, X, ArrowUpRight } from 'lucide-react'
import { Brand } from './ui'
import { clearSession, getSession } from '../lib/storage'

const links = [['About', '#about'], ['How it works', '#how-it-works'], ['Challenge', '#challenge'], ['Leaderboard', '#challenge'], ['FAQ', '#faq']]
export default function Header() {
  const [open, setOpen] = useState(false)
  const session = getSession()
  const logout = async () => { await clearSession(); window.location.assign('/') }
  return <header className="site-header"><div className="header-inner"><Brand /><nav className={open ? 'nav-open' : ''} aria-label="Main navigation">{links.map(([label, href]) => <a key={label} href={`/${href}`} onClick={() => setOpen(false)}>{label}</a>)}<a className="mobile-login" href={session?'/dashboard':'/login'} onClick={() => setOpen(false)}>{session?'My dashboard':'Log in'}</a>{session&&<button className="mobile-logout" onClick={logout}>Log out</button>}<a className="mobile-join" href="/register" onClick={() => setOpen(false)}>Join the challenge <ArrowUpRight size={16}/></a></nav><div className="header-actions">{session ? <><a className="login-link" href="/dashboard">My dashboard</a><button className="login-link logout-link" onClick={logout}>Log out</button></> : <a className="login-link" href="/login">Log in</a>}<a className="button button-primary header-cta" href={session ? '/dashboard' : '/register'}>{session ? 'Dashboard' : 'Join challenge'} <ArrowUpRight size={15}/></a></div><button className="menu-toggle" aria-label={open ? 'Close menu' : 'Open menu'} aria-expanded={open} onClick={() => setOpen(!open)}>{open ? <X/> : <Menu/>}</button></div></header>
}
