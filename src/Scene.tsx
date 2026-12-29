import { Suspense, memo, useMemo, useRef, useState, useEffect, useLayoutEffect } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useEnvironment, useTexture } from '@react-three/drei'
import * as T from 'three'
import { clamp, services } from './timeline.js'
import { BookingScene } from './Booking'
import { applyCameraPose } from './components/three/CameraController'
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
  invalidate?:()=>void
}
type Props={
  motion:React.RefObject<Motion>;
  chapter:number;
  selected:number;
  date:string;
  slot:string;
  fallback:()=>void;
  onStageLoading?:(loading:boolean)=>void;
  onFootballSync?:(opacity:number,frameProgress:number,keepWarm?:boolean)=>void;
  onBadmintonSync?:(opacity:number,frameProgress:number,keepWarm?:boolean)=>void;
  onCricketSync?:(opacity:number,frameProgress:number,keepWarm?:boolean)=>void;
  onFitnessSync?:(opacity:number,frameProgress:number,keepWarm?:boolean)=>void;
  onSalonSync?:(opacity:number,frameProgress:number,keepWarm?:boolean)=>void;
  onCarwashSync?:(opacity:number,frameProgress:number,keepWarm?:boolean)=>void;
  onVenuesSync?:(opacity:number,frameProgress:number,keepWarm?:boolean)=>void;
  onExperienceSync?:(opacity:number,frameProgress:number,keepWarm?:boolean)=>void
}

function SetPiece({index,name,selected,date,slot,onReady}:{index:number;name:string;selected:number;date:string;slot:string;onReady?:(i:number)=>void}){
  const mobile=useThree(s=>s.size.width<760)
  const env=useEnvironment({files:'/assets/studio_small_08.hdr'})
  useLayoutEffect(()=>{markScene(sceneKey(index,name),'CPU_READY');onReady?.(index)},[index,name,onReady])
  return <group name={'stage-'+index} visible={false} userData={{env,name,index,gpuReady:false,exposure:1.08,ambient:.75}}>
    <ambientLight intensity={.5}/>
    <directionalLight position={[5,10,7]} color="#ffe6c4" intensity={2.5}/>
    <directionalLight position={[-5,2,4]} color="#ffc096" intensity={1.5}/>
    <directionalLight position={[2,3,-5]} color="#abcaff" intensity={2.8}/>
    {index===0?<group position={mobile?[.31,1.91,0]:[2.35,.2,0]} scale={mobile?.62:.9}>
      <HeroPhoneStack />
    </group>:index===9?null:<BookingScene confirm={false} selected={selected} date={date} slot={slot}/>} 
  </group>
}
const CachedSetPiece=memo(SetPiece)

