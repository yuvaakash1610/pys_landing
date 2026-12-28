import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import { KTX2Loader } from 'three-stdlib'
import { smooth, services } from './timeline.js'
function screenTexture(invalidate:()=>void) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 1120
  const g = c.getContext('2d')!
  const round = (x:number,y:number,w:number,h:number,r:number,fill:string) => {
    g.fillStyle=fill; g.beginPath(); g.roundRect(x,y,w,h,r); g.fill()
  }
  const write = (s:string,x:number,y:number,size:number,weight:number,color:string) => {
    g.font=weight+' '+size+'px Arial'; g.fillStyle=color; g.fillText(s,x,y)
  }
  const draw = (photo?: HTMLImageElement) => {
    g.clearRect(0,0,512,1120)
    round(0,0,512,1120,43,'#f8f5ee')
    write('9:41',38,49,24,700,'#24221e')
    write('•••  ▰',410,48,22,700,'#24221e')
    round(196,17,120,29,16,'#111214')
    round(30,88,46,46,13,'#0247be')
    write('P',42,123,32,800,'#fff7e8')
    write('PickYourSlot',87,121,30,800,'#26221e')
    write('Find your slot',30,207,49,800,'#22211e')
    write('Discover services near you',32,244,25,400,'#716b62')
    round(30,272,244,52,25,'#eae5da')
    write('⌖  Chennai',49,307,24,700,'#4f483e')
    write('Popular nearby',30,390,32,800,'#27221c')
    round(30,415,452,265,22,'#386343')
    if (photo) {
      g.save(); g.beginPath(); g.roundRect(30,415,452,265,22); g.clip()
      g.drawImage(photo,30,415,452,265); g.restore()
    }
    round(45,430,102,35,17,'#0247be')
    write('SPORTS',58,454,18,800,'#fff')
    write('Football',32,727,35,800,'#24211d')
    write('Explore local pitches',32,760,23,400,'#746b60')
    write('Choose a time',32,830,29,800,'#24211d')
    for (let i=0;i<3;i++) {
      round(30+i*153,853,141,55,14,i===1?'#0247be':'#e8e2d6')
      write(['09:00','11:30','02:00'][i],52+i*153,889,23,700,i===1?'#fff':'#50483d')
    }
    round(30,944,452,66,22,'#0247be')
    write('Explore slots   →',143,988,27,800,'#fff')
    round(188,1080,136,8,4,'#292723')
  }
  draw()
  const t=new THREE.CanvasTexture(c)
  t.colorSpace=THREE.SRGBColorSpace
  t.anisotropy=4
  t.minFilter=THREE.LinearFilter
  t.magFilter=THREE.LinearFilter
  t.generateMipmaps=false
  const img=new Image()
  img.onload=()=>{draw(img); t.needsUpdate=true;invalidate()}
  img.onerror=()=>invalidate()
  img.src='/assets/football.webp'
  return t
}

