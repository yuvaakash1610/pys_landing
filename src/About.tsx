import { useEffect, useMemo, useState } from 'react'
import { SiteFooter } from './SiteFooter'
import { SiteNav } from './SiteNav'

const stages = [
  { id:'discover', label:'Discover nearby', title:'Find what fits the moment.', copy:'Browse local sports, fitness, salon and car-wash services in one clear place.', tag:'01 / DISCOVER', image:'/assets/about-discover-blue-natural.webp' },
  { id:'venue', label:'Explore venues', title:'See the place before you go.', copy:'Move from a service idea to a venue that feels right, with the details close at hand.', tag:'02 / EXPLORE', image:'/assets/about-venue-blue-natural.webp' },
  { id:'slot', label:'Choose a slot', title:'Pick a time that works.', copy:'Select a sample date and time without the back-and-forth.', tag:'03 / CHOOSE', image:'/assets/about-slot-blue-natural.webp' },
  { id:'confirm', label:'Confirm booking', title:'Turn plans into a done deal.', copy:'Review a clearly marked demonstration and keep the next step simple.', tag:'04 / CONFIRM', image:'/assets/about-confirm-blue-natural.webp' },
]
const services = [
  ['Football','/assets/about-service-football-blue-natural.webp'],['Badminton','/assets/about-service-badminton-blue-natural.webp'],['Cricket nets','/assets/about-service-cricket-blue-natural.webp'],
  ['Fitness','/assets/about-service-fitness-blue-natural.webp'],['Salon','/assets/about-service-salon-blue-natural.webp'],['Car wash','/assets/about-service-carwash-blue-natural.webp'],
]
const ecosystem = [
  ['Tournament','Compete together','/assets/feature-tournament-blue-natural.webp'],['Pay Bill','Simple splits','/assets/feature-pay-bill-blue-natural.webp'],
  ['Hosting Event','Make it happen','/assets/feature-hosting-event-blue-natural.webp'],['Groups','Your people','/assets/feature-groups-blue-natural.webp'],
  ['PYS Pass','Your access','/assets/feature-pys-pass-blue-natural.webp'],['Membership','More in every visit','/assets/feature-membership-blue-natural.webp'],
  ['Courses','Keep learning','/assets/feature-courses-blue-natural.webp'],
]

