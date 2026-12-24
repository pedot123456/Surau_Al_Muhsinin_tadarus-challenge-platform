import { ArrowUpRight } from 'lucide-react'
import { Brand } from './ui'

export default function Footer() {
  return <footer className="site-footer" id="faq"><div className="footer-main"><div className="footer-brand"><Brand inverse/><p>A shared journey of reflection, consistency and connection throughout Ramadan.</p></div><div className="footer-col"><h3>Explore</h3><a href="#about">About the programme</a><a href="#how-it-works">How it works</a><a href="#challenge">Challenge preview</a><a href="#faq">Frequently asked questions</a></div><div className="footer-col"><h3>Information</h3><a href="#faq">Contact Secretariat <ArrowUpRight size={14}/></a><a href="#faq">Privacy notice</a><a href="#faq">Terms &amp; conditions</a><span className="footer-note">Programme details are illustrative and subject to confirmation.</span></div><div className="footer-stamp"><span>RAMADAN</span><b>1447</b><small>GROW TOGETHER</small></div></div><div className="footer-bottom"><span>© 2026 PETRONAS Tadarus Challenge · Concept preview</span><span>Built around a shared purpose <span className="gold-dot">✳</span></span></div></footer>
}
