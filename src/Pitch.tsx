import {useFrame, useThree} from '@react-three/fiber'
import {useGLTF, useTexture} from '@react-three/drei'
import {useEffect, useMemo, useRef} from 'react'
import * as T from 'three'
import {Licensed} from './Models'
import {smooth} from './timeline.js'

export type XYZ=[number,number,number]
export function useMap(path:string,x=1,y=1,srgb=false){
  const raw=useTexture('/assets/'+path)
  const gl=useThree(s=>s.gl)
  const map=useMemo(()=>{
    const t=raw.clone(); t.wrapS=t.wrapT=T.RepeatWrapping
    t.colorSpace=srgb?T.SRGBColorSpace:T.NoColorSpace;t.repeat.set(x,y)
    // Anisotropy 8 is disproportionately expensive on integrated/mobile GPUs
    // for these mostly floor-scale maps. Keep the same filtering quality while
    // capping the sampler cost to a renderer-supported level.
    t.anisotropy=Math.min(4,gl.capabilities.getMaxAnisotropy());t.needsUpdate=true
    return t
  },[raw,x,y,srgb,gl])
  useEffect(()=>()=>map.dispose(),[map])
  return map
}
export function Sky({map,evening=true}:{map:T.Texture,evening?:boolean}){
  const mat=useMemo(()=>new T.ShaderMaterial({
    uniforms:{sky:{value:map},blue:{value:evening?1:0}},
    side:T.BackSide,depthWrite:false,
    vertexShader:`varying vec3 dir;
    void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`uniform sampler2D sky;uniform float blue;varying vec3 dir;
    void main(){
      vec3 d=normalize(dir);
      vec2 uv=vec2(fract(atan(d.z,d.x)*.15915494+.69),.5+asin(max(d.y,0.))*.31831);
      vec3 c=texture2D(sky,uv).rgb;
      float haze=exp(-max(0.,d.y)*7.);
      vec3 dusk=pow(max(c,vec3(.001)),vec3(1.45))*vec3(.018,.054,.117)+vec3(.096,.038,.036)*haze;
      c=mix(c*.44,dusk,blue);
      gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`
  }),[map,evening])
  useEffect(()=>()=>mat.dispose(),[mat])
  return <mesh material={mat} renderOrder={-10}><sphereGeometry args={[120,56,32]}/></mesh>
}
export function Glow({at,size,color='#d9edff',strength=.45}:{at:XYZ;size:number;color?:string;strength?:number}){
  const tex=useMemo(()=>{
    const c=document.createElement('canvas'); c.width=c.height=128
    const ctx=c.getContext('2d')!,g=ctx.createRadialGradient(64,64,0,64,64,64)
    for(const [v,a] of [[0,1],[.08,.72],[.2,.23],[.44,.075],[1,0]])g.addColorStop(v,'rgba(255,255,255,'+a+')')
    ctx.fillStyle=g;ctx.fillRect(0,0,128,128)
    return new T.CanvasTexture(c)
  },[])
  useEffect(()=>()=>tex.dispose(),[tex])
  return <sprite position={at} scale={[size,size,1]}><spriteMaterial map={tex} transparent blending={T.AdditiveBlending} opacity={strength} color={color} depthWrite={false} toneMapped={false}/></sprite>
}
export function Contact({at,size,opacity=.68}:{at:XYZ;size:[number,number];opacity?:number}){
  return <mesh position={at} rotation={[-Math.PI/2,0,0]} renderOrder={1}>
    <planeGeometry args={size}/><shaderMaterial transparent depthWrite={false} uniforms={{amt:{value:opacity}}}
      vertexShader="varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}"
      fragmentShader="varying vec2 v;uniform float amt;void main(){gl_FragColor=vec4(.002,.003,.004,amt*pow(1.-smoothstep(.0,.5,length(v-.5)),1.4));}"/>
  </mesh>
}
export function Surroundings({day=false}:{day?:boolean}){
  const pave=useMap('concrete_pavement_diff_1k.jpg',48,48,true)
  return <>
    <mesh position={[0,-.055,0]} rotation={[-Math.PI/2,0,0]} receiveShadow><planeGeometry args={[185,185]}/><meshStandardMaterial map={pave} color={day?'#aca898':'#474b53'} roughness={.92}/></mesh>
    {[[-27,-58,8,.34],[19,-63,12,-.25],[-49,-9,13,1.55],[44,-18,11,-1.4]].map(([x,z,h,r])=><Licensed key={x} name="apartment-block" position={[x,-.12,z]} height={h} rotation={r}/>)}
    {Array.from({length:10},(_,i)=><Licensed key={i} name="plane-tree" position={i<7?[-30+i*10,-.12,-22-(i%2)*4]:[-16-i%2*2,-.12,12-(i-7)*9]} height={4.8+(i%3)*.8} rotation={i*1.17}/>)}
    {!day&&[-14,-7,5,19].map((x,i)=><group key={i}>
      <Licensed name="street-lamp" height={4.1} position={[x,0,-20]}/>
      <Glow at={[x,3.97,-19.42]} color="#ffb46b" size={2.2} strength={.8}/>
    </group>)}
  </>
}
function Turf(){
  const color=useMap('grass005-color.jpg',8,13,true),normal=useMap('grass005-normal.jpg',8,13)
  const rough=useMap('grass005-rough.jpg',8,13),ao=useMap('pitch-ao.png')
  const material=useMemo(()=>{
    const m=new T.MeshStandardMaterial({map:color,normalMap:normal,roughnessMap:rough,normalScale:new T.Vector2(.48,.48),
      roughness:1,aoMap:ao,aoMapIntensity:.8,color:'#89ae79'})
    m.onBeforeCompile=s=>{
      s.vertexShader='varying vec2 yard;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nyard=position.xy;')
      s.fragmentShader='varying vec2 yard;\n'+s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
        vec3 grain=texture2D(map,vMapUv*2.83+vec2(.6,.2)).rgb;
        float stripe=mod(floor((yard.y+15.)/3.),2.);
        float pool=texture2D(aoMap,vAoMapUv).r;
        diffuseColor.rgb*=mix(.83,1.02,stripe)*(.36+.78*pool)*(.4+grain.g*2.7);
        float grain2=texture2D(map,vMapUv*.283).g;
        diffuseColor.rgb*=.6+grain2*1.42;`)
      s.fragmentShader=s.fragmentShader.replace('#include <lights_physical_fragment>','#include <lights_physical_fragment>\nmaterial.specularColor=vec3(.003);material.specularF90=.06;')
    };return m
  },[color,normal,rough,ao])
  useEffect(()=>()=>material.dispose(),[material])
  const blades=useMemo(()=>{
    let seed=357
    const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
    const pos=[],rgb=[]
    // Optimized density: 10,000 slightly wider blades match near-camera look with 3.6× fewer vertices
    for(let i=0;i<10000;i++){
      const x=rand()*12-3,z=rand()*9+5,h=(.005+rand()*.012)*smooth((z-5)/2.6),w=.0018+rand()*.0022,g=.065+rand()*.21
      pos.push(x-w,0,z,x+w,0,z,x+(rand()-.5)*.025,h,z+.003)
      rgb.push(g*.26,g*.49,g*.07,g*.3,g*.45,g*.075,g*.6,g*1.18,g*.22)
    }
    const b=new T.BufferGeometry();b.setAttribute('position',new T.Float32BufferAttribute(pos,3));b.setAttribute('color',new T.Float32BufferAttribute(rgb,3));return b
  },[])
  useEffect(()=>()=>blades.dispose(),[blades])
  return <>
    <mesh position={[0,.061,0]} rotation={[-Math.PI/2,0,0]} receiveShadow material={material}><planeGeometry args={[18,30]}/></mesh>
    <mesh geometry={blades} position={[0,.061,0]}><meshBasicMaterial vertexColors side={T.DoubleSide} transparent opacity={.28} depthWrite={false}/></mesh>
  </>
}
function Mast({x,z}:{x:number;z:number}){
  const spot=useRef<T.SpotLight>(null),target=useRef<T.Object3D>(null),glow=useRef<T.Group>(null),root=useRef<T.Group>(null)
  const {scene}=useThree()
  useFrame(()=>{
    const stage=root.current?.parent?.name?.startsWith('stage-')?root.current.parent:root.current?.parent?.parent
    const stageIndex=stage?.userData?.index as number|undefined
    const activeA=scene.userData.activeStageA as number|undefined
    const activeB=scene.userData.activeStageB as number|undefined
    if(stageIndex!==undefined&&activeA!==undefined&&stageIndex!==activeA&&stageIndex!==activeB)return
    const p=scene.userData.progress||0,k=p>8?1:smooth((p-.58)/.49)
    if(spot.current&&target.current){spot.current.target=target.current;spot.current.intensity=85+550*k}
    glow.current?.scale.setScalar(.1+.9*k)
  })
  return <group ref={root}>
    <Licensed name="floodlight-mast" position={[x,0,z]} height={7.45} rotation={Math.atan2(-x,-z)}/>
    <object3D ref={target} position={[x*.13,0,z*.56]}/>
    <spotLight ref={spot} position={[x*.95,6.95,z*.96]} angle={.94} distance={36} penumbra={.82} color="#e1efff" />
    <group ref={glow} position={[x*.965,6.89,z*.966]}><Glow at={[0,0,0]} size={6.9} strength={.71}/><Glow at={[0,0,0]} size={2.2} strength={.84}/></group>
  </group>
}
export function Pitch(){
  const {scene}=useGLTF('/models/football-shell.glb')
  const net=useMap('fence007-opacity.jpg',4,2.5)
  const court=useMemo(()=>{
    const c=scene.clone(true)
    c.traverse(o=>{
      if(!(o instanceof T.Mesh)) return
      o.visible=/Pitch.markings|Galvanized.posts|Tension.mesh|Site.foundation/i.test(o.name)
      if(!o.visible)return
      o.castShadow=!/markings|Tension/i.test(o.name);o.receiveShadow=true
      const m=(o.material as T.MeshStandardMaterial).clone();o.material=m
      if(/markings/i.test(o.name)){m.color.set('#e7ebd7');m.roughness=.94;m.metalness=0}
      else if(/Tension/i.test(o.name)){m.color.set('#25313a');m.metalness=.3;m.transparent=true;m.opacity=.58}
      else {m.color.set('#303740');m.roughness=.71}
    })
    return c
  },[scene])
  useEffect(()=>()=>{court.traverse(o=>{if(o instanceof T.Mesh)(o.material as T.Material).dispose()})},[court])
  return <>
    <Surroundings/>
    <primitive object={court}/>
    <Turf/>
    {[-1,1].map(s=><mesh key={s} position={[0,1,s*15.76]}><planeGeometry args={[2.94,1.85]}/><meshBasicMaterial color="#d6e3e1" side={T.DoubleSide} alphaMap={net} transparent opacity={.45} depthWrite={false}/></mesh>)}
    {[-1,1].map(s=><Licensed key={s} name="football-goal" position={[0,.061,s*15.2]} scale={[.41,.79,.64]} rotation={s===1?Math.PI:0}/>)}
    {[-10.6,10.6].flatMap(x=>[-11.7,8.8].map(z=><Mast key={x+'/'+z} x={x} z={z}/>))}
    <Licensed name="match-ball" height={.225} position={[5.09,.062,9.56]} rotation={.8}/>
    <Contact at={[5.09,.064,9.56]} size={[.52,.38]}/>
    <hemisphereLight args={['#96b8eb','#404b2f',.4]}/>
    <directionalLight position={[-8,9,-9]} color="#dceaff" intensity={.78} castShadow shadow-autoUpdate={false} shadow-needsUpdate shadow-mapSize={[1536,1536]} shadow-camera-left={-16} shadow-camera-right={16} shadow-camera-top={16} shadow-camera-bottom={-16} shadow-bias={-.00025} shadow-normalBias={.015}/>
  </>
}
