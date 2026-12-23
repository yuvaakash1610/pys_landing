import React, { Component, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { Scene, type Motion } from './Scene'
import { PinnedSection } from './components/immersive/PinnedSection'
import { chapters, services, slots, chapterAt, sampleDates } from './timeline.js'
import '@fontsource/manrope/400.css'
import '@fontsource/manrope/600.css'
import '@fontsource/manrope/700.css'
import '@fontsource/manrope/800.css'
import '@fontsource/space-grotesk/500.css'
import './style.css'

gsap.registerPlugin(ScrollTrigger)

function Mark() {
  return <svg viewBox="0 0 40 40" aria-hidden="true" className="brand-mark">
    <rect width="40" height="40" rx="12" fill="currentColor"/>
    <path d="M11 12h13.5a5.5 5.5 0 0 1 0 11H17l-2 5h-6l4.8-11h10.3a1.8 1.8 0 0 0 0-3.6H10.3z" fill="#181512"/>
    <path d="M19 26h11l-1.8 4H17z" fill="#181512"/>
  </svg>
}
const iconPaths:Record<string,React.ReactNode> = {
  football:<><circle cx="12" cy="12" r="9"/><path d="m12 8 4 3-1.5 4h-5L8 11zM12 3v5m-9 3 5 0m13 0-5 0M6 19l4-4m8 4-4-4"/></>,
  badminton:<><path d="m7 4 11 11-5 5L3 8zM7 4l-1 8m4-5-1 9m5-5-1 8"/><path d="m16 16 3 3c2 2 5-1 3-3l-3-3"/></>,
  cricket:<><path d="m5 20 9-12 3 2-8 12zM14 8l3-5 2 1-2 6"/><circle cx="5" cy="7" r="2.5"/></>,
  fitness:<><path d="M7 8v8m10-8v8M4 9v6m16-6v6M7 12h10M4 12h3m10 0h3"/></>,
  salon:<><circle cx="6" cy="18" r="3"/><circle cx="17" cy="18" r="3"/><path d="m8 16 11-13M15 16 5 3m7 9 2 2"/></>,
  carwash:<><path d="m4 14 2-5h12l2 5v5h-2v-2H6v2H4zM4 14h16M7 9l2-3h6l2 3M7 15h2m6 0h2"/><path d="m18 3 .7 1.7L20.5 5l-1.8.6L18 7l-.6-1.4-1.7-.6 1.7-.3z"/></>
}
function Icon({name}:{name:string}) {
  return <svg className="service-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{iconPaths[name]}</svg>
}
function Arrow({down=false}:{down?:boolean}) {
  return <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {down?<path d="M12 4v15m-6-6 6 6 6-6"/>:<path d="M6 18 18 6M8 6h10v10"/>}
  </svg>
}
function canWebGL() {
  try {
    const gl=document.createElement('canvas').getContext('webgl2')
    if(!gl) return false
    gl.getExtension('WEBGL_lose_context')?.loseContext()
    return true
  } catch { return false }
}
class SceneBoundary extends Component<{children:React.ReactNode;onError:()=>void},{failed:boolean}> {
  state={failed:false}
  static getDerivedStateFromError(){return {failed:true}}
  componentDidCatch(){this.props.onError()}
  render(){return this.state.failed?null:this.props.children}
}
function go(id:string) { document.getElementById(id)?.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'}) }
function App() {
  const [selected,setSelected]=useState(0)
  const [chapter,setChapter]=useState(0)
  const [webgl,setWebgl]=useState(canWebGL)
  const [stageLoading,setStageLoading]=useState(true)
  const [reduced,setReduced]=useState(()=>matchMedia('(prefers-reduced-motion: reduce)').matches)
  const dates=useMemo(()=>sampleDates(),[])
  const [date,setDate]=useState(dates[0].key)
  const [slot,setSlot]=useState(slots[1])
  const motion=useRef<Motion>({
    target:0,current:0,visible:!document.hidden,reduced,mobile:innerWidth<760,
    sectionProgress:Object.fromEntries(services.map(s=>[s.id,reduced?1:0])),
    pinnedSection:null
  })
  const offsets=useRef<number[]>([])
  const dateLabel=dates.find(d=>d.key===date)?.label || date
  const handleSectionProgress=useCallback((id:string,index:number,p:number)=>{
    const m=motion.current
    m.sectionProgress[id]=p
    if(p>0 && p<1) m.invalidate?.()
    else if(m.target===index) m.invalidate?.()
  },[])
  useEffect(()=>{
    const media=matchMedia('(prefers-reduced-motion: reduce)')
    const measure=()=>{
      motion.current.mobile=innerWidth<760
      offsets.current=chapters.map(id=>document.getElementById(id)?.offsetTop || 0)
    }
    // Authoritative fast-scroll-safe progress computation from actual DOM coordinates.
    // Every section computes its own [0..1] progress independently — works on slow scroll,
    // fast flicks, direct anchor jumps, page refreshes mid-scroll, and reverse scroll.
    const syncSectionProgress=()=>{
      const m=motion.current
      const vh=Math.max(1,window.innerHeight)
      const startY=vh*0.95
      const span=Math.max(1,vh*0.80) // compact 0.8vh travel: start 'top 95%' → end 'top 15%'
      for(let i=0;i<services.length;i++){
        const id=services[i].id
        if(m.reduced){
          m.sectionProgress[id]=1
          continue
        }
        const el=document.getElementById(id)
        if(!el) continue
        const top=el.getBoundingClientRect().top
        const raw=(startY-top)/span
        m.sectionProgress[id]=raw<=0?0:raw>=1?1:raw
      }
    }
    const update=()=>{
      const m=motion.current
      const value=chapterAt(window.scrollY,offsets.current)
      m.target=value
      syncSectionProgress()
      document.documentElement.style.setProperty('--intro-rail',String(Math.max(0,Math.min(1,(.38-value)*6))))
      m.invalidate?.()
      setChapter(old=>old===Math.round(value)?old:Math.round(value))
    }
    const change=()=>{motion.current.reduced=media.matches;setReduced(media.matches);syncSectionProgress();motion.current.invalidate?.()}
    measure()
    const trigger=ScrollTrigger.create({id:'global-chapter-tracker',start:'top top',end:'max',onUpdate:update,onRefresh:()=>{measure();update()}})
    window.addEventListener('resize',measure)
    media.addEventListener('change',change)
    update();motion.current.current=motion.current.target
    return ()=>{trigger.kill();window.removeEventListener('resize',measure);media.removeEventListener('change',change)}
  },[])
  const pick=(i:number,destination?:string)=>{setSelected(i);if(destination)go(destination)}
  const fallbackName=chapter===0||chapter===8||chapter===9?'product':chapter===7?'city':chapter===10?services[selected].id:services[chapter-1]?.id
  const fallbackImage=fallbackName==='product'?'/assets/product-render.png':fallbackName==='city'?'/assets/city-render.jpg':'/assets/'+fallbackName+'.jpg'
  const showFallback=!webgl||reduced
  return <div className={'app '+(chapter===0?'at-intro':'in-journey')} data-chapter={chapter}>
    <div className="backdrop" aria-hidden="true">
      {(showFallback||stageLoading) && <div className={'fallback '+(chapter===0?'fallback-hero':'')} style={{backgroundImage:'url("'+fallbackImage+'")'}} />}
    </div>
    {!showFallback && <div className="canvas-layer" aria-hidden="true">
      <SceneBoundary onError={()=>setWebgl(false)}>
        <Scene motion={motion} chapter={chapter} selected={selected} date={dateLabel} slot={slot} fallback={()=>setWebgl(false)} onStageLoading={setStageLoading} />
      </SceneBoundary>
    </div>}
    <div className="scrim" aria-hidden="true"/>
    <header className={'site-header '+(chapter>0?'solid':'')}>
      <a href="#intro" className="brand" aria-label="Pick Your Slot home"><Mark/><span>PickYourSlot<span className="brand-dot">.</span></span></a>
      <nav aria-label="Main navigation">
        <a href="#football">Explore services</a>
        <a href="#booking">How it works</a>
        <a href="#venues">Discover nearby</a>
      </nav>
      <a className="header-cta" href="#booking">Try booking <Arrow/></a>
    </header>
    <main>
      <section id="intro" className="intro" aria-labelledby="intro-title">
        <div className="hero-copy">
          <div className="eyebrow"><span className="eyeline"/> LOCAL SERVICES, SIMPLIFIED</div>
          <h1 id="intro-title">Your time.<br/><span>Your slot.</span></h1>
          <p>Discover local services, pick a time that works, and make your next plan in a few taps.</p>
          <div className="hero-actions">
            <a className="primary" href="#football">Explore services <Arrow down/></a>
            <a className="text-action" href="#booking"><span className="play" aria-hidden="true">▶</span> How it works</a>
          </div>
        </div>
        <div className="hero-index" aria-hidden="true"><span className="index-line"/><span>01 / 10</span><span className="index-label">SCROLL TO EXPLORE</span></div>
        <div className="category-rail">
          <div className="rail-heading"><span>EXPLORE BY CATEGORY</span><span>06 SERVICES</span></div>
          <div className="rail-items">{services.map((s,i)=><button key={s.id} onClick={()=>pick(i,s.id)} className="rail-item">
            <Icon name={s.id}/><span>{s.name}</span><span className="rail-arrow">↗</span>
          </button>)}</div>
        </div>
      </section>
      {services.map((s,i)=>{
        const stageIndex=i+1
        return <PinnedSection
          key={s.id}
          id={s.id}
          className="chapter service-chapter"
          ariaLabelledBy={s.id+'-title'}
          disabled={showFallback}
          onProgress={(p)=>handleSectionProgress(s.id,stageIndex,p)}
        >
          <div className="chapter-copy">
            <div className="eyebrow"><span className="eyeline"/> SERVICE {String(i+1).padStart(2,'0')} / 06</div>
            <h2 id={s.id+'-title'}>{s.name}<span className="accent">.</span></h2>
            <p>{s.description}</p>
            <div className="chapter-actions">
              <button className="primary" onClick={()=>pick(i,'booking')}>Try a slot <Arrow/></button>
              <a className="text-action" href={'#'+chapters[i+2]}>Next scene <Arrow down/></a>
            </div>
          </div>
          <div className="chapter-counter" aria-hidden="true">{String(i+2).padStart(2,'0')} / 10</div>
        </PinnedSection>
      })}
      <section id="venues" className="chapter" aria-labelledby="venues-title">
        <div className="chapter-copy">
          <div className="eyebrow"><span className="eyeline"/> LOCAL DISCOVERY</div>
          <h2 id="venues-title">Find it<br/>nearby<span className="accent">.</span></h2>
          <p>Choose a service to preview your journey. This city and its venues are illustrative.</p>
          <label className="field-label" htmlFor="service-select">Service category</label>
          <select id="service-select" value={selected} onChange={e=>pick(Number(e.target.value))}>
            {services.map((s,i)=><option value={i} key={s.id}>{s.name}</option>)}
          </select>
          <div className="chapter-actions"><button className="primary" onClick={()=>go('booking')}>Choose a time <Arrow/></button></div>
        </div>
        <div className="chapter-counter" aria-hidden="true">08 / 10</div>
      </section>
      <section id="booking" className="chapter" aria-labelledby="booking-title">
        <div className="chapter-copy booking-copy">
          <div className="eyebrow"><span className="eyeline"/> BOOKING DEMO</div>
          <h2 id="booking-title">Pick a slot<span className="accent">.</span></h2>
          <p>Explore the booking flow with a sample date and time.</p>
          <label className="field-label" htmlFor="booking-service">Service</label>
          <select id="booking-service" value={selected} onChange={e=>pick(Number(e.target.value))}>
            {services.map((s,i)=><option value={i} key={s.id}>{s.name}</option>)}
          </select>
          <fieldset><legend>Date</legend><div className="choices dates">{dates.map(d=><button key={d.key} aria-pressed={date===d.key} onClick={()=>setDate(d.key)}><small>{d.day}</small>{d.date}</button>)}</div></fieldset>
          <fieldset><legend>Time</legend><div className="choices">{slots.map(t=><button key={t} aria-pressed={slot===t} onClick={()=>setSlot(t)}>{t}</button>)}</div></fieldset>
          <div className="chapter-actions"><button className="primary" onClick={()=>go('confirmation')}>Confirm demo <Arrow/></button></div>
          <small className="note">Simulation only. No reservation is made.</small>
        </div>
        <div className="chapter-counter" aria-hidden="true">09 / 10</div>
      </section>
      <section id="confirmation" className="chapter" aria-labelledby="confirmation-title">
        <div className="chapter-copy">
          <div className="eyebrow"><span className="eyeline"/> DEMO CONFIRMATION</div>
          <h2 id="confirmation-title">Slot confirmed<span className="accent">.</span></h2>
          <p>{services[selected].name} · {dateLabel} · {slot}</p>
          <p className="note">This is a demonstration. No real booking has been made.</p>
          <div className="chapter-actions"><a className="primary" href="#experience">See the experience <Arrow down/></a><a className="text-action" href="#booking">Edit details</a></div>
        </div>
      </section>
      <section id="experience" className="chapter final-chapter" aria-labelledby="experience-title">
        <div className="chapter-copy">
          <div className="eyebrow"><span className="eyeline"/> YOUR NEXT EXPERIENCE</div>
          <h2 id="experience-title">Make it yours<span className="accent">.</span></h2>
          <p>Your {services[selected].name.toLowerCase()} experience is ready to explore.</p>
          <a className="text-action" href="/credits.html" target="_blank" rel="noreferrer">3D asset credits ↗</a>
          <div className="chapter-actions"><a className="primary" href="https://pickyourslot.com/" target="_blank" rel="noreferrer">Visit Pick Your Slot <Arrow/></a><a href="#intro" className="text-action">Back to top ↑</a></div>
        </div>
        <div className="chapter-counter" aria-hidden="true">10 / 10</div>
      </section>
    </main>
  </div>
}

createRoot(document.getElementById('root')!).render(<App/>)