export function About(){
  const [stage,setStage]=useState(stages[0].id)
  const [audience,setAudience]=useState<'customers'|'partners'>('customers')
  const [service,setService]=useState(0)
  const current=useMemo(()=>stages.find(item=>item.id===stage)??stages[0],[stage])
  // Preload lightweight WebP interactive tab images so switches are instant
  useEffect(()=>{
    const urls=[...stages.map(s=>s.image),...services.map(([,img])=>img)]
    urls.forEach(src=>{const img=new Image();img.decoding='async';img.src=src})
  },[])
  return <div className="about-page">
    <SiteNav kind="about"/>
    <main>
      <section className="about-hero">
        <div className="about-hero-copy"><span className="feature-kicker">PYS / WHO WE ARE</span><h1><span className="about-line"><span className="about-dark-word">About</span> <span className="about-dark-word">Pick</span></span><br/><span className="about-line about-accent"><span>Your</span> <span>Slot.</span></span></h1><p>Connecting people, places and possibilities.</p><div className="about-actions"><a className="feature-cta" href="#walkthrough">Explore the platform ↓</a><a className="about-text-link" href="/features">Discover our features ↗</a></div></div>
        <div className="about-hero-art" aria-label="Product preview"><div className="about-orbit about-orbit-one"/><div className="about-orbit about-orbit-two"/><div className="about-phone"><div className="about-phone-float"><img src="/assets/about-hero-float-blue-natural.webp" alt="Pick Your Slot phone and clock preview" decoding="async" fetchPriority="high"/></div></div><span className="about-float about-float-one">FIND YOUR FLOW</span><span className="about-float about-float-two">YOUR TIME. YOUR SLOT.</span></div>
      </section>
      <section id="walkthrough" className="about-walkthrough"><div className="about-section-heading"><span className="feature-kicker">THE PRODUCT, IN FOUR MOVES</span><h2>From “what can we do?”<br/><em>to “see you there.”</em></h2><p>A lightweight demonstration of how PYS helps a plan take shape.</p></div><div className="walkthrough-grid"><div className="walkthrough-phone"><div className="walkthrough-screen"><img key={current.id} src={current.image} alt=""/><div className="walkthrough-screen-shade"/><div className="walkthrough-screen-copy"><span>{current.tag}</span><strong>{current.title}</strong><small>{current.copy}</small></div></div><small className="demo-note">INTERACTIVE DEMO · NO REAL BOOKING</small></div><div className="walkthrough-controls">{stages.map(item=><button key={item.id} className={item.id===stage?'is-selected':''} onClick={()=>setStage(item.id)}><span>{item.tag.split(' ')[0]}</span><b>{item.label}</b><i>↗</i></button>)}</div></div></section>
      <section id="story" className="about-story"><div><span className="feature-kicker">OUR STORY</span><h2>Good plans should feel <em>easy.</em></h2></div><div className="about-story-copy"><p>Pick Your Slot is a service-discovery and booking experience built around the moments people make time for: a game, a workout, a fresh start or a place to gather.</p><p>We bring the customer journey and the venue journey closer together, so discovering availability feels as natural as deciding to show up.</p></div></section>
      <section className="about-mission"><div className="mission-rail"><span>OUR MISSION</span><span>04 PRINCIPLES</span></div><div className="mission-grid">{['Simplify discovery','Make booking easier','Improve accessibility','Support local providers'].map((item,i)=><article key={item}><span>0{i+1}</span><h3>{item}</h3><p>{['Find useful services without the hunt.','Make the next step clear and shareable.','Keep the experience welcoming and understandable.','Give venues a clearer way to present availability.'][i]}</p></article>)}</div></section>
      <section className="about-audience"><div className="about-section-heading"><span className="feature-kicker">TWO SIDES, ONE FLOW</span><h2>Built for the people<br/><em>who make plans happen.</em></h2></div><div className="audience-tabs" role="tablist"><button className={audience==='customers'?'is-active':''} onClick={()=>setAudience('customers')} role="tab" aria-selected={audience==='customers'}>Customers</button><button className={audience==='partners'?'is-active':''} onClick={()=>setAudience('partners')} role="tab" aria-selected={audience==='partners'}>Venue partners</button></div><div className="audience-panel" key={audience}><div><span className="feature-kicker">{audience==='customers'?'FOR CUSTOMERS':'FOR VENUE PARTNERS'}</span><h3>{audience==='customers'?'A clearer way to show up.':'A clearer way to be found.'}</h3><p>{audience==='customers'?'Discover services, choose a suitable time and move through a calm booking demonstration.':'Present services, communicate availability and give customers a simple route to your venue.'}</p><ul>{(audience==='customers'?['Discover local services','Choose a venue and time','Keep booking details together']:['Present services clearly','Manage availability workflows','Invite the next booking']).map(item=><li key={item}>✓ {item}</li>)}</ul></div><div className="audience-card" style={{backgroundImage:`url(${audience==='customers'?'/assets/about-discover-blue-natural.webp':'/assets/about-venue-blue-natural.webp'})`}}><div className="audience-card-top"><span>{audience==='customers'?'CUSTOMER FLOW':'VENUE VIEW'}</span><i>↗</i></div><strong>{audience==='customers'?'Choose your time.':'Make availability visible.'}</strong><small>{audience==='customers'?'A calmer route from nearby to booked.':'A sharper window into every open slot.'}</small><div className="audience-card-pulse"/></div></div></section>
      <section className="about-services"><div className="about-section-heading"><span className="feature-kicker">SERVICE DISCOVERY</span><h2>More ways to <em>play.</em></h2><p>Explore the categories already represented in the PYS journey.</p></div><div className="service-explorer"><div className="service-list">{services.map(([name,image],i)=><button key={name} className={service===i?'is-active':''} onClick={()=>setService(i)}><img className="service-thumb" src={image} alt=""/><span>0{i+1}</span><b>{name}</b><i>↗</i></button>)}</div><div className="service-preview" key={services[service][0]} style={{backgroundImage:`url(${services[service][1]})`}}><div><span>AVAILABLE TO EXPLORE</span><strong>{services[service][0]}</strong><small>Choose a service, then choose your slot.</small></div></div></div></section>
      <section className="about-ecosystem"><div className="about-section-heading"><span className="feature-kicker">THE PYS ECOSYSTEM</span><h2>Tools for the moments<br/><em>worth showing up for.</em></h2></div><div className="about-ecosystem-grid">{ecosystem.map(([title,eyebrow,image],i)=><a href="/features#explorer" className="about-eco-card" key={title}><img src={image} alt="" decoding="async"/><span>0{i+1} · {eyebrow}</span><strong>{title}</strong><b>Discover ↗</b></a>)}</div></section>
      <section className="about-final"><span className="feature-kicker">YOUR NEXT MOVE</span><h2>Your next slot<br/><em>starts here.</em></h2><div><a className="feature-cta" href="/#football">Explore services ↗</a><a className="about-text-link" href="/features">Explore features ↗</a></div></section>
      <SiteFooter/>
    </main>
  </div>
}
