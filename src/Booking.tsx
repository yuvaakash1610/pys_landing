import {useRef} from 'react'
import {useFrame,useThree} from '@react-three/fiber'
import {RoundedBox} from '@react-three/drei'
import * as THREE from 'three'
import {Product,TextPanel} from './Models'
const checkShape=new THREE.Shape()
checkShape.moveTo(-.29,-.02)
checkShape.lineTo(-.12,-.20)
checkShape.lineTo(.34,.26)
checkShape.lineTo(.25,.35)
checkShape.lineTo(-.12,-.03)
checkShape.lineTo(-.20,.06)
checkShape.closePath()
export function BookingScene({confirm,date,slot,selected}:{confirm:boolean;date:string;slot:string;selected:number}) {
  const g=useRef<THREE.Group>(null)
  const world=useThree(s=>s.scene)
  useFrame(()=>{
    const stage=g.current?.parent?.parent
    if(g.current&&stage?.visible!==false) {
      const p=world.userData.progress as number || 0
      g.current.rotation.y=-.15+Math.sin(p*2)*.12
      g.current.position.y=-.05+Math.sin(p*Math.PI)*.12
    }
  })
  return <group position={[2.5,0,0]}>
    <group ref={g}><Product booking date={date} slot={slot} selected={selected} /></group>
    <group position={[-2.15,.55,-.25]} rotation={[-.08,.22,-.08]}>
      <RoundedBox args={[2.7,2.15,.17]} radius={.13} smoothness={4}><meshStandardMaterial color="#b58a57" metalness={.55} roughness={.3}/></RoundedBox>
      <TextPanel kind={confirm?'ticket':'calendar'} date={date} slot={slot} selected={selected} position={[0,0,.091]} scale={[2.53,2,1]} />
    </group>
    {confirm && <group position={[-1.5,-1.25,.15]} rotation={[0,.2,-.1]}>
      <mesh><torusGeometry args={[.46,.095,12,48]}/><meshStandardMaterial color="#e89249" metalness={.8} roughness={.23}/></mesh>
      <mesh position={[0,0,.1]}><shapeGeometry args={[checkShape]}/><meshStandardMaterial color="#e89249" metalness={.55} roughness={.28} side={THREE.DoubleSide}/></mesh>
    </group>}
  </group>
}

