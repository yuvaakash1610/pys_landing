import {FlowButton} from './components/ui/flow-button'

type NavKind = 'landing' | 'features' | 'about'

const playStore = 'https://play.google.com/store/search?q=pick%20your%20slot&c=apps&hl=en_IN'

export function SiteNav({kind, solid = false}:{kind:NavKind;solid?:boolean}) {
  const path = window.location.pathname
  const active = path.startsWith('/features') ? 'features' : path.startsWith('/about') ? 'about' : 'services'
  const headerClass = kind === 'landing' ? `site-header${solid ? ' solid' : ''}` : kind === 'features' ? 'features-nav' : 'about-nav'
  return <header className={headerClass}>
    <a className={kind === 'landing' ? 'brand' : 'features-brand'} href="/" aria-label="Pick Your Slot home">
      <span>Pick Your Slot<span className="brand-dot">.</span></span>
    </a>
    <nav className="site-nav" aria-label="Main navigation">
      <a className={active === 'services' ? 'is-current' : ''} aria-current={active === 'services' ? 'page' : undefined} href="/#football">Explore services</a>
      <a className={active === 'features' ? 'is-current' : ''} aria-current={active === 'features' ? 'page' : undefined} href="/features">Explore features</a>
      <a className={active === 'about' ? 'is-current' : ''} aria-current={active === 'about' ? 'page' : undefined} href="/about">About Us</a>
    </nav>
    <FlowButton className={kind === 'landing' ? 'header-cta' : 'features-back'} href={playStore} target="_blank" rel="noreferrer" text="Try booking"/>
  </header>
}