const basisLoaders=new WeakMap<THREE.WebGLRenderer,KTX2Loader>()
function stageAncestor(node:THREE.Object3D|null) {
  let current=node
  while(current){
    if(current.name.startsWith('stage-'))return current
    current=current.parent
  }
  return undefined
}
export function basisExtension(gl:THREE.WebGLRenderer) {
  let k=basisLoaders.get(gl)
  if(!k){k=new KTX2Loader().setTranscoderPath('/basis/').detectSupport(gl);basisLoaders.set(gl,k)}
  return (loader:Parameters<NonNullable<Parameters<typeof useGLTF>[3]>>[0])=>{loader.setKTX2Loader(k!)}
}
function useLicensed(name:string,castShadow=true,receiveShadow=true) {
  const gl=useThree(s=>s.gl)
  const extend=useMemo(()=>basisExtension(gl),[gl])
  const {scene}=useGLTF('/models/licensed/'+(name==='family-sedan'?'family-sedan-optimized':name)+'.glb',true,true,extend)
  return useMemo(()=>{
    const obj=scene.clone(true)
    obj.updateMatrixWorld(true)
    obj.traverse(o=>{if(o instanceof THREE.Mesh){o.castShadow=castShadow;o.receiveShadow=receiveShadow}})
    return obj
  },[scene,castShadow,receiveShadow])
}
function boundsOf(obj:THREE.Object3D) {
  const box=new THREE.Box3().setFromObject(obj)
  return {center:box.getCenter(new THREE.Vector3()),size:box.getSize(new THREE.Vector3()),box}
}
export function Licensed({name,position,height,width,scale,rotation=0,ground=true,castShadow=true,receiveShadow=true}:{
  name:string;position:[number,number,number];height?:number;width?:number;
  scale?:[number,number,number];rotation?:number;ground?:boolean;castShadow?:boolean;receiveShadow?:boolean
}) {
  const obj=useLicensed(name,castShadow,receiveShadow)
  const b=useMemo(()=>boundsOf(obj),[obj])
  const s=height?height/b.size.y:width?width/b.size.x:1
  const factors=scale||[s,s,s]
  const lamps=useMemo(()=>{
    const list:THREE.MeshStandardMaterial[]=[]
    if(name==='floodlight-mast'||name==='family-sedan') obj.traverse(o=>{
      if(o instanceof THREE.Mesh) {
        const m=(o.material as THREE.MeshStandardMaterial).clone()
        o.material=m
        if(m.name==='flood_lens') list.push(m)
        if(m.name==='paint'||m.name==='paint_body'){
          m.color.set('#283947');m.metalness=.83;m.roughness=.19
          ;(m as THREE.MeshPhysicalMaterial).clearcoat=0
        }
        if(name==='family-sedan'&&['glass','lens','lens_red'].includes(m.name)){
          ;(m as THREE.MeshPhysicalMaterial).transmission=0
          m.transparent=true
          m.opacity=m.name==='glass' ? .32 : .58
          m.depthWrite=false
        }
        if(m.name==='light_front'||m.name==='projector') m.emissiveIntensity=3
      }
    })
    return list
  },[obj,name])
  const world=useThree(s=>s.scene)
  const root=useRef<THREE.Group>(null)
  useFrame(()=>{
    const stage=stageAncestor(root.current)
    const stageIndex=stage?.userData?.index as number|undefined
    const activeA=world.userData.activeStageA as number|undefined
    const activeB=world.userData.activeStageB as number|undefined
    // Neighboring stages stay mounted to keep loader caches warm, but should
    // not spend a frame updating their animation while outside the logical
    // active window. This deliberately does not read stage.visible because
    // World toggles that flag while rendering crossfade targets.
    if(stageIndex!==undefined&&activeA!==undefined&&stageIndex!==activeA&&stageIndex!==activeB)return
    if(name==='floodlight-mast'){
      const p=world.userData.progress as number||0
      const level=p>8?1:smooth((p-.61)/.51)
      for(const m of lamps) m.emissiveIntensity=.2+level*9
    }
  })
  return <group ref={root} position={position} rotation={[0,rotation,0]}>
    <group scale={factors}>
      <group position={[-b.center.x,ground?-b.box.min.y:-b.center.y,-b.center.z]}>
        <primitive object={obj}/>
      </group>
    </group>
  </group>
}
export function FloorProp({name,position,length,angle=0}:{name:string;position:[number,number,number];length:number;angle?:number}) {
  const obj=useLicensed(name)
  const prepared=useMemo(()=>{
    obj.rotation.x=Math.PI/2
    obj.updateMatrixWorld(true)
    return boundsOf(obj)
  },[obj])
  const s=length/Math.max(prepared.size.x,prepared.size.z)
  return <group position={position} rotation={[0,angle,0]}>
    <group scale={s}><group position={[-prepared.center.x,-prepared.box.min.y,-prepared.center.z]}>
      <primitive object={obj}/>
    </group></group>
  </group>
}
export function Product({booking=false,date,slot,selected}:{booking?:boolean;date:string;slot:string;selected:number}) {
  const phone=useLicensed('smartphone'), clock=useLicensed('wall-clock')
  const invalidate=useThree(s=>s.invalidate)
  const world=useThree(s=>s.scene)
  const screen=useMemo(()=>screenTexture(invalidate),[invalidate])
  const bookingScreen=useMemo(()=>panelTexture('phone',date,slot,selected),[date,slot,selected])
  const pb=useMemo(()=>boundsOf(phone),[phone])
  const cb=useMemo(()=>boundsOf(clock),[clock])
  const display=useMemo(()=>{
    const obj=phone.getObjectByName('screen')
    if(!(obj instanceof THREE.Mesh)) return null
    const geometry=obj.geometry.clone()
    geometry.computeBoundingBox()
    const bounds=geometry.boundingBox!
    const positions=geometry.getAttribute('position')
    const uv=new Float32Array(positions.count*2)
    for(let i=0;i<positions.count;i++){
      uv[i*2]=(positions.getX(i)-bounds.min.x)/(bounds.max.x-bounds.min.x)
      uv[i*2+1]=(positions.getY(i)-bounds.min.y)/(bounds.max.y-bounds.min.y)
    }
    geometry.setAttribute('uv',new THREE.BufferAttribute(uv,2))
    obj.geometry=geometry
    obj.material=new THREE.MeshBasicMaterial({
      map:booking?bookingScreen:screen,
      toneMapped:false,
      side:THREE.DoubleSide,
      // The GLB screen is a coplanar overlay inside the phone shell. Keeping
      // depth testing off prevents the shell's inner bevel from washing over
      // the UI on production GPUs, while renderOrder keeps the overlay stable.
      depthTest:false,
      depthWrite:false,
    })
    obj.renderOrder=20
    obj.position.z+=.0008
    return {geometry,material:obj.material}
  },[phone,booking,bookingScreen,screen])
  const hour=useMemo(()=>clock.getObjectByName('hand_hour'),[clock])
  const minute=useMemo(()=>clock.getObjectByName('hand_minute'),[clock])
  const second=useMemo(()=>clock.getObjectByName('hand_second'),[clock])
  const group=useRef<THREE.Group>(null)
  const phoneEntrance=useRef<THREE.Group>(null)
  const clockEntrance=useRef<THREE.Group>(null)
  const entrance=useRef({start:0,done:booking})
  const reduceMotion=useMemo(()=>typeof window!=='undefined'&&window.matchMedia('(prefers-reduced-motion: reduce)').matches,[])
  const fadeMaterials=useMemo(()=>{
    if(booking)return [] as Array<{material:THREE.Material&{opacity:number;transparent:boolean};opacity:number;transparent:boolean;kind:'phone'|'clock'}>
    const entries:Array<{material:THREE.Material&{opacity:number;transparent:boolean};opacity:number;transparent:boolean;kind:'phone'|'clock'}>=[]
    const cloneOn=(root:THREE.Object3D,kind:'phone'|'clock')=>root.traverse(node=>{
      if(!(node instanceof THREE.Mesh))return
      const source=node.material
      if(Array.isArray(source)){
        node.material=source.map(material=>{
          const clone=material.clone() as THREE.Material&{opacity:number;transparent:boolean}
          entries.push({material:clone,opacity:clone.opacity,transparent:clone.transparent,kind})
          return clone
        })
      }else{
        const clone=source.clone() as THREE.Material&{opacity:number;transparent:boolean}
        entries.push({material:clone,opacity:clone.opacity,transparent:clone.transparent,kind})
        node.material=clone
      }
    })
    cloneOn(phone,'phone');cloneOn(clock,'clock')
    return entries
  },[booking,phone,clock,display])
  useEffect(()=>()=>screen.dispose(),[screen])
  useEffect(()=>()=>bookingScreen.dispose(),[bookingScreen])
  useEffect(()=>()=>{display?.geometry.dispose();display?.material.dispose()},[display])
  useEffect(()=>()=>fadeMaterials.forEach(entry=>entry.material.dispose()),[fadeMaterials])
  useLayoutEffect(()=>{
    if(booking)return
    const immediate=reduceMotion
    // Start only after World has completed its offscreen GPU warm-up. A
    // non-zero timestamp here bypasses that gate and can reveal the phone
    // while its screen shader/texture is still being uploaded.
    entrance.current={start:0,done:immediate}
    const setInitial=(node:THREE.Group|null,baseY:number,offset:number)=>{
      if(!node)return
      node.position.y=baseY+(immediate?0:offset)
      node.scale.setScalar(immediate?1:.985)
    }
    setInitial(phoneEntrance.current,0,-.14)
    setInitial(clockEntrance.current,.55,-.14)
    fadeMaterials.forEach(entry=>{
      entry.material.transparent=true
      entry.material.opacity=immediate?entry.opacity:0
    })
    invalidate()
    return ()=>fadeMaterials.forEach(entry=>{
      entry.material.opacity=entry.opacity
      entry.material.transparent=entry.transparent
    })
  },[booking,reduceMotion,fadeMaterials,invalidate])
  useFrame(()=>{
    const stage=stageAncestor(group.current)
    const stageIndex=stage?.userData?.index as number|undefined
    const activeA=world.userData.activeStageA as number|undefined
    const activeB=world.userData.activeStageB as number|undefined
    if(stageIndex!==undefined&&activeA!==undefined&&stageIndex!==activeA&&stageIndex!==activeB)return
    const p=world.userData.progress as number||0
    if(group.current&&!booking) group.current.rotation.set(-.055+Math.sin(p*2)*.035,-.24+p*.30,-.12+p*.20)
    if(hour) hour.rotation.z=-(10+10/60+p*.12)*Math.PI/6
    if(minute) minute.rotation.z=-(10+p*1.2)*Math.PI/30
    if(second) second.rotation.z=-p*.25
    if(booking||entrance.current.done)return
    // World performs an offscreen GPU warm-up render first. Do not begin the
    // entrance until that stage has uploaded its textures and compiled its
    // materials, otherwise production cold loads can fade in an incomplete
    // phone/clock frame.
    if(!entrance.current.start){
      const stageData=stageAncestor(group.current)?.userData as {gpuReady?:boolean}|undefined
      if(!stageData?.gpuReady)return
      entrance.current.start=performance.now()
      invalidate()
      return
    }
    const elapsed=performance.now()-entrance.current.start
    // A scroll gesture should never leave the hero half-entered. Complete the
    // short entrance as soon as the scroll-controlled camera starts moving.
    const earlyScroll=p>.035
    const ease=(value:number)=>{const t=THREE.MathUtils.clamp(value,0,1);return 1-Math.pow(1-t,3)}
    const clockT=earlyScroll?1:ease((elapsed-150)/1050)
    const phoneT=earlyScroll?1:ease((elapsed-300)/1050)
    const apply=(node:THREE.Group|null,baseY:number,t:number,offset:number)=>{
      if(!node)return
      node.position.y=baseY+offset*(1-t)
      node.scale.setScalar(.985+.015*t)
    }
    apply(clockEntrance.current,.55,clockT,-.14)
    apply(phoneEntrance.current,0,phoneT,-.14)
    const setOpacity=()=>fadeMaterials.forEach(entry=>{
      entry.material.transparent=true
      entry.material.opacity=entry.opacity*(entry.kind==='clock'?clockT:phoneT)
    })
    setOpacity()
    if(clockT>=1&&phoneT>=1||elapsed>2800){
      fadeMaterials.forEach(entry=>{entry.material.opacity=entry.opacity;entry.material.transparent=entry.transparent})
      entrance.current.done=true
    }else invalidate()
  })
  return <group ref={group}>
    <group ref={phoneEntrance}>
    <group scale={4.08/pb.size.y}>
      <group position={[-pb.center.x,-pb.center.y,-pb.center.z]}>
        <primitive object={phone}/>
      </group>
    </group>
    </group>
    <group ref={clockEntrance} position={booking?[1.96,.88,-.65]:[-1.55,.55,-.4]}>
    <group scale={(booking?2.06:2.56)/cb.size.y}>
      <group position={[-cb.center.x,-cb.center.y,-cb.center.z]}><primitive object={clock}/></group>
    </group>
    </group>
  </group>
}

