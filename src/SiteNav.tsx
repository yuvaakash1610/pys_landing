import {useEffect, useState} from 'react'
import {FlowButton} from './components/ui/flow-button'

type NavKind = 'landing' | 'features' | 'about'

const playStore = 'https://play.google.com/store/search?q=pick%20your%20slot&c=apps&hl=en_IN'

const links = [
  {id:'services', label:'Explore services', href:'/#football'},
  {id:'features', label:'Explore features', href:'/features'},
  {id:'about', label:'About Us', href:'/about'},
] as const

export function SiteNav({kind, solid = false}:{kind:NavKind;solid?:boolean}) {
  const [open, setOpen] = useState(false)
  const path = window.location.pathname
  const active = path.startsWith('/features') ? 'features' : path.startsWith('/about') ? 'about' : 'services'
  const headerClass = kind === 'landing' ? `site-header${solid ? ' solid' : ''}` : kind === 'features' ? 'features-nav' : 'about-nav'

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false) }
    const onResize = () => { if (window.innerWidth > 860) setOpen(false) }
    document.addEventListener('keydown', onKey)
    window.addEventListener('resize', onResize)
    return () => {
      document.removeEventListener('keydown', onKey)
      window.removeEventListener('resize', onResize)
    }
  }, [open])

  return <>
    <header className={`${headerClass}${open ? ' menu-open' : ''}`}>
      <a className={kind === 'landing' ? 'brand' : 'features-brand'} href="/" aria-label="Pick Your Slot home">
        <span>Pick Your Slot<span className="brand-dot">.</span></span>
      </a>
      <nav className="site-nav" aria-label="Main navigation">
        {links.map(link => (
          <a key={link.id} className={active === link.id ? 'is-current' : ''} aria-current={active === link.id ? 'page' : undefined} href={link.href}>
            {link.label}
          </a>
        ))}
      </nav>
      <div className="nav-actions">
        <FlowButton className={kind === 'landing' ? 'header-cta' : 'features-back'} href={playStore} target="_blank" rel="noreferrer" text="Try booking"/>
        <button
          type="button"
          className={`nav-toggle${open ? ' is-open' : ''}`}
          aria-label={open ? 'Close menu' : 'Open menu'}
          aria-expanded={open}
          aria-controls="mobile-nav-drawer"
          onClick={() => setOpen(v => !v)}
        >
          <span /><span /><span />
        </button>
      </div>
    </header>
    {open && <div className="mobile-nav-backdrop" onClick={() => setOpen(false)} aria-hidden="true" />}
    <div id="mobile-nav-drawer" className={`mobile-nav-drawer${open ? ' is-open' : ''}`} aria-hidden={!open}>
      <nav aria-label="Mobile navigation">
        {links.map(link => (
          <a
            key={link.id}
            className={active === link.id ? 'is-current' : ''}
            aria-current={active === link.id ? 'page' : undefined}
            href={link.href}
            tabIndex={open ? 0 : -1}
            onClick={() => setOpen(false)}
          >
            <span>{link.label}</span>
            <i aria-hidden="true">↗</i>
          </a>
        ))}
      </nav>
      <a
        className="mobile-nav-cta"
        href={playStore}
        target="_blank"
        rel="noreferrer"
        tabIndex={open ? 0 : -1}
        onClick={() => setOpen(false)}
      >
        Try booking <span aria-hidden="true">↗</span>
      </a>
    </div>
  </>
}
