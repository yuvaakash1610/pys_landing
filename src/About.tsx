import { useEffect, useMemo, useState } from 'react'
import { SiteFooter } from './SiteFooter'
import { SiteNav } from './SiteNav'
import ProviderIllustration from './ProviderIllustration'

const stages = [
  { id:'discover', label:'Discover nearby', title:'Find what fits the moment.', copy:'Browse local sports, fitness, salon and car-wash services in one clear place.', tag:'01 / DISCOVER', image:'/assets/about-discover-blue-natural.webp' },
  { id:'venue', label:'Explore venues', title:'See the place before you go.', copy:'Move from a service idea to a venue that feels right, with the details close at hand.', tag:'02 / EXPLORE', image:'/assets/about-venue-blue-natural.webp' },
  { id:'slot', label:'Choose a slot', title:'Pick a time that works.', copy:'', tag:'03 / CHOOSE', image:'/assets/about-slot-blue-natural.webp' },
  { id:'confirm', label:'Confirm booking', title:'Turn plans into a done deal.', copy:'Review a clearly marked demonstration and keep the next step simple.', tag:'04 / CONFIRM', image:'/assets/about-confirm-blue-natural.webp' },
]

export function About(){
  const [stage,setStage]=useState(stages[0].id)
  const [audience,setAudience]=useState<'customers'|'partners'>('customers')
  const current=useMemo(()=>stages.find(item=>item.id===stage)??stages[0],[stage])
  // Preload lightweight WebP interactive tab images so switches are instant
  useEffect(()=>{
    stages.forEach(s=>{const img=new Image();img.decoding='async';img.src=s.image})
  },[])
  return <div className="about-page">
    <SiteNav kind="about"/>
    <main>
      <section className="about-hero">
        <div className="about-hero-copy"><span className="feature-kicker">PYS / WHO WE ARE</span><h1><span className="about-line"><span className="about-dark-word">About</span> <span className="about-dark-word">Pick</span></span><br/><span className="about-line about-accent"><span>Your</span> <span>Slot.</span></span></h1><p>Connecting people, places and possibilities.</p></div>
        <div className="about-hero-art" aria-label="Product preview"><div className="about-orbit about-orbit-one"/><div className="about-orbit about-orbit-two"/><div className="about-phone"><div className="about-phone-float"><img src="/assets/about-hero-float-blue-natural.webp" alt="Pick Your Slot phone and clock preview" decoding="async" fetchPriority="high"/></div></div><span className="about-float about-float-one">FIND YOUR FLOW</span><span className="about-float about-float-two">YOUR TIME. YOUR SLOT.</span></div>
      </section>
      <section id="walkthrough" className="about-walkthrough"><div className="about-section-heading"><h2>Find the plan, book the slot,<br/><em>and show up.</em></h2></div><div className="walkthrough-grid"><div className="walkthrough-phone"><div className={`walkthrough-screen ${current.id}`}><img key={current.id} src={current.image} alt=""/><div className="walkthrough-screen-shade"/><div className="walkthrough-screen-copy"><span>{current.tag}</span><strong>{current.title}</strong>{current.copy&&<small>{current.copy}</small>}</div></div></div><div className="walkthrough-controls">{stages.map(item=><button key={item.id} className={item.id===stage?'is-selected':''} onClick={()=>setStage(item.id)}><span aria-label={`Step ${item.tag.split(' ')[0]}`}>{item.tag.split(' ')[0]}</span><b>{item.label}</b><i>↗</i></button>)}</div></div></section>
      <section id="story" className="about-story"><div><span className="feature-kicker">OUR STORY</span><h2>Good plans should feel <em>easy.</em></h2></div><div className="about-story-copy"><p>Pick Your Slot is a service-discovery and booking experience built around the moments people make time for: a game, a workout, a fresh start or a place to gather.</p><p>We bring the customer journey and the venue journey closer together, so discovering availability feels as natural as deciding to show up.</p></div></section>
      <section className="about-provider-benefits about-customer-benefits">
        <div className="mission-rail"><span>FOR CUSTOMERS</span><span>04 BENEFITS</span></div>
        <h2>Benefits for your plans<span className="accent">.</span></h2>
        <div className="mission-grid">
          {[
            ['Discover Nearby', 'Find local sports venues, salons, classes and services in one place.'],
            ['Book Your Slot Easily', 'Choose a date and time that fits your schedule in a few taps.'],
            ['Keep Bookings Together', 'Review your booking details and stay on top of your upcoming plans.'],
            ['Explore More Options', 'Compare services and venues to find the right fit for every plan.']
          ].map(([title, description], i)=><article key={title}><ProviderIllustration kind={i+4}/><span>0{i+1}</span><h3>{title}</h3><p>{description}</p></article>)}
        </div>
      </section>
      <section className="about-provider-benefits">
        <div className="mission-rail"><span>FOR SERVICE PROVIDERS</span><span>04 BENEFITS</span></div>
        <h2>Benefits for your business<span className="accent">.</span></h2>
        <div className="mission-grid">
          {[
            ['Complete Venue Management', 'Manage bookings, slots, payments, accounts, memberships and customers from one platform.'],
            ['Grow Your Business', 'Reach more local customers and attract new bookings.'],
            ['Smart Business Insights', 'Track peak hours, revenue trends and empty slots to make smarter decisions.'],
            ['Save Time and Reduce Manual Work', 'Automate scheduling, records and booking updates so you can focus on running your venue.']
          ].map(([title, description], i)=><article key={title}><ProviderIllustration kind={i}/><span>0{i+1}</span><h3>{title}</h3><p>{description}</p></article>)}
        </div>
      </section>
      <section className="about-audience"><div className="about-section-heading"><span className="feature-kicker">TWO SIDES, ONE FLOW</span><h2>Built for the people<br/><em>who make plans happen.</em></h2></div><div className="audience-tabs" role="tablist"><button className={audience==='customers'?'is-active':''} onClick={()=>setAudience('customers')} role="tab" aria-selected={audience==='customers'}>Customers</button><button className={audience==='partners'?'is-active':''} onClick={()=>setAudience('partners')} role="tab" aria-selected={audience==='partners'}>Venue partners</button></div><div className="audience-panel" key={audience}><div><span className="feature-kicker">{audience==='customers'?'FOR CUSTOMERS':'FOR VENUE PARTNERS'}</span><h3>{audience==='customers'?'A clearer way to show up.':'A clearer way to be found.'}</h3><p>{audience==='customers'?'Discover services, choose a suitable time and move through a calm booking demonstration.':'Present services, communicate availability and give customers a simple route to your venue.'}</p><ul>{(audience==='customers'?['Discover local services','Choose a venue and time','Keep booking details together']:['Present services clearly','Manage availability workflows','Invite the next booking']).map(item=><li key={item}>✓ {item}</li>)}</ul></div><div className="audience-card" style={{backgroundImage:`url(${audience==='customers'?'/assets/about-discover-blue-natural.webp':'/assets/about-venue-blue-natural.webp'})`}}><div className="audience-card-top"><span>{audience==='customers'?'CUSTOMER FLOW':'VENUE VIEW'}</span><i>↗</i></div><strong>{audience==='customers'?'Choose your time.':'Make availability visible.'}</strong><small>{audience==='customers'?'A calmer route from nearby to booked.':'A sharper window into every open slot.'}</small><div className="audience-card-pulse"/></div></div></section>
      <SiteFooter/>
    </main>
  </div>
}