function panelTexture(kind:string,date:string,slot:string,selected:number) {
  const c=document.createElement('canvas'); c.width=512; c.height=kind==='phone'?1024:420
  const g=c.getContext('2d')!
  const h=c.height
  g.fillStyle='#f4efe4'; g.fillRect(0,0,512,h)
  const text=(s:string,x:number,y:number,size:number,color='#28231f',weight=700)=>{
    g.fillStyle=color;g.font=weight+' '+size+'px Arial';g.fillText(s,x,y)
  }
  text('PICK YOUR SLOT',32,49,21,'#013694',800)
  if(kind==='phone') {
    text('Booking summary',32,150,38)
    text(services[selected].name,32,225,34)
    text(date,32,290,25,'#655c50'); text(slot,32,334,25,'#655c50')
    g.fillStyle='#0247be';g.fillRect(32,400,448,65)
    text('Demo confirmed',128,443,25,'#ffffff')
  } else if(kind==='calendar') {
    text('Your calendar',32,110,39)
    text(date,32,157,24,'#655c50')
    for(let i=0;i<7;i++){
      g.fillStyle=i===0?'#0247be':'#e4ddce';g.fillRect(32+i*65,185,54,60)
      text(String(i+1).padStart(2,'0'),40+i*65,225,21,i===0?'white':'#40372d')
    }
    text('Available slots',32,310,25)
    text(slot+'   /   '+services[selected].name,32,360,26,'#013694')
  } else {
    text('Booking confirmed',32,116,36)
    text(services[selected].name+'  ·  '+slot,32,180,27)
    text(date,32,225,24,'#655c50')
    text('DEMONSTRATION',32,350,20,'#013694')
  }
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t
}
export function TextPanel({kind,date,slot,selected,position,scale}:{
  kind:string;date:string;slot:string;selected:number;position:[number,number,number];scale:[number,number,number]
}) {
  const tex=useMemo(()=>panelTexture(kind,date,slot,selected),[kind,date,slot,selected])
  useEffect(()=>()=>tex.dispose(),[tex])
  return <mesh position={position} scale={scale}><planeGeometry /><meshBasicMaterial map={tex} toneMapped={false} /></mesh>
}


