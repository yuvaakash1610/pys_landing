import {useMemo,useEffect,useRef,useCallback} from 'react'
import {useFrame,useThree} from '@react-three/fiber'
import {RoundedBox} from '@react-three/drei'
import * as T from 'three'
import {Reflector} from 'three/examples/jsm/objects/Reflector.js'
import {Contact,Glow,Surroundings,useMap,type XYZ} from './Pitch'
import {Licensed,FloorProp} from './Models'
import {ExplodedModel} from './components/three/ExplodedModel'
import {explodedConfigs} from './components/immersive/sectionConfig'
import layouts from './layouts.json'

type Room=keyof typeof layouts
const dims:Record<Room|'cricket',XYZ>={badminton:[15,23,7],fitness:[13,17,4.45],salon:[10,16,3.92],carwash:[10,14,4.2],cricket:[13,25,5]}
function clamp01(n:number){return n<0?0:n>1?1:n}
function easeOut(t:number){return 1-Math.pow(1-t,3)}

function Finish({room}:{room:Room|'cricket'}){
  const [w,d]=dims[room]
  const wood=room==='salon'||room==='badminton',grass=room==='cricket'
  const mapfile=wood?'wood_floor':grass?'grass005':room==='fitness'?'rubber_tiles':'concrete_floor'
  const path=(type:string)=>grass?mapfile+'-'+type+'.jpg':mapfile+'_'+(type==='color'?'diff':type==='normal'?'nor_gl':'rough')+(wood?'':'_1k')+'.jpg'
  const diffuse=useMap(path('color'),w/3,d/3,true),normal=useMap(path('normal'),w/3,d/3)
  const rough=useMap(path('rough'),w/3,d/3),light=useMap(room+'-light.png',1,1,true)
  const tint={salon:'#c7a47d',fitness:'#5c6265',badminton:'#a98b68',cricket:'#819776',carwash:'#353e44'}[room]
  const meshRef=useRef<T.Mesh>(null)
  const scene=useThree(s=>s.scene)
  useFrame(()=>{
    if(!meshRef.current)return
    const p=(scene.userData.sectionProgress as Record<string,number>|undefined)?.[room]??1
    // Subtle bounded floor settle (0% → 30%); completely static at p === 1
    const t=easeOut(clamp01(p/0.30))
    meshRef.current.position.y=p>=1?0:-0.28*(1-t)
  })
  return <mesh ref={meshRef} rotation={[-Math.PI/2,0,0]} receiveShadow>
    <planeGeometry args={[w,d]}/>
    <meshStandardMaterial map={diffuse} normalMap={normal} normalScale={[.42,.42]} roughnessMap={rough}
      color={tint} roughness={wood?.54:grass?.94:room==='carwash'?.4:.88} lightMap={light} lightMapIntensity={room==='cricket'?.3:1.72}
      aoMap={light} aoMapIntensity={.7}/>
  </mesh>
}

