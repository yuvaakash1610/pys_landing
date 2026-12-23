import { Suspense, memo, useMemo, useRef, useState, useEffect, useLayoutEffect } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useEnvironment } from '@react-three/drei'
import * as T from 'three'
import { clamp, services, smooth } from './timeline.js'
import { Product } from './Models'
import { Pitch, Sky } from './Pitch'
import { BookingScene } from './Booking'
import { VenueVisit } from './VenueVisit'
import { Venue } from './Architecture'
import { applyCameraPose } from './components/three/CameraController'
import { explodedConfigs } from './components/immersive/sectionConfig'
import {primeSceneAssets} from './sceneAssets'
import {markScene,sceneKey,sceneStatus} from './readiness'
import {
  AdaptiveQualityMonitor,
  QUALITY_PROFILES,
  detectInitialQuality,
  type QualityProfile,
  type QualityTier
} from './components/three/qualityProfile'

export type Motion={
  target:number;current:number;visible:boolean;reduced:boolean;mobile:boolean;
  sectionProgress:Record<string,number>;
  pinnedSection:string|null;
  invalidate?:()=>void
}
type Props={motion:React.RefObject<Motion>;chapter:number;selected:number;date:string;slot:string;fallback:()=>void;onStageLoading?:(loading:boolean)=>void}

