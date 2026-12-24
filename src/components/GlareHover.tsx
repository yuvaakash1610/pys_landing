// Lucian UX/UI Prompt #419 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#419
import {useEffect,useRef} from 'react'
import './GlareHover.css'

type Props={children:React.ReactNode;className?:string;mode?:'hover'|'loop';variant?:'streak'|'twin'|'sheen';glareColor?:string;glareOpacity?:number;glareSize?:number;softness?:number;glareAngle?:number;blendMode?:string;rimGlint?:boolean;transitionDuration?:number;interval?:number;playOnce?:boolean;intro?:boolean}
export default function GlareHover({children,className='',mode='hover',variant='streak',glareColor='#fff',glareOpacity=.25,glareSize=30,softness=.65,glareAngle=-45,blendMode='screen',rimGlint=true,transitionDuration=900,interval=3}:Props){
  const root=useRef<HTMLDivElement>(null),band=useRef<HTMLSpanElement>(null)
  useEffect(()=>{const el=root.current,b=band.current;if(!el||!b)return;let timer=0;const sweep=()=>{b.animate([{transform:'translateX(-150%) rotate(-24deg)'},{transform:'translateX(250%) rotate(-24deg)'}],{duration:transitionDuration,easing:'cubic-bezier(.22,1,.36,1)'})};const enter=()=>sweep();el.addEventListener('pointerenter',enter);if(mode==='loop')timer=window.setInterval(sweep,Math.max(1200,interval*1000));return()=>{el.removeEventListener('pointerenter',enter);window.clearInterval(timer)}},[mode,transitionDuration,interval])
  return <div ref={root} className={`glare-hover ${className}`} style={{'--glare-color':glareColor,'--glare-opacity':glareOpacity,'--glare-size':`${glareSize}%`,'--glare-angle':`${glareAngle}deg`,'--glare-blend':blendMode,'--glare-softness':softness,'--glare-variant':variant,'--glare-rim':rimGlint?'1':'0'} as React.CSSProperties}>{children}<span ref={band} className="glare-hover__band" aria-hidden="true"/></div>
}
