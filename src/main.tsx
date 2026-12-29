import React, { Component, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { Scene, type Motion } from './Scene'
import { chapters, services, slots, chapterAt, sampleDates } from './timeline.js'
import '@fontsource/manrope/400.css'
import '@fontsource/manrope/600.css'
import '@fontsource/manrope/700.css'
import '@fontsource/manrope/800.css'
import '@fontsource/space-grotesk/500.css'
import './style.css'
import {Features} from './Features'
import {About} from './About'
import {SiteFooter} from './SiteFooter'
import {SiteNav} from './SiteNav'
import {NextMoveSection} from './NextMoveSection'
import {FootballSequenceLayer, type FootballSequenceHandle} from './football/FootballSequenceLayer'

gsap.registerPlugin(ScrollTrigger)

const pickerColors=['#0247be','#013694','#0c44a8','#2f6fde','#1854bd','#0a3a8f']
const appHighlights=[
  {title:'DISCOVER NEARBY',copy:'Find the best local services right around you.',image:'/assets/about-discover-blue-natural.webp'},
  {title:'INSTANT BOOKING',copy:'Grab your spot in just a few taps.',image:'/assets/about-slot-blue-natural.webp'},
  {title:'MANAGE EASILY',copy:'Keep every booking clear, simple and together.',image:'/assets/about-confirm-blue-natural.webp'},
  {title:'GLOBAL ACCESS',copy:'Find services wherever you are, whenever you need them.',image:'/assets/about-venue-blue-natural.webp'}
]
const bookingServices:readonly {id:string;name:string;disabled?:boolean}[]=[...services,
  {id:'beauty-parlour',name:'Beauty parlour'},
  {id:'bike-wash',name:'Bike wash'},
  {id:'pickle-ball',name:'Pickle ball'},
  {id:'volley-ball',name:'Volley ball'},
  {id:'more',name:'More',disabled:true}]
function ServicePicker({id,value,onChange,options=services}:{id:string;value:number;onChange:(value:number)=>void;options?:readonly {id:string;name:string;disabled?:boolean}[]}){
  const [open,setOpen]=useState(false),[query,setQuery]=useState(''),[active,setActive]=useState(0)
  const root=useRef<HTMLDivElement>(null),input=useRef<HTMLInputElement>(null)
  const selected=options[value]||options[0]
  const filtered=options.map((s,i)=>({s,i})).filter(({s})=>s.name.toLowerCase().includes(query.trim().toLowerCase()))
  const selectable=filtered.filter(({s})=>!s.disabled)
  useEffect(()=>{const close=(e:PointerEvent)=>{if(root.current&&!root.current.contains(e.target as Node))setOpen(false)};document.addEventListener('pointerdown',close);return()=>document.removeEventListener('pointerdown',close)},[])
  useEffect(()=>{if(open){setQuery('');setActive(Math.max(0,selectable.findIndex(x=>x.i===value)));requestAnimationFrame(()=>input.current?.focus())}},[open])
  const choose=(index:number)=>{if(options[index]?.disabled)return;onChange(index);setOpen(false);setQuery('')}
  const key=(e:React.KeyboardEvent)=>{if(e.key==='Escape'){e.preventDefault();setOpen(false);return}if(!open&&(e.key==='ArrowDown'||e.key==='Enter'||e.key===' ')){e.preventDefault();setOpen(true);return}if(!open)return;if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();setActive(i=>selectable.length?(i+(e.key==='ArrowDown'?1:-1)+selectable.length)%selectable.length:0)}if(e.key==='Enter'&&selectable[active]){e.preventDefault();choose(selectable[active].i)}}
  return <div className={'u430 '+(open?'is-open':'')} ref={root}><button id={id} type="button" className="u430-tr" aria-haspopup="listbox" aria-expanded={open} onClick={()=>setOpen(v=>!v)} onKeyDown={key}><span className="u430-who"><span className="u430-av" style={{'--c':pickerColors[value%pickerColors.length]} as React.CSSProperties}>{selected.name.slice(0,1)}</span><span className="u430-tx"><b>{selected.name}</b><small>Choose a service</small></span></span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m7 10 5 5 5-5"/></svg></button>{open&&<div className="u430-pop"><label className="u430-s"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.2-4.2"/></svg><input ref={input} className="u430-q" value={query} onChange={e=>{setQuery(e.target.value);setActive(0)}} onKeyDown={key} placeholder="Search services" aria-label="Search services" autoComplete="off"/></label><div className="u430-lb" role="listbox" aria-label="Services">{filtered.length?filtered.map(({s,i})=>{if(s.disabled)return <div key={s.id} className="u430-o u430-more" role="option" aria-disabled="true"><span className="u430-av" style={{'--c':'#655c54'} as React.CSSProperties}>+</span><b>{s.name}</b></div>;const row=selectable.findIndex(x=>x.i===i);return <button type="button" key={s.id} className={'u430-o '+(row===active?'is-act':'')} role="option" aria-selected={i===value} onMouseEnter={()=>setActive(row)} onClick={()=>choose(i)}><span className="u430-av" style={{'--c':pickerColors[i%pickerColors.length]} as React.CSSProperties}>{s.name.slice(0,1)}</span><b>{s.name}</b>{i===value&&<svg className="u430-ck" viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>}</button>}):<div className="u430-no">No services found</div>}</div></div>}</div>
}
function Arrow({down=false}:{down?:boolean}) {
  return <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {down?<path d="M12 4v15m-6-6 6 6 6-6"/>:<path d="M6 18 18 6M8 6h10v10"/>}
  </svg>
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
  const [nearbyService,setNearbyService]=useState(0)
  const [chapter,setChapter]=useState(0)
  const [reduced,setReduced]=useState(()=>matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [sceneError,setSceneError]=useState(false)
  const dates=useMemo(()=>sampleDates(),[])
  const [date,setDate]=useState(dates[0].key)
  const [slot,setSlot]=useState(slots[1])
  const [bookingService,setBookingService]=useState(0)
  const motion=useRef<Motion>({
    target:0,current:0,visible:!document.hidden,reduced,mobile:innerWidth<760
  })
  const handleFallback=useCallback(()=>setSceneError(true),[])
  const offsets=useRef<number[]>([])
  const dateLabel=dates.find(d=>d.key===date)?.label || date
  const footballRef=useRef<FootballSequenceHandle>(null)
  const badmintonRef=useRef<FootballSequenceHandle>(null)
  const cricketRef=useRef<FootballSequenceHandle>(null)
  const fitnessRef=useRef<FootballSequenceHandle>(null)
  const salonRef=useRef<FootballSequenceHandle>(null)
  const carwashRef=useRef<FootballSequenceHandle>(null)
  const venuesRef=useRef<FootballSequenceHandle>(null)
  const handleFootballSync=useCallback((opacity:number,frameProgress:number,keepWarm=true)=>{
    footballRef.current?.sync(opacity,frameProgress,keepWarm)
  },[])
  const handleBadmintonSync=useCallback((opacity:number,frameProgress:number,keepWarm=true)=>{
    badmintonRef.current?.sync(opacity,frameProgress,keepWarm)
  },[])
  const handleCricketSync=useCallback((opacity:number,frameProgress:number,keepWarm=true)=>{
    cricketRef.current?.sync(opacity,frameProgress,keepWarm)
  },[])
  const handleFitnessSync=useCallback((opacity:number,frameProgress:number,keepWarm=true)=>{
    fitnessRef.current?.sync(opacity,frameProgress,keepWarm)
  },[])
  const handleSalonSync=useCallback((opacity:number,frameProgress:number,keepWarm=true)=>{
    salonRef.current?.sync(opacity,frameProgress,keepWarm)
  },[])
  const handleCarwashSync=useCallback((opacity:number,frameProgress:number,keepWarm=true)=>{
    carwashRef.current?.sync(opacity,frameProgress,keepWarm)
  },[])
  const handleVenuesSync=useCallback((opacity:number,frameProgress:number,keepWarm=true)=>{
    venuesRef.current?.sync(opacity,frameProgress,keepWarm)
  },[])
  useEffect(()=>{
    const media=matchMedia('(prefers-reduced-motion: reduce)')
    const measure=()=>{
      motion.current.mobile=innerWidth<760
      offsets.current=chapters.map(id=>document.getElementById(id)?.offsetTop || 0)
    }
    const update=()=>{
      const m=motion.current
      const value=chapterAt(window.scrollY,offsets.current)
      m.target=value
      document.documentElement.style.setProperty('--intro-rail',String(Math.max(0,Math.min(1,(.38-value)*6))))
      m.invalidate?.()
      setChapter(old=>old===Math.round(value)?old:Math.round(value))
    }
    const change=()=>{motion.current.reduced=media.matches;setReduced(media.matches);motion.current.invalidate?.()}
    measure()
    const trigger=ScrollTrigger.create({id:'global-chapter-tracker',start:'top top',end:'max',onUpdate:update,onRefresh:()=>{measure();update()}})
    window.addEventListener('resize',measure)
    media.addEventListener('change',change)
    update();motion.current.current=motion.current.target
    return ()=>{trigger.kill();window.removeEventListener('resize',measure);media.removeEventListener('change',change)}
  },[])
  const pick=(i:number,destination?:string)=>{setSelected(i);if(destination)go(destination)}
  return <div className={'app '+(chapter===0?'at-intro':'in-journey')} data-chapter={chapter}>
    <div className="backdrop" aria-hidden="true" />
    <div className="canvas-layer" aria-hidden="true">
      <SceneBoundary onError={handleFallback}>
        <Scene motion={motion} chapter={chapter} selected={selected} date={dateLabel} slot={slot} fallback={handleFallback} onFootballSync={handleFootballSync} onBadmintonSync={handleBadmintonSync} onCricketSync={handleCricketSync} onFitnessSync={handleFitnessSync} onSalonSync={handleSalonSync} onCarwashSync={handleCarwashSync} onVenuesSync={handleVenuesSync} />
      </SceneBoundary>
      <FootballSequenceLayer ref={footballRef} reducedMotion={reduced} />
      <FootballSequenceLayer
        ref={badmintonRef}
        reducedMotion={reduced}
        manifestUrl="/assets/badminton-sequence/manifest.json"
        initialPosterUrl="/assets/badminton-sequence/desktop/frame-001.webp?v=009be183"
        statsKey="__PYS_BADMINTON_SEQ__"
        mobileFocalX={0.5}
        zIndex={3}
        layerClassName="badminton-seq-layer"
        primeDelayMs={420}
      />
      <FootballSequenceLayer
        ref={cricketRef}
        reducedMotion={reduced}
        manifestUrl="/assets/cricket-sequence/manifest.json"
        initialPosterUrl="/assets/cricket-sequence/desktop/frame-001.webp?v=0e23543b"
        statsKey="__PYS_CRICKET_SEQ__"
        mobileFocalX={0.5}
        zIndex={4}
        layerClassName="cricket-seq-layer"
        primeDelayMs={650}
      />
      <FootballSequenceLayer
        ref={fitnessRef}
        reducedMotion={reduced}
        manifestUrl="/assets/fitness-sequence/manifest.json"
        initialPosterUrl="/assets/fitness-sequence/desktop/frame-001.webp?v=31df858d"
        statsKey="__PYS_FITNESS_SEQ__"
        mobileFocalX={0.5}
        zIndex={5}
        layerClassName="fitness-seq-layer"
        primeDelayMs={900}
      />
      <FootballSequenceLayer
        ref={salonRef}
        reducedMotion={reduced}
        manifestUrl="/assets/salon-sequence/manifest.json"
        initialPosterUrl="/assets/salon-sequence/desktop/frame-001.webp?v=4294a3f6"
        statsKey="__PYS_SALON_SEQ__"
        mobileFocalX={0.5}
        zIndex={6}
        layerClassName="salon-seq-layer"
        primeDelayMs={1150}
      />
      <FootballSequenceLayer
        ref={carwashRef}
        reducedMotion={reduced}
        manifestUrl="/assets/carwash-sequence/manifest.json"
        initialPosterUrl="/assets/carwash-sequence/desktop/frame-001.webp?v=51fe2b18"
        statsKey="__PYS_CARWASH_SEQ__"
        mobileFocalX={0.5}
        zIndex={7}
        layerClassName="carwash-seq-layer"
        primeDelayMs={1400}
      />
      <FootballSequenceLayer
        ref={venuesRef}
        reducedMotion={reduced}
        manifestUrl="/assets/venues-sequence/manifest.json"
        initialPosterUrl="/assets/venues-sequence/desktop/frame-001.webp?v=1d696078"
        statsKey="__PYS_VENUES_SEQ__"
        mobileFocalX={0.5}
        zIndex={8}
        layerClassName="venues-seq-layer"
        primeDelayMs={1650}
      />
    </div>
    {sceneError&&<div className="scene-error" role="status">3D scene unavailable — please enable hardware acceleration.</div>}
    <div className="scrim" aria-hidden="true"/>
    <SiteNav kind="landing" solid={chapter>0}/>
    <main>
      <section id="intro" className="intro" aria-labelledby="intro-title">
        <div className="hero-copy">
          <div className="eyebrow"><span className="eyeline"/> BOOK LOCAL SERVICES INSTANTLY</div>
          <h1 id="intro-title" className="landing-hero-heading">
            <span className="landing-heading-line">
              <span className="landing-heading-word"><span>Your</span></span>{' '}
              <span className="landing-heading-word"><span>time.</span></span>
            </span>
            <br/>
            <span className="landing-heading-line landing-heading-accent">
              <span className="landing-heading-word"><span>Your</span></span>{' '}
              <span className="landing-heading-word"><span>slot.</span></span>
            </span>
          </h1>
          <p>Want to find and book awesome local services? Check out our simple platform where you can easily discover top-rated salons, sports venues, classes, events, and more—all in one place.</p>
          <div className="hero-actions">
            <a className="primary" href="#football">Explore services <Arrow down/></a>
          </div>
        </div>
      </section>
      {services.map((s,i)=><section
        key={s.id}
        id={s.id}
        className="chapter service-chapter"
        aria-labelledby={s.id+'-title'}
      >
        <div className="chapter-copy">
          <h2 id={s.id+'-title'}>{s.name}<span className="accent">.</span></h2>
          <p>{s.description}</p>
          <div className="chapter-actions">
            <button className="primary" onClick={()=>pick(i,'booking')}>Try a slot <Arrow/></button>
          </div>
        </div>
      </section>)}
      <section id="venues" className="chapter" aria-labelledby="venues-title">
        <div className="chapter-copy">
          <div className="eyebrow"><span className="eyeline"/> LOCAL DISCOVERY</div>
          <h2 id="venues-title">Find it<br/>nearby<span className="accent">.</span></h2>
          <p>Choose a service to preview your journey. This city and its venues are illustrative.</p>
          <label className="field-label" htmlFor="service-select">Service category</label>
          <ServicePicker id="service-select" value={nearbyService} options={bookingServices} onChange={i=>{setNearbyService(i);if(i<services.length)pick(i)}}/>
          <div className="chapter-actions"><button className="primary" onClick={()=>go('booking')}>Choose a time <Arrow/></button></div>
        </div>
      </section>
      <section id="booking" className="chapter" aria-labelledby="booking-title">
        <div className="chapter-copy booking-copy">
          <h2 id="booking-title">Run your venue<span className="accent">.</span></h2>
          <p>PickYourSlot is a complete management solution for service providers. There&apos;s no need for a notebook or manual records, because your entire venue (bookings, slots, payments, accounts, happy hours, memberships, courses and customer details) is managed in one platform.</p>
          <p>AI-powered analysis shows you peak hours, revenue trends and empty slots, so you can make better decisions and grow your business.</p>
          <label className="field-label" htmlFor="booking-service">Service</label>
          <ServicePicker id="booking-service" value={bookingService} options={bookingServices} onChange={i=>{setBookingService(i);if(i<services.length)pick(i)}}/>
          <fieldset><legend>Date</legend><div className="choices dates">{dates.map(d=><button key={d.key} aria-pressed={date===d.key} onClick={()=>setDate(d.key)}><small>{d.day}</small>{d.date}</button>)}</div></fieldset>
          <fieldset><legend>Time</legend><div className="choices">{slots.map(t=><button key={t} aria-pressed={slot===t} onClick={()=>setSlot(t)}>{t}</button>)}</div></fieldset>
          <div className="chapter-actions"><a className="primary" href="https://wa.me/917200008383?text=I%20am%20a%20vendor%20and%20I%20want%20to%20enrol" target="_blank" rel="noreferrer">Enroll now <Arrow/></a></div>
        </div>
      </section>
      <section id="confirmation" className="app-showcase" aria-labelledby="app-showcase-title">
        <div className="app-showcase-heading"><span className="eyebrow"><span className="eyeline"/> WHAT&apos;S IN THE APP</span><h2 id="app-showcase-title">What&apos;s in the <span className="accent">App</span></h2></div>
        <div className="app-showcase-window"><div className="app-showcase-track">{[...appHighlights,...appHighlights,...appHighlights].map((item,i)=><article className="app-showcase-card" tabIndex={0} key={`${item.title}-${i}`}><div className="app-showcase-image"><img src={item.image} alt=""/></div><h3>{item.title}</h3><p>{item.copy}</p></article>)}</div></div>
      </section>
      <NextMoveSection id="next-move"/>
    </main><SiteFooter/>
  </div>
}

createRoot(document.getElementById('root')!).render(location.pathname.startsWith('/features')?<Features/>:location.pathname.startsWith('/about')?<About/>:<App/>)
