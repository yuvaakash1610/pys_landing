import { useGLTF } from '@react-three/drei'
import { useEffect, useMemo } from 'react'
import * as T from 'three'
import { Licensed } from './Models'
import { Contact, useMap } from './Pitch'

function CourtyardSign({side=false}:{side?:boolean}) {
  const label=useMemo(()=>{
    const c=document.createElement('canvas')
    c.width=2048
    c.height=144
    const ctx=c.getContext('2d')!
    ctx.fillStyle='#1c3032'
    ctx.fillRect(0,0,c.width,c.height)
    ctx.fillStyle='#ec985e'
    ctx.fillRect(53,32,10,80)
    ctx.fillStyle='#f2e9da'
    ctx.font='bold 85px Arial'
    ctx.fillText('CAR WASH',103,99)
    ctx.font='50px Arial'
    ctx.fillText('&  CAFÉ',640,95)
    ctx.textAlign='right'
    ctx.font='bold 37px Arial'
    ctx.fillText('DETAILING   /   COFFEE',1984,92)
    const t=new T.CanvasTexture(c)
    t.colorSpace=T.SRGBColorSpace
    t.anisotropy=8
    return t
  },[])
  useEffect(()=>()=>label.dispose(),[label])
  return <mesh position={side?[-12.86,5.35,1.45]:[.85,4.48,-6.78]} rotation={[0,side?Math.PI/2:0,0]}>
    <planeGeometry args={side?[20.76,1.33]:[21.7,1.26]}/>
    <meshStandardMaterial map={label} roughness={.54} metalness={.12}/>
  </mesh>
}

export function VenueVisit({name}:{name:string}) {
  const {scene}=useGLTF('/models/venues/'+name+'.glb')
  const grass=useMap('grass005-color.jpg',1,1,true)
  const {model,field}=useMemo(()=>{
    const model=scene.clone(true)
    const owned:T.MeshStandardMaterial[]=[]
    model.traverse(mesh=>{
      if (!(mesh instanceof T.Mesh)) return
      // Car Wash already has the authored wet-floor/contact treatment. Making
      // the entire venue GLB a shadow caster adds a full extra shadow pass for
      // a static set piece and was the largest cost in this scene.
      mesh.castShadow=false
      mesh.receiveShadow=true
      const m=mesh.material
      if (!(m instanceof T.MeshStandardMaterial)) return
      if(m.map){m.map.anisotropy=8;m.map.needsUpdate=true}
      if(name==='stadium'&&m.name==='Field_Entrance'){
        const pitch=m.clone()
        pitch.onBeforeCompile=shader=>{
          shader.uniforms.turf={value:grass}
          shader.vertexShader='varying vec2 fieldUV;\n'+shader.vertexShader.replace('#include <begin_vertex>',
            '#include <begin_vertex>\nfieldUV=(modelMatrix*vec4(position,1.)).xz;')
          shader.fragmentShader='varying vec2 fieldUV; uniform sampler2D turf;\n'+shader.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
            float lawn=smoothstep(.006,.06,diffuseColor.g-max(diffuseColor.r,diffuseColor.b));
            vec3 fiber=texture2D(turf,fieldUV*.52).rgb;
            float stripe=clamp(diffuseColor.g*1.5,.45,1.);
            diffuseColor.rgb=mix(diffuseColor.rgb,fiber*vec3(.78,1.05,.69)*(.68+.4*stripe),lawn);`)
        }
        mesh.material=pitch
        owned.push(pitch)
      }
    })
    return {model,field:owned}
  },[scene,name,grass])
  useEffect(()=>()=>field.forEach(m=>m.dispose()),[field])
  const yard=name==='wash-cafe'
  return <>
    <primitive object={model}/>
    <hemisphereLight intensity={yard?.43:name==='stadium'?1.1:.88} color="#e3ebff" groundColor="#807167"/>
    <directionalLight position={yard?[-18,22,-13]:[6,11,7]} intensity={yard?2.05:name==='training'?.8:1.28}
      castShadow={false} color={yard?'#ffe0b1':'#fff0db'} shadow-autoUpdate={false} shadow-needsUpdate shadow-mapSize={[512,512]} shadow-camera-left={-30}
      shadow-camera-right={30} shadow-camera-top={28} shadow-camera-bottom={-28} shadow-camera-far={90} shadow-normalBias={.018}/>
    {name==='training'&&[-4,3].flatMap(x=>[-4,3].map(z=><pointLight key={x+'/'+z} position={[x,5.48,z]} intensity={114} distance={17} color="#ffe6c6"/>))}
    {yard&&<>
      <CourtyardSign/><CourtyardSign side/>
      <Contact at={[1.7,.025,-2.5]} size={[4.65,6.8]}/>
      <Licensed name="family-sedan" position={[1.7,.012,-2.5]} rotation={.71} castShadow={false} receiveShadow={false}/>
    </>}
    {name==='stadium'&&<>
      {[-32,32].flatMap(x=>[-38,38].map(z=><pointLight key={x+'/'+z} position={[x,22,z]} color="#d8e8ff" intensity={1350} distance={98}/>))}
      <Contact at={[34.5,.089,12.2]} size={[.43,.36]}/>
      <Licensed name="match-ball" height={.225} position={[34.5,.091,12.2]}/>
    </>}
  </>
}