function SetPiece({index,name,selected,date,slot,onReady}:{index:number;name:string;selected:number;date:string;slot:string;onReady?:(i:number)=>void}){
  const mobile=useThree(s=>s.size.width<760)
  const dark=name==='football'||name==='venues'||name==='stadium',outdoor=dark||name==='cricket'||name==='wash-cafe',product=index===0||index===8||index===9
  const file=dark?'qwantani_dusk_1_puresky':outdoor?'evening_field':product?'studio_small_08':'stadium_exterior'
  const env=useEnvironment({files:'/assets/'+file+'.hdr'})
  useLayoutEffect(()=>{markScene(sceneKey(index,name),'CPU_READY');onReady?.(index)},[index,name,onReady])
  return <group name={'stage-'+index} visible={false} userData={{env,name,index,exposure:outdoor?.88:product?1.08:.96,ambient:dark?.13:outdoor?.72:product?.75:.35}}>
    {outdoor&&<Sky map={env} evening={dark}/>}
    {product&&<>
      <ambientLight intensity={.5}/>
      <directionalLight position={[5,10,7]} color="#ffe6c4" intensity={2.5}/>
      <directionalLight position={[-5,2,4]} color="#ffc096" intensity={1.5}/>
      <directionalLight position={[2,3,-5]} color="#abcaff" intensity={2.8}/>
    </>}
    {index===0?<group position={mobile?[.31,1.91,0]:[2.55,.16,0]} scale={mobile?.6:.9}>
      <Product date={date} slot={slot} selected={selected}/>
      <group position={[-.6,0,-1.25]} rotation={[0,0,-.35]}>
        {[1,1.16].map(v=><mesh key={v} scale={[v*2.75,v*1.8,1]}><ringGeometry args={[.998,1,160]}/><meshBasicMaterial color="#d18c53" transparent opacity={.26} side={T.DoubleSide}/></mesh>)}
      </group>
    </group>:product?<BookingScene confirm={index===9} selected={selected} date={date} slot={slot}/>:
      ['training','stadium','wash-cafe'].includes(name)?<VenueVisit name={name}/>:name==='football'?<Pitch/>:<Venue name={name}/>}
  </group>
}
const CachedSetPiece=memo(SetPiece)
function createBlend(){
  const rt=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,depthBuffer:true})
  const quad=new T.Scene(),cam=new T.OrthographicCamera(-1,1,1,-1,0,1)
  const mat=new T.ShaderMaterial({transparent:true,depthTest:false,depthWrite:false,
    uniforms:{frame:{value:rt.texture},opacity:{value:0}},
    vertexShader:'varying vec2 v; void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:`uniform sampler2D frame;uniform float opacity;varying vec2 v;
    void main(){
      vec4 col=texture2D(frame,v);
      gl_FragColor=vec4(col.rgb/max(.001,col.a),col.a*opacity);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`})
  const geo=new T.PlaneGeometry(2,2);quad.add(new T.Mesh(geo,mat))
  return {rt,quad,cam,mat,dispose:()=>{rt.dispose();geo.dispose();mat.dispose()}}
}
function World({motion,chapter,selected,date,slot,fallback,onStageLoading,initialQuality}:Props&{initialQuality:QualityProfile}){
  const {camera,scene,gl,invalidate,size,setDpr}=useThree()
  const haze=useMemo(()=>new T.FogExp2(0x354365,.014),[])
  const blend=useMemo(createBlend,[])
  const [held,setHeld]=useState(0)
  const [qualityTier,setQualityTier]=useState<QualityTier>(initialQuality.tier)
  const qualityMonitor=useMemo(()=>new AdaptiveQualityMonitor(),[])
  const profile=QUALITY_PROFILES[qualityTier]
  const [prewarmTarget,setPrewarmTarget]=useState<number|null>(null)
  const [readyChapter,setReadyChapter]=useState<number|null>(null)
  const lastScrollAt=useRef(0)
  // Keep every visited stage cached in memory (visible={false} when inactive).
  // Immediately prioritize the active chapter AND its direct next neighbor while scrolling
  // so destination scenes are never starved by an idle guard.
  const visited=useRef<Set<number>>(new Set([0]))
  visited.current.add(chapter)
  if(prewarmTarget!==null&&prewarmTarget>=0&&prewarmTarget<=10){
    visited.current.add(prewarmTarget)
  }
  const onStageReady=useMemo(()=>()=>invalidate(),[invalidate])
  const frame=useRef({last:0,frames:0})
  const loadingState=useRef<boolean|null>(null)
  const names=['intro',...services.map(s=>s.id),'venues','booking','confirmation',({football:'stadium',fitness:'training',carwash:'wash-cafe'} as Record<string,string>)[services[selected].id]??services[selected].id]
  const reportLoading=(loading:boolean)=>{
    if(loadingState.current===loading)return
    loadingState.current=loading
    queueMicrotask(()=>onStageLoading?.(loading))
  }
  // Queue the nearest stage in the same loader cache used by the mounted scene.
  useEffect(()=>{
    if(readyChapter!==chapter)return
    const next=Math.min(10,chapter+1)
    if(chapter>=10||visited.current.has(next))return
    const timer=setTimeout(()=>{
      if(document.hidden)return
      const key=sceneKey(next,names[next])
      if(sceneStatus(key)==='NOT_REQUESTED')markScene(key,'ASSET_FETCHING')
      primeSceneAssets(next,selected,gl)
      markScene(key,'ASSET_DECODING')
    },chapter===0?450:300)
    return ()=>clearTimeout(timer)
  },[chapter,selected,readyChapter])
  // Track scroll activity without intercepting native scrolling.
  useEffect(()=>{
    const onScroll=()=>{lastScrollAt.current=performance.now()}
    window.addEventListener('scroll',onScroll,{passive:true})
    return ()=>window.removeEventListener('scroll',onScroll)
  },[])
  // Apply adaptive DPR & shadow toggle whenever the quality tier changes (with hysteresis)
  useEffect(()=>{
    const targetDpr=Math.min(profile.dprMax,Math.max(profile.dprMin,window.devicePixelRatio))
    setDpr(targetDpr)
    gl.shadowMap.enabled=profile.shadows
    invalidate()
  },[profile,setDpr,gl,invalidate])
  // Mount one upcoming stage after a short quiet interval, before it is onscreen.
  useEffect(()=>{
    if(readyChapter!==chapter)return
    const next=Math.min(10,chapter+1)
    if(visited.current.has(next))return
    let cancelled=false
    let idleId:number|null=null
    let timer:ReturnType<typeof setTimeout>|null=null
    const check=()=>{
      if(cancelled||document.hidden)return
      const sinceScroll=performance.now()-lastScrollAt.current
      if(sinceScroll<140){
        timer=setTimeout(check,120)
        return
      }
      const ric=(window as unknown as {requestIdleCallback?:(cb:()=>void,opts?:{timeout:number})=>number}).requestIdleCallback
      if(typeof ric==='function'){
        idleId=ric(()=>{if(!cancelled)setPrewarmTarget(next)},{timeout:900})
      }else{
        setPrewarmTarget(next)
      }
    }
    timer=setTimeout(check,Math.min(850,profile.prewarmDelayMs))
    return ()=>{
      cancelled=true
      if(timer)clearTimeout(timer)
      const cic=(window as unknown as {cancelIdleCallback?:(id:number)=>void}).cancelIdleCallback
      if(idleId!==null&&typeof cic==='function')cic(idleId)
    }
  },[chapter,profile.prewarmDelayMs,readyChapter])
  useEffect(()=>{
    const ratio=gl.getPixelRatio()
    blend.rt.setSize(Math.max(1,Math.round(size.width*ratio)),Math.max(1,Math.round(size.height*ratio)))
  },[blend,size.width,size.height,gl])
  useEffect(()=>{
    const m=motion.current
    m.invalidate=invalidate
    const visibility=()=>{m.visible=!document.hidden;if(m.visible)invalidate()}
    document.addEventListener('visibilitychange',visibility)
    gl.domElement.addEventListener('webglcontextlost',fallback)
    return ()=>{document.removeEventListener('visibilitychange',visibility);gl.domElement.removeEventListener('webglcontextlost',fallback)}
  },[motion,gl,invalidate,fallback])
  useEffect(()=>()=>blend.dispose(),[blend])
  useFrame((_,dt)=>{
    const m=motion.current
    if(!m.visible)return
    // Critically damp the chapter coordinate so wheel, trackpad and touch input all
    // produce the same settled camera motion without a second scroll engine.
    const distance=Math.abs(m.target-m.current)
    m.current=distance<.0008?m.target:T.MathUtils.damp(m.current,m.target,18,Math.min(dt,.05))
    scene.userData.progress=clamp(m.current,0,10)
    scene.userData.sectionProgress=m.sectionProgress
    if(distance>.0008)invalidate()
  },-2)
  useFrame(()=>{
    const m=motion.current,p=scene.userData.progress??0
    if(!m.visible)return
    const index=Math.floor(p),fraction=p-index
    // Start revealing incoming 3D scene EARLY so its exploded model is ALREADY visible as its heading enters!
    const k=smooth((fraction-.08)/.50)
    const sets=scene.children.filter(o=>o.name.startsWith('stage-'))
    const stage=(n:number)=>sets.find(o=>o.userData.index===n)
    const first=stage(index),second=stage(index+1)
    const wanted=k>=.5?Math.min(10,index+1):index
    const wantedObj=stage(wanted)
    const active=k>=.5?wantedObj:first
    const overlap=k>0&&k<1&&Boolean(first)&&Boolean(second)
    if(!active){
      reportLoading(true)
      // Destination model is still loading: clear frame cleanly rather than showing the WRONG section's model
      gl.setRenderTarget(null);gl.autoClear=true;gl.clear()
      Object.assign(window,{__PYS_STATE__:{target:m.target,current:p,chapter,stage:wanted,
        incoming:null,blend:0,view:'loading:'+names[wanted],quality:qualityTier,loading:true}})
      return
    }
    const current=overlap&&k>=.45?second!:active
    if(current.userData.index!==held)setHeld(current.userData.index)
    const draw=(o:T.Object3D)=>{
      const {name,env,index,ambient,exposure}=o.userData
      const key=sceneKey(index,name)
      if(sceneStatus(key)!=='READY')markScene(key,'GPU_PREPARING')
      scene.fog=name==="football"||name==="venues"?haze:null;scene.environment=env;scene.environmentIntensity=ambient;gl.toneMappingExposure=exposure
      // Use independent continuous GSAP progress for exploded sports models
      const hasExploded=Boolean(explodedConfigs[name])
      const camProgress=hasExploded
        ? (m.sectionProgress[name] ?? clamp(p-index,0,1))
        : clamp(p-index,0,1)
      applyCameraPose(camera as T.PerspectiveCamera,name,camProgress,size.width)
      o.visible=true
      gl.render(scene,camera)
      if(sceneStatus(key)!=='READY')markScene(key,'READY')
      o.visible=false
    }
    gl.info.reset();gl.setRenderTarget(null);gl.autoClear=true
    draw(active)
    if(active.userData.index===chapter&&readyChapter!==chapter)queueMicrotask(()=>setReadyChapter(chapter))
    reportLoading(false)
    const basePos=camera.position.toArray()
    if(overlap&&second){
      gl.setRenderTarget(blend.rt);draw(second);gl.setRenderTarget(null)
      blend.mat.uniforms.opacity.value=k
      gl.autoClear=false;gl.render(blend.quad,blend.cam);gl.autoClear=true
    }
    const f=frame.current,now=performance.now()
    if(f.last){
      const nextTier=qualityMonitor.record(now-f.last,now,qualityTier)
      if(nextTier&&nextTier!==qualityTier)setQualityTier(nextTier)
    }
    f.last=now;f.frames++
    const metrics={frames:f.frames,drawCalls:gl.info.render.calls,triangles:gl.info.render.triangles,
      textures:gl.info.memory.textures,geometries:gl.info.memory.geometries,webgl:gl.capabilities.isWebGL2,dpr:gl.getPixelRatio(),quality:qualityTier}
    Object.assign(window,{__PYS_STATE__:{target:m.target,current:p,chapter,camera:basePos,stage:active.userData.index,
      incoming:overlap&&second?second.userData.index:null,blend:overlap?k:0,view:current.userData.name,...metrics},__PYS_METRICS__:metrics})
  },1)
  return <>{names.map((name,i)=>visited.current.has(i)&&<Suspense fallback={null} key={i+'-'+name}>
    <CachedSetPiece index={i} name={name} selected={selected} date={date} slot={slot} onReady={onStageReady}/>
  </Suspense>)}</>
}
export function Scene(props:Props){
  const initialQuality=useMemo(()=>detectInitialQuality(),[])
  return <Canvas shadows={initialQuality.shadows} frameloop="demand" dpr={[initialQuality.dprMin,initialQuality.dprMax]} camera={{position:[0,0,10],fov:36,near:.035,far:180}}
    gl={{alpha:true,antialias:initialQuality.antialias,powerPreference:'high-performance'}}
    onCreated={({gl})=>{gl.setClearColor(0x000000,0);gl.toneMapping=T.ACESFilmicToneMapping;gl.info.autoReset=false}}>
    <World {...props} initialQuality={initialQuality}/>
  </Canvas>
}