function HeroPhoneStack(){
  const root=useRef<T.Group>(null)
  const mesh=useRef<T.Mesh>(null)
  const {invalidate,scene}=useThree()
  const texture=useTexture('/assets/pys-landing-silver-phone.webp')
  const entrance=useRef({start:0,done:false})
  const reduceMotion=useMemo(()=>typeof window!=='undefined'&&window.matchMedia('(prefers-reduced-motion: reduce)').matches,[])
  texture.colorSpace=T.SRGBColorSpace
  texture.anisotropy=4
  useLayoutEffect(()=>{
    entrance.current={start:0,done:reduceMotion}
    if(root.current){root.current.position.y=reduceMotion?0:-.14;root.current.scale.setScalar(reduceMotion?1:.985)}
    const material=mesh.current?.material
    if(material && !Array.isArray(material)) material.opacity=reduceMotion?1:0
    invalidate()
  },[reduceMotion,invalidate])
  useFrame(()=>{
    const stage=findStage(mesh.current)
    const activeStage=scene.userData.activeStageA as number|undefined
    // World toggles Three.js visibility only around its manual render calls.
    // Use the logical active-stage marker instead, otherwise the first frame
    // would always see the stage as hidden and the entrance could never start.
    if(!stage||activeStage!==stage.userData.index||entrance.current.done)return
    if(!entrance.current.start)entrance.current.start=performance.now()
    const elapsed=performance.now()-entrance.current.start
    const t=T.MathUtils.clamp((elapsed-180)/1050,0,1)
    const eased=1-Math.pow(1-t,3)
    if(root.current){root.current.position.y=-.14*(1-eased);root.current.scale.setScalar(.985+.015*eased)}
    const material=mesh.current?.material
    if(material && !Array.isArray(material)) material.opacity=eased
    if(t>=1){
      if(material && !Array.isArray(material))material.opacity=1
      entrance.current.done=true
    }else invalidate()
  })
  return <group ref={root}>
    <mesh ref={mesh} scale={[5.4,3.834,1]} renderOrder={2}>
      <planeGeometry args={[1,1]}/>
      <meshBasicMaterial map={texture} transparent opacity={0} toneMapped={false} depthWrite={false} depthTest={false}/>
    </mesh>
  </group>
}
function findStage(node:T.Object3D|null){
  let current=node
  while(current){
    if(typeof current.userData?.index==='number')return current
    current=current.parent
  }
  return null
}
function createBlend(){
  const rt=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,depthBuffer:true,minFilter:T.LinearFilter,magFilter:T.LinearFilter})
  const warmup=new T.WebGLRenderTarget(4,4,{depthBuffer:true,minFilter:T.LinearFilter,magFilter:T.LinearFilter})
  const quad=new T.Scene(),cam=new T.OrthographicCamera(-1,1,1,-1,0,1)
  const mat=new T.ShaderMaterial({transparent:true,depthTest:false,depthWrite:false,
    uniforms:{frame:{value:rt.texture},opacity:{value:0},zoom:{value:1}},
    vertexShader:'varying vec2 v;uniform float zoom;void main(){v=(uv-.5)/zoom+.5;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:`uniform sampler2D frame;uniform float opacity;varying vec2 v;
    void main(){
      vec4 col=texture2D(frame,v);
      gl_FragColor=vec4(col.rgb/max(.001,col.a),col.a*opacity);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`})
  const geo=new T.PlaneGeometry(2,2);quad.add(new T.Mesh(geo,mat))
  return {rt,warmup,quad,cam,mat,dispose:()=>{rt.dispose();warmup.dispose();geo.dispose();mat.dispose()}}
}
function World({motion,chapter,selected,date,slot,fallback,onStageLoading,onFootballSync,onBadmintonSync,onCricketSync,onFitnessSync,onSalonSync,onCarwashSync,onVenuesSync,onExperienceSync,initialQuality}:Props&{initialQuality:QualityProfile}){
  const {camera,scene,gl,invalidate,size,setDpr}=useThree()
  const gpuProbe=useMemo(()=>{
    if(typeof window==='undefined')return null
    const ctx=gl.getContext() as WebGLRenderingContext
    const ext=ctx.getExtension('EXT_disjoint_timer_query_webgl2')
    const info={webgl2:ctx instanceof WebGL2RenderingContext,timerQuery:!!ext,renderer:'',vendor:''}
    try{const dbg=ctx.getExtension('WEBGL_debug_renderer_info');if(dbg){info.renderer=String(ctx.getParameter(dbg.UNMASKED_RENDERER_WEBGL)||'');info.vendor=String(ctx.getParameter(dbg.UNMASKED_VENDOR_WEBGL)||'')}}catch{}
    return info
  },[gl])
  useEffect(()=>{if(gpuProbe&&(location.hostname==='127.0.0.1'||location.hostname==='localhost'))Object.assign(window,{__PYS_GPU_DIAGNOSTICS__:gpuProbe})},[gpuProbe])
  const firstFrame=useRef<Set<number>>(new Set())
  const haze=useMemo(()=>new T.FogExp2(0x354365,.014),[])
  const blend=useMemo(createBlend,[])
  const heldRef=useRef(0)
  // Keep composited fade opacity independent from raw scroll velocity so
  // fast direction changes settle smoothly instead of snapping.
  const blendOpacity=useRef(0)
  const [qualityTier,setQualityTier]=useState<QualityTier>(initialQuality.tier)
  const qualityMonitor=useMemo(()=>new AdaptiveQualityMonitor(),[])
  const profile=QUALITY_PROFILES[qualityTier]
  const diagnosticsEnabled=useMemo(()=>typeof window!=='undefined'&&Boolean((window as Window&{__PYS_ENABLE_DIAGNOSTICS__?:boolean}).__PYS_ENABLE_DIAGNOSTICS__),[])
  const [prewarmTarget,setPrewarmTarget]=useState<number|null>(null)
  const [readyChapter,setReadyChapter]=useState<number|null>(null)
  const lastScrollAt=useRef(0)
  // Keep loader caches warm, but only mount the active transition window. Every visited
  // stage used to remain mounted, so invisible scenes still ran useFrame callbacks,
  // lights and scene-graph traversal on every demand-rendered frame.
  const visited=useRef<Set<number>>(new Set([0]))
  visited.current.add(chapter)
  if(prewarmTarget!==null&&prewarmTarget>=0&&prewarmTarget<=10){
    visited.current.add(prewarmTarget)
  }
  const mountedStages=useMemo(()=>{
    // Skip mounting heavy real-time 3D stages 1–7 (football through venues) — all use photorealistic 2D sequences
    const stages=new Set<number>([chapter,Math.max(0,chapter-1),Math.min(10,chapter+1)])
    if(prewarmTarget!==null)stages.add(prewarmTarget)
    stages.delete(1)
    stages.delete(2)
    stages.delete(3)
    stages.delete(4)
    stages.delete(5)
    stages.delete(6)
    stages.delete(7)
    stages.delete(10)
    return stages
  },[chapter,prewarmTarget])
  const onStageReady=useMemo(()=>()=>invalidate(),[invalidate])
  const frame=useRef({last:0,frames:0})
  const loadingState=useRef<boolean|null>(null)
  const names=['intro',...services.map(s=>s.id),'venues','booking','confirmation',({football:'stadium',fitness:'training',carwash:'wash-cafe'} as Record<string,string>)[services[selected].id]??services[selected].id]
  const reportLoading=(loading:boolean)=>{
    if(loadingState.current===loading)return
    loadingState.current=loading
    queueMicrotask(()=>onStageLoading?.(loading))
  }
  // A direct jump can skip the chapter whose idle callback would normally
  // prime the next scene. Prioritize the actual destination immediately, while
  // keeping the request deduplicated by the shared loader caches.
  useEffect(()=>{
    if((chapter>=1&&chapter<=7)||chapter===10)return
    const key=sceneKey(chapter,names[chapter])
    if(sceneStatus(key)==='NOT_REQUESTED')markScene(key,'ASSET_FETCHING')
    primeSceneAssets(chapter,selected,gl)
    markScene(key,'ASSET_DECODING')
  },[chapter,selected,gl])
  // Queue the nearest stage in the same loader cache used by the mounted scene.
  useEffect(()=>{
    if(readyChapter!==chapter)return
    const next=chapter<=6?8:Math.min(10,chapter+1)
    if(chapter>=9||next<=7||next===10||visited.current.has(next))return
    const timer=setTimeout(()=>{
      if(document.hidden)return
      const key=sceneKey(next,names[next])
      if(sceneStatus(key)==='NOT_REQUESTED')markScene(key,'ASSET_FETCHING')
      primeSceneAssets(next,selected,gl)
      markScene(key,'ASSET_DECODING')
    },chapter===0?250:300)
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
    gl.shadowMap.autoUpdate=profile.shadows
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
    timer=setTimeout(check,chapter===0?220:chapter<=6?180:Math.min(850,profile.prewarmDelayMs))
    return ()=>{
      cancelled=true
      if(timer)clearTimeout(timer)
      const cic=(window as unknown as {cancelIdleCallback?:(id:number)=>void}).cancelIdleCallback
      if(idleId!==null&&typeof cic==='function')cic(idleId)
    }
  },[chapter,profile.prewarmDelayMs,readyChapter])
  useEffect(()=>{
    // The crossfade target is sampled once more for the composited transition;
    // keeping it below full resolution removes a large fragment-pass cost while
    // preserving the soft cinematic blend.
    const ratio=Math.min(1,gl.getPixelRatio()*0.58)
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
    // Weighted Apple-like critically damped glide (identical forward & reverse)
    const distance=Math.abs(m.target-m.current)
    // A distant anchor jump should never be animated through every chapter:
    // doing so leaves the hero visible while the real destination is loading.
    // Keep the cinematic damping for adjacent chapters, but synchronize large
    // jumps directly to the scroll-authoritative destination.
    m.current=distance>1.25?m.target:(distance<.0008?m.target:T.MathUtils.damp(m.current,m.target,12.5,Math.min(dt,.05)))
    scene.userData.progress=clamp(m.current,0,10)
    // Animation eligibility is independent from Three.js visibility. World
    // temporarily toggles stage.visible while rendering crossfades, so model
    // callbacks must use this logical active-stage window instead.
    const stageIndex=Math.min(10,Math.floor(scene.userData.progress))
    const stageFraction=scene.userData.progress-stageIndex
    scene.userData.activeStageA=stageIndex
    scene.userData.activeStageB=stageFraction>.02&&stageFraction<.98?Math.min(10,stageIndex+1):-1
    if(distance>.0008||blendOpacity.current>.001)invalidate()
  },-2)
  useFrame(()=>{
    if(firstFrame.current.has(chapter))return
    firstFrame.current.add(chapter)
    if(location.hostname==='127.0.0.1'||location.hostname==='localhost'){
      const mark=`pys:first-visible-render:${chapter}`
      performance.mark(mark)
      const diagnostics=(window as Window&{__PYS_GPU_DIAGNOSTICS__?:any}).__PYS_GPU_DIAGNOSTICS__
      if(diagnostics)diagnostics.scenes={...(diagnostics.scenes??{}),[chapter]:{firstVisibleMark:mark,at:performance.now()}}
    }
  },-1)
  useFrame((_,dt)=>{
    const m=motion.current,p=scene.userData.progress??0
    if(!m.visible)return
    const index=Math.floor(p),fraction=p-index
    // Original quintic smootherstep curve (exact zero velocity & acceleration at both ends)
    const smoother=(t:number)=>{const c=clamp(t);return c*c*c*(c*(c*6-15)+10)}

    // All 6 services + Venues (stages 1–7) image sequences replace their 3D models inside the master timeline:
    //   - intro (0) → football (1): Football fades in over intro WebGL
    //   - football (1) → ... → carwash (6) → venues (7): pure 2D Canvas fades (0 GPU stall)
    //   - venues (7) → booking (8): Venues fades out over booking WebGL on exact final frame 96
    let footballOpacity=0
    let badmintonOpacity=0
    let cricketOpacity=0
    let fitnessOpacity=0
    let salonOpacity=0
    let carwashOpacity=0
    let venuesOpacity=0
    let experienceOpacity=0
    const footballFrameProgress=clamp((p-0.25)/1.35,0,1)
    const badmintonFrameProgress=clamp((p-1.25)/1.35,0,1)
    const cricketFrameProgress=clamp((p-2.25)/1.35,0,1)
    const fitnessFrameProgress=clamp((p-3.25)/1.35,0,1)
    const salonFrameProgress=clamp((p-4.25)/1.35,0,1)
    const carwashFrameProgress=clamp((p-5.25)/1.35,0,1)
    const venuesFrameProgress=clamp((p-6.25)/1.35,0,1)
    const experienceFrameProgress=clamp((p-9.25)/0.75,0,1)

    if(p>0.08&&p<1){
      footballOpacity=smoother((p-0.08)/0.84)
    }else if(p>=1&&p<1.92){
      footballOpacity=1
      badmintonOpacity=p<=1.08?0:smoother((p-1.08)/0.84)
    }else if(p>=1.92&&p<2.92){
      badmintonOpacity=1
      cricketOpacity=p<=2.08?0:smoother((p-2.08)/0.84)
    }else if(p>=2.92&&p<3.92){
      cricketOpacity=1
      fitnessOpacity=p<=3.08?0:smoother((p-3.08)/0.84)
    }else if(p>=3.92&&p<4.92){
      fitnessOpacity=1
      salonOpacity=p<=4.08?0:smoother((p-4.08)/0.84)
    }else if(p>=4.92&&p<5.92){
      salonOpacity=1
      carwashOpacity=p<=5.08?0:smoother((p-5.08)/0.84)
    }else if(p>=5.92&&p<6.92){
      carwashOpacity=1
      venuesOpacity=p<=6.08?0:smoother((p-6.08)/0.84)
    }else if(p>=6.92&&p<7.92){
      venuesOpacity=p<=7.08?1:1-smoother((p-7.08)/0.84)
    }else if(p>9.08){
      experienceOpacity=p>=9.92?1:smoother((p-9.08)/0.84)
    }

    onFootballSync?.(footballOpacity,footballFrameProgress,Math.abs(p-1)<=1.55)
    onBadmintonSync?.(badmintonOpacity,badmintonFrameProgress,Math.abs(p-2)<=1.55)
    onCricketSync?.(cricketOpacity,cricketFrameProgress,Math.abs(p-3)<=1.55)
    onFitnessSync?.(fitnessOpacity,fitnessFrameProgress,Math.abs(p-4)<=1.55)
    onSalonSync?.(salonOpacity,salonFrameProgress,Math.abs(p-5)<=1.55)
    onCarwashSync?.(carwashOpacity,carwashFrameProgress,Math.abs(p-6)<=1.55)
    onVenuesSync?.(venuesOpacity,venuesFrameProgress,Math.abs(p-7)<=1.55)
    onExperienceSync?.(experienceOpacity,experienceFrameProgress,Math.abs(p-10)<=1.55)

    // When any 2D sequence completely covers the viewport, skip WebGL rendering (zero wasted GPU work)
    if(footballOpacity>=0.998||badmintonOpacity>=0.998||cricketOpacity>=0.998||fitnessOpacity>=0.998||salonOpacity>=0.998||carwashOpacity>=0.998||venuesOpacity>=0.998||experienceOpacity>=0.998){
      if(diagnosticsEnabled)Object.assign(window,{__PYS_STATE__:{target:m.target,current:p,chapter,
        stage:experienceOpacity>=0.5?10:venuesOpacity>=0.5?7:carwashOpacity>=0.5?6:salonOpacity>=0.5?5:fitnessOpacity>=0.5?4:cricketOpacity>=0.5?3:badmintonOpacity>=0.5?2:1,incoming:null,blend:0,
        view:experienceOpacity>=0.5?'experience':venuesOpacity>=0.5?'venues':carwashOpacity>=0.5?'carwash':salonOpacity>=0.5?'salon':fitnessOpacity>=0.5?'fitness':cricketOpacity>=0.5?'cricket':badmintonOpacity>=0.5?'badminton':'football',
        footballOpacity,badmintonOpacity,cricketOpacity,fitnessOpacity,salonOpacity,carwashOpacity,venuesOpacity,experienceOpacity,
        footballFrameProgress,badmintonFrameProgress,cricketFrameProgress,fitnessFrameProgress,salonFrameProgress,carwashFrameProgress,venuesFrameProgress,experienceFrameProgress,quality:qualityTier}})
      return
    }

    // During intro → football fade, render intro as the WebGL base underneath
    if(p>0&&p<1&&footballOpacity>0){
      const introObj=scene.children.find(o=>o.name==='stage-0')
      if(introObj){
        const {name,env,index:stageIndex,ambient,exposure}=introObj.userData
        scene.fog=null;scene.environment=env;scene.environmentIntensity=ambient;gl.toneMappingExposure=exposure
        applyCameraPose(camera as T.PerspectiveCamera,name,clamp(p-stageIndex+0.5,0,1),size.width)
        gl.info.reset();gl.setRenderTarget(null);gl.autoClear=true
        introObj.visible=true;gl.render(scene,camera);introObj.visible=false
        if(diagnosticsEnabled)Object.assign(window,{__PYS_STATE__:{target:m.target,current:p,chapter,stage:0,
          incoming:1,blend:footballOpacity,view:footballOpacity>=0.5?'football':'intro',footballOpacity,badmintonOpacity,cricketOpacity,fitnessOpacity,salonOpacity,carwashOpacity,venuesOpacity,quality:qualityTier}})
      }
      return
    }

    // During venues → booking fade, render booking as the WebGL base underneath
    if(p>=7&&p<8&&venuesOpacity>0){
      const bookingObj=scene.children.find(o=>o.name==='stage-8')
      if(bookingObj){
        const {name,env,index:stageIndex,ambient,exposure}=bookingObj.userData
        scene.fog=null;scene.environment=env;scene.environmentIntensity=ambient;gl.toneMappingExposure=exposure
        applyCameraPose(camera as T.PerspectiveCamera,name,clamp(p-stageIndex+0.5,0,1),size.width)
        gl.info.reset();gl.setRenderTarget(null);gl.autoClear=true
        bookingObj.visible=true;gl.render(scene,camera);bookingObj.visible=false
        if(bookingObj.userData.index===chapter&&readyChapter!==chapter)queueMicrotask(()=>setReadyChapter(chapter))
        if(diagnosticsEnabled)Object.assign(window,{__PYS_STATE__:{target:m.target,current:p,chapter,stage:8,
          incoming:null,blend:1-venuesOpacity,view:venuesOpacity>=0.5?'venues':'booking',footballOpacity,badmintonOpacity,cricketOpacity,fitnessOpacity,salonOpacity,carwashOpacity,venuesOpacity,quality:qualityTier}})
      }else{
        invalidate()
      }
      return
    }

    // During confirmation → experience fade, render confirmation (stage-9) as the WebGL base underneath
    if(p>9&&experienceOpacity>0){
      const confirmObj=scene.children.find(o=>o.name==='stage-9')
      if(confirmObj){
        const {name,env,index:stageIndex,ambient,exposure}=confirmObj.userData
        scene.fog=null;scene.environment=env;scene.environmentIntensity=ambient;gl.toneMappingExposure=exposure
        applyCameraPose(camera as T.PerspectiveCamera,name,clamp(p-stageIndex+0.5,0,1),size.width)
        gl.info.reset();gl.setRenderTarget(null);gl.autoClear=true
        confirmObj.visible=true;gl.render(scene,camera);confirmObj.visible=false
        if(diagnosticsEnabled)Object.assign(window,{__PYS_STATE__:{target:m.target,current:p,chapter,stage:9,
          incoming:10,blend:experienceOpacity,view:experienceOpacity>=0.5?'experience':'confirmation',experienceOpacity,quality:qualityTier}})
      }else{
        invalidate()
      }
      return
    }

    // Smooth symmetrical crossfade (0% → 100%) between all other consecutive 3D scenes
    const fadeT=clamp((fraction-.08)/.84)
    const k=fadeT*fadeT*fadeT*(fadeT*(fadeT*6-15)+10)
    let first:T.Object3D|undefined,second:T.Object3D|undefined
    for(let i=0;i<scene.children.length;i++){
      const o=scene.children[i]
      if(!o.name.startsWith('stage-'))continue
      if(o.userData.index===index)first=o
      else if(o.userData.index===index+1)second=o
    }
    const wanted=k>=.5?Math.min(10,index+1):index
    // Avoid rendering both full scenes for the imperceptible tails of the
    // crossfade. The outgoing scene owns the first 8% and the incoming scene
    // owns the final 8%; the expensive dual render is reserved for the visible
    // portion of the transition.
    const overlap=k>.04&&k<.96&&Boolean(first)&&Boolean(second)
    // Always keep `first` as the base during overlap so it NEVER pops out at k=0.5!
    // Outside overlap, render whichever single scene owns the viewport.
    const active=overlap?first:(k>=.96?second:first)??(wanted===index+1?second:first)
    if(!active){
      // Keep the last composited frame while Suspense prepares a skipped
      // destination, but continue the demand loop so the scene can take over
      // immediately when its assets finish decoding. Without this invalidation
      // a fast jump could leave the previous frame frozen until another input
      // event arrived.
      invalidate()
      reportLoading(true)
      // Keep the last valid frame on screen while Suspense prepares a skipped
      // destination. Clearing here produced a blank flash during fast jumps.
      if(diagnosticsEnabled)Object.assign(window,{__PYS_STATE__:{target:m.target,current:p,chapter,stage:wanted,
        incoming:null,blend:0,view:'loading:'+names[wanted],quality:qualityTier,loading:true}})
      return
    }
    const current=overlap&&k>=.5?second!:active
    heldRef.current=current.userData.index
    const draw=(o:T.Object3D)=>{
      const {name,env,index:stageIndex,ambient,exposure}=o.userData
      const key=sceneKey(stageIndex,name)
      if(sceneStatus(key)!=='READY')markScene(key,'GPU_PREPARING')
      scene.fog=name==="football"||name==="venues"?haze:null;scene.environment=env;scene.environmentIntensity=ambient;gl.toneMappingExposure=exposure
      // Symmetrical smooth camera progress for both forward and reverse scrolling
      const camProgress=clamp(p-stageIndex+0.5,0,1)
      applyCameraPose(camera as T.PerspectiveCamera,name,camProgress,size.width)
      o.visible=true
      gl.render(scene,camera)
      if(gl.getRenderTarget()===null&&sceneStatus(key)!=='READY')markScene(key,'READY')
      o.visible=false
    }
    // Upload textures and compile the scene's materials into a tiny offscreen
    // target before allowing it onto the page. This prevents a first visible
    // frame with missing maps, pale materials, or half-compiled shaders on
    // production/CDN cold starts.
    const warmupStages=[active,...(overlap&&second?[second]:[])].filter((o,i,a)=>o&&!o.userData.gpuReady&&a.indexOf(o)===i)
    // Do not submit a full-scene warm-up render in the middle of an active
    // scroll gesture. The previous valid frame remains on screen while the
    // bounded preparation waits for a quiet window, avoiding multi-hundred-ms
    // callbacks on fast Salon/Car Wash entries.
    const quietForWarmup=performance.now()-lastScrollAt.current>180
    if(warmupStages.length&&!quietForWarmup){
      invalidate();reportLoading(true);return
    }
    if(warmupStages.length){
      gl.setRenderTarget(blend.warmup)
      for(const stage of warmupStages)draw(stage)
      gl.setRenderTarget(null)
      warmupStages.forEach(stage=>{stage.userData.gpuReady=true})
      invalidate()
      reportLoading(true)
      return
    }
    gl.info.reset();gl.setRenderTarget(null);gl.autoClear=true
    draw(active)
    // All scene lights opt into static shadow maps. Once the first frame has
    // submitted those maps, prevent the renderer from reconsidering them on
    // every scroll frame. This removes redundant shadow work without changing
    // the authored lighting or animated object transforms.
    if(gl.shadowMap.enabled&&gl.shadowMap.autoUpdate)gl.shadowMap.autoUpdate=false
    if(active.userData.index===chapter&&readyChapter!==chapter)queueMicrotask(()=>setReadyChapter(chapter))
    reportLoading(false)
    const basePos=camera.position.toArray()
    if(overlap&&second){
      gl.setRenderTarget(blend.rt);draw(second);gl.setRenderTarget(null)
      blendOpacity.current=T.MathUtils.damp(blendOpacity.current,k,18,Math.min(dt,.05))
      blend.mat.uniforms.opacity.value=blendOpacity.current
      // Gentle Apple-like depth settle as the incoming model glides in (1.035 → 1.0)
      blend.mat.uniforms.zoom.value=1.035-0.035*blendOpacity.current
      gl.autoClear=false;gl.render(blend.quad,blend.cam);gl.autoClear=true
    }else{
      blendOpacity.current=T.MathUtils.damp(blendOpacity.current,0,18,Math.min(dt,.05))
      blend.mat.uniforms.opacity.value=blendOpacity.current
    }
    const f=frame.current,now=performance.now()
    if(f.last){
      const nextTier=qualityMonitor.record(now-f.last,now,qualityTier)
      if(nextTier&&nextTier!==qualityTier)setQualityTier(nextTier)
    }
    f.last=now;f.frames++
    const metrics={frames:f.frames,drawCalls:gl.info.render.calls,triangles:gl.info.render.triangles,
      textures:gl.info.memory.textures,geometries:gl.info.memory.geometries,webgl:gl.capabilities.isWebGL2,dpr:gl.getPixelRatio(),quality:qualityTier}
    if(diagnosticsEnabled)Object.assign(window,{__PYS_STATE__:{target:m.target,current:p,chapter,camera:basePos,stage:active.userData.index,
      incoming:overlap&&second?second.userData.index:null,blend:overlap?k:0,view:current.userData.name,...metrics},__PYS_METRICS__:metrics})
  },1)
  return <>{names.map((name,i)=>mountedStages.has(i)&&<Suspense fallback={null} key={i+'-'+name}>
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
