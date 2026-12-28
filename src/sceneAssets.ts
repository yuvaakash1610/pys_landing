import {useEnvironment,useGLTF} from '@react-three/drei'
import type {WebGLRenderer} from 'three'
import {basisExtension} from './Models'

// The landing hero now uses one composited phone-stack artwork. Keep the GLBs
// only for the interactive booking and confirmation scenes where they are used.
const ACTIVE_PRODUCT_STAGES = new Set([8, 9])
const PRODUCT_ASSETS = [
  '/assets/studio_small_08.hdr',
  '/models/licensed/smartphone.glb',
  '/models/licensed/wall-clock.glb'
]

export function sceneAssets(index:number,_selected:number) {
  return ACTIVE_PRODUCT_STAGES.has(index) ? PRODUCT_ASSETS : []
}

const primed=new Set<string>()
export function primeSceneAssets(index:number,selected:number,gl:WebGLRenderer) {
  for(const url of sceneAssets(index,selected)){
    if(primed.has(url))continue
    primed.add(url)
    if(url.endsWith('.hdr')){
      useEnvironment.preload({files:url})
    }else if(url.endsWith('.glb')){
      useGLTF.preload(url,true,true,basisExtension(gl))
    }
  }
}
