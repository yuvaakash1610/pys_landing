import {useEffect,useRef,useState} from 'react'

type Props={text:string;as?:'span'|'p'|'em';className?:string;delay?:number;stepDuration?:number;blur?:number;distance?:number;indexOffset?:number}

/** Lightweight dependency-free BlurText entrance for the Features copy. */
export default function BlurText({text,as='span',className='',delay=110,stepDuration=.75,blur=8,distance=24,indexOffset=0}:Props){
  const ref=useRef<HTMLElement>(null),[visible,setVisible]=useState(false)
  useEffect(()=>{const node=ref.current;if(!node)return;const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;if(reduced){setVisible(true);return}const observer=new IntersectionObserver(entries=>{if(entries.some(entry=>entry.isIntersecting)){setVisible(true);observer.disconnect()}},{threshold:.12});observer.observe(node);return()=>observer.disconnect()},[])
  const Tag=as as 'span'|'p'|'em',words=text.split(' ')
  return <Tag ref={ref as never} className={`blur-text ${visible?'is-visible':''} ${className}`} aria-label={text} style={{'--blur-px':`${blur}px`,'--blur-distance':`${distance}px`,'--blur-step':`${stepDuration}s`,'--blur-delay':`${delay}ms`} as React.CSSProperties}>{words.map((word,i)=><span className="blur-text-word" key={`${word}-${i}`} style={{'--blur-index':indexOffset+i} as React.CSSProperties}>{word}{i<words.length-1?' ':''}</span>)}</Tag>
}