function Structure({room}:{room:Room}){
  const wood=useMap('wood_floor_diff.jpg',1.2,1.2,true),normal=useMap('concrete_floor_nor_gl_1k.jpg',1,1)
  const customize=useCallback((o:T.Mesh,m:T.MeshStandardMaterial)=>{
    if(m.name.includes('Walnut')){m.map=wood;m.color.set('#cfa477');m.roughness=.46}
    if(m.name.includes('Limewash')||m.name.includes('Acoustic')){m.normalMap=normal;m.normalScale.set(.14,.14)}
    if(m.name.includes('luminaire'))m.emissiveIntensity=room==='salon'?3.5:4.7
    o.castShadow=false;o.receiveShadow=true
  },[wood,normal,room])
  return <ExplodedModel url={'/models/'+room+'-architecture.glb'} config={explodedConfigs[room]} customizeMaterial={customize}/>
}
// A single oblique, reflected camera renders all coplanar mirrors, or the wet floor.
function Reflection({room}:{room:Room}){
  const water=room==='carwash',salon=room==='salon'
  const [w,d]=dims[room]
  const small=useThree(s=>s.size.width<760)
  const normal=useMap('concrete_floor_nor_gl_1k.jpg'),rough=useMap('concrete_floor_rough_1k.jpg')
  const ref=useMemo(()=>{
    const plane=new T.PlaneGeometry(water?w:salon?16:9.36,water?d:salon?2.05:2.94)
    const mir=new Reflector(plane,{textureWidth:small?256:512,textureHeight:small?192:384,clipBias:.001,multisample:0})
    const mat=mir.material as T.ShaderMaterial
    mat.uniforms.distortion={value:normal};mat.uniforms.roughMap={value:rough}
    mat.vertexShader='varying vec2 coord;\n'+mat.vertexShader.replace('void main() {','void main() {coord=uv;')
    mat.fragmentShader='varying vec2 coord;uniform sampler2D distortion,roughMap;\n'+mat.fragmentShader.replace('vec4 base = texture2DProj( tDiffuse, vUv );',water?`
      vec2 uv=coord*vec2(3.,4.5);
      vec2 warp=texture2D(distortion,uv).xy-.5;
      float film=smoothstep(.16,.76,texture2D(roughMap,uv*.66).r);
      vec2 p=vUv.xy/vUv.w+warp*.029;
      vec4 base=texture2D(tDiffuse,p)*.65+texture2D(tDiffuse,p+vec2(.002,.005))*.2+texture2D(tDiffuse,p-vec2(.001,.003))*.15;`:
      (salon?`vec2 pt=abs(vec2(fract(coord.x*4.)-.5,coord.y-.5)*vec2(4.,2.05));
       vec2 q=pt-vec2(.64,.91);if(length(max(q,0.))>.115)discard;`:'')+'vec4 base=texture2DProj(tDiffuse,vUv);')
      .replace('vec4( blendOverlay( base.rgb, color ), 1.0 )',water?'vec4(base.rgb*.62,.28+.42*film)':'vec4(base.rgb*.76+vec3(.027,.025,.021),1.)')
    if(water){mat.transparent=true;mat.depthWrite=false;mir.renderOrder=2;mir.rotation.x=-Math.PI/2;mir.position.y=.003}
    else if(salon){mir.position.set(-4.67,2.03,0);mir.rotation.y=Math.PI/2}
    else mir.position.set(0,1.78,-8.23)
    return mir
  },[room,small,normal,rough])
  useEffect(()=>()=>{ref.geometry.dispose();ref.dispose()},[ref])
  return <primitive object={ref}/>
}
function InteriorLights({room}:{room:Room}){
  const warm=room==='salon'||room==='fitness',wash=room==='carwash'
  const [w,d,h]=dims[room]
  const y=h-.79
  const scene=useThree(s=>s.scene)
  const key=useRef<T.DirectionalLight>(null)
  useFrame(()=>{if(key.current)key.current.intensity=(warm?1.33:1.06)+.24*Math.sin((scene.userData.progress||0)*3.1)})
  return <>
    <hemisphereLight args={[warm?'#fff0d8':'#dbeaff',warm?'#806147':'#425661',.48]}/>
    <directionalLight ref={key} position={[-6,7,wash?6:2]} color={warm?'#ffe1be':'#d0e5ff'} castShadow
      shadow-camera-left={-10} shadow-camera-right={10} shadow-camera-top={10} shadow-camera-bottom={-10} shadow-autoUpdate={false} shadow-needsUpdate shadow-mapSize={[1024,1024]} shadow-bias={-.00042} shadow-normalBias={.015}/>
    {[-1,1].flatMap(x=>[-1,1].map(z=><pointLight key={x+'/'+z} position={[x*w*.26,y,z*d*.205]}
      distance={w*.97} intensity={room==='badminton'?190:room==='carwash'?54:room==='salon'?47:65}
      color={warm?x<0?'#ffcca0':'#fff0da':wash?x<0?'#82cfff':'#e7f6ff':'#dbffef'}/>))}
  </>
}
function Court(){
  const n=useMap('rubber_tiles_nor_gl_1k.jpg',2,4),r=useMap('rubber_tiles_rough_1k.jpg',2,4)
  const matRef=useRef<T.Mesh>(null)
  const scene=useThree(s=>s.scene)
  useFrame(()=>{
    if(!matRef.current)return
    const p=(scene.userData.sectionProgress as Record<string,number>|undefined)?.badminton??1
    // Court surface rises strictly within the court floor envelope (0.05 → 0.35); static at p === 1
    const t=easeOut(clamp01((p-0.05)/0.30))
    matRef.current.position.y=p>=1?0.034:0.034+0.32*(1-t)
  })
  return <>
    <mesh ref={matRef} rotation={[-Math.PI/2,0,0]} position={[0,.034,0]} receiveShadow>
      <planeGeometry args={[6.1,13.4]}/><meshStandardMaterial color="#087363" roughness={.49} normalMap={n} normalScale={[.3,.3]} roughnessMap={r}/>
    </mesh>
    {[-4,0,4].flatMap(x=>[-6,-2,2,6].map(z=><Glow key={x+'/'+z} at={[x,5.62,z]} size={3.2} strength={.36} color="#f8ffed"/>))}
    {[-1,1].flatMap(x=>[-8,-4,0,4,8].map(z=><Glow key={x+'/'+z} at={[x*7.14,3.4,z]} size={1.7} strength={.39} color="#ffdb93"/>))}
    <pointLight position={[0,4,-9]} intensity={88} color="#ffdfad"/>
  </>
}
function Salon(){
  return <>{[-6,-2,2,6].map(z=><group key={z} position={[-4.735,2.03,z]} rotation={[0,Math.PI/2,0]}>
    <RoundedBox args={[1.59,2.13,.105]} radius={.145} smoothness={4}>
      <meshStandardMaterial metalness={.88} roughness={.27} color="#bd925e"/>
    </RoundedBox>
    <pointLight position={[0,.55,.8]} intensity={7.4} distance={3.65} color="#ffbf7e"/>
    {[-.98,.98].map(x=><Glow key={x} at={[x,0,.22]} size={1.64} color="#ffb363" strength={.32}/>)}
  </group>)}<pointLight position={[-1,2,-6.72]} intensity={11} distance={3} color="#ffb874"/></>
}
function Wash(){
  const world=useThree(s=>s.scene),drops=useRef<T.Points>(null)
  const lines=useMemo(()=>[
    new T.CatmullRomCurve3([[-3.48,.34,1.84],[-3.11,.038,2.32],[-2.21,.038,2.28],[-1.85,.038,3.74],[-3.04,.038,4.37],[-3.9,.038,3.67],[-3.29,.038,3.04],[-2.52,.038,3.5],[-1.81,.038,5.24]].map(p=>new T.Vector3(...p))),
    new T.CatmullRomCurve3([[-4.7,3.3,-2],[-4.4,2.5,-1],[-4.4,1.17,0],[-4.5,.75,-.51],[-4.5,2.1,-1.33],[-4.7,2.33,-2.13]].map(p=>new T.Vector3(...p)))],[])
  const spray=useMemo(()=>{
    const b=new T.BufferGeometry(),v=[]
    for(let i=1;i<=700;i++){
      const t=(i*.618034)%1,a=(i*7.31),r=.06+.43*t
      v.push((i%2?1:-1)*(1.85-t*.99)+Math.cos(a)*r,2.52-t*2.43,Math.sin(a)*r+(i%3===0?1.21:-.93))
    }
    b.setAttribute('position',new T.Float32BufferAttribute(v,3));return b
  },[])
  useEffect(()=>()=>spray.dispose(),[spray])
  useFrame(()=>{if(drops.current)drops.current.position.y=-.16*Math.sin((world.userData.progress||0)*19)})
  return <>
    {lines.map((curve,i)=><mesh key={i} castShadow><tubeGeometry args={[curve,80,.027,9,false]}/><meshStandardMaterial color="#161b1d" roughness={.36}/></mesh>)}
    <points geometry={spray} ref={drops}><pointsMaterial size={.009} color="#b1e9ff" transparent opacity={.54} depthWrite={false}/></points>
    {[-1,1].map(x=><group key={x}>
      <Glow at={[x*.71,.71,2.26]} size={.78} strength={.27}/>
      <pointLight position={[x*2.85,2.15,-2.75]} color="#57cbff" intensity={44} distance={7}/>
    </group>)}
  </>
}
function Cricket(){
  const customize=useCallback((o:T.Mesh)=>{
    o.visible=/Practice.nets|Net.supports/.test(o.name)
    o.castShadow=true;o.receiveShadow=true
  },[])
  const clay=useMap('concrete_floor_diff_1k.jpg',1,7,true),normal=useMap('concrete_floor_nor_gl_1k.jpg',1,7)
  const opacity=useMap('fence007-opacity.jpg',15,2.4)
  const netsRef=useRef<T.Group>(null)
  const scene=useThree(s=>s.scene)
  useFrame(()=>{
    if(!netsRef.current)return
    const p=(scene.userData.sectionProgress as Record<string,number>|undefined)?.cricket??1
    // Keep side nets strictly inside the net enclosure height; static at p === 1
    const t=easeOut(clamp01((p-0.35)/0.65))
    netsRef.current.position.y=p>=1?0:0.45*(1-t)
  })
  return <>
    <Surroundings day/>
    <Finish room="cricket"/>
    <ExplodedModel url="/models/cricket-shell.glb" config={explodedConfigs.cricket} customizeMaterial={customize} castShadow/>
    <mesh position={[0,.044,0]} rotation={[-Math.PI/2,0,0]} receiveShadow><planeGeometry args={[3.1,21]}/><meshStandardMaterial color="#dcb688" normalMap={normal} normalScale={[.44,.44]} map={clay} roughness={.84}/></mesh>
    <group ref={netsRef}>
      {[-3,3].map(x=><mesh key={x} rotation={[0,Math.PI/2,0]} position={[x,1.83,0]}>
        <planeGeometry args={[22,3.55]}/><meshStandardMaterial alphaMap={opacity} color="#252f26" side={T.DoubleSide} transparent opacity={.46} depthWrite={false}/>
      </mesh>)}
    </group>
    {[-1,1].map(sign=><mesh key={sign} position={[0,.046,7.8*sign]} rotation={[-Math.PI/2,0,0]}><planeGeometry args={[3,.046]}/><meshStandardMaterial color="#fdf9e3"/></mesh>)}
    <Licensed name="cricket-stumps" position={[0,.02,-9]} height={.77}/>
    <FloorProp name="cricket-bat" position={[.84,.045,6.8]} length={.86} angle={.5}/>
    <Licensed name="cricket-ball" position={[.45,.046,6.63]} height={.073}/>
    <hemisphereLight args={['#d7e2ff','#8e754d',.57]}/>
    <directionalLight position={[-10,6,-7]} color="#ffcc87" intensity={3.2} castShadow shadow-autoUpdate={false} shadow-needsUpdate shadow-mapSize={[2048,2048]} shadow-camera-left={-13} shadow-camera-right={13} shadow-camera-top={10} shadow-camera-bottom={-10} shadow-bias={-.00022}/>
    <Glow at={[-25,7,-34]} color="#ffaa5d" size={35} strength={.69}/>
  </>
}
function District(){
  const ground=useMap('concrete_pavement_diff_1k.jpg',14,14,true)
  return <>
    <mesh rotation={[-Math.PI/2,0,0]} receiveShadow><planeGeometry args={[60,60]}/><meshStandardMaterial map={ground} roughness={.54} color="#737980"/></mesh>
    {[-15.1,15.1].map((x,i)=><Licensed key={x} name="apartment-block" position={[x,0,-10]} height={21} rotation={i?.04:-.04}/>)}
    {[-9,5].map(x=><Licensed key={x} name="plane-tree" position={[x,0,3.7]} height={6.9} rotation={.77*x}/>)}
    {[-5,8].map(x=><group key={x}>
      <Licensed name="street-lamp" position={[x,0,3.8]} height={5}/>
      <Glow at={[x,4.82,4.5]} size={2.6} color="#ffcf83"/>
      <pointLight position={[x,4.6,4.35]} intensity={66} distance={10} color="#ffd49b"/>
    </group>)}
    <Licensed name="family-sedan" position={[1,.016,5.3]} rotation={-Math.PI/2}/>
    <Contact at={[1,.025,5.3]} size={[6.2,3]}/>
    <hemisphereLight args={['#aacdff','#646264',.94]}/>
    <directionalLight position={[3,7,6]} color="#c0daff" intensity={1.44}/>
  </>
}
function PropSlot({room,index,name,position,height,rotation}:{room:Room;index:number;name:string;position:XYZ;height?:number|null;rotation:number}){
  const groupRef=useRef<T.Group>(null)
  const scene=useThree(s=>s.scene)
  useFrame(()=>{
    if(!groupRef.current)return
    const p=(scene.userData.sectionProgress as Record<string,number>|undefined)?.[room]??1
    // Subtle bounded vertical settle inside the room (0.40 → 0.98); exact 0 offset at p === 1
    const start=Math.min(0.68,0.40+(index%5)*0.05)
    const t=easeOut(clamp01((p-start)/(1-start)))
    groupRef.current.position.y=p>=1?0:0.35*(1-t)
  })
  return <group ref={groupRef}>
    <Licensed name={name} position={position} height={height??undefined} rotation={rotation}/>
    {position[1]<.03&&<Contact at={[position[0],.008,position[2]]} size={name==='family-sedan'?[3.43,6.5]:name==='treadmill'?[2.9,1.51]:[1.95,1.82]} opacity={.63}/>}
  </group>
}
export function Venue({name}:{name:string}){
  if(name==='cricket')return <Cricket/>
  if(name==='venues')return <District/>
  const room=name as Room
  return <>
    <Structure room={room}/>
    <InteriorLights room={room}/>
    <Finish room={room}/>
    {layouts[room].map(({name,position,height,rotation},i)=><PropSlot key={i} room={room} index={i} name={name} position={position as XYZ} height={height} rotation={rotation}/>)}
    {room!=='badminton'&&<Reflection room={room}/>}
    {room==='badminton'&&<Court/>}
    {room==='salon'&&<Salon/>}
    {room==='carwash'&&<Wash/>}
  </>
}
