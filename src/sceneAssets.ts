import {services} from './timeline.js'
import layouts from './layouts.json'
import {useEnvironment,useGLTF,useTexture} from '@react-three/drei'
import type {WebGLRenderer} from 'three'
import {basisExtension} from './Models'

const models=(...names:string[])=>names.map(name=>'/models/licensed/'+(name==='family-sedan'?'family-sedan-optimized':name)+'.glb')
const assets=(...names:string[])=>names.map(name=>'/assets/'+name)

export function sceneAssets(index:number,selected:number) {
  const name=index===0?'intro':index===7?'venues':index===8?'booking':index===9?'confirmation':
    index===10?({football:'stadium',fitness:'training',carwash:'wash-cafe'} as Record<string,string>)[services[selected].id]??services[selected].id:
    services[index-1].id
  const dark=['football','venues','stadium'].includes(name)
  const outdoor=dark||name==='cricket'||name==='wash-cafe'
  const environment=dark?'qwantani_dusk_1_puresky':outdoor?'evening_field':
    ['intro','booking','confirmation'].includes(name)?'studio_small_08':'stadium_exterior'
  const urls=assets(environment+'.hdr')
  if(['intro','booking','confirmation'].includes(name))return [...urls,...models('smartphone','wall-clock')]
  if(['stadium','training','wash-cafe'].includes(name))
    return [...urls,'/models/venues/'+name+'.glb',...models(...(name==='wash-cafe'?['family-sedan']:name==='stadium'?['match-ball']:[]))]
  if(name==='football')return [...urls,'/models/football-shell.glb',
    ...models('apartment-block','plane-tree','street-lamp','floodlight-mast','football-goal','match-ball'),
    ...assets('concrete_pavement_diff_1k.jpg','grass005-color.jpg','grass005-normal.jpg','grass005-rough.jpg','pitch-ao.png','fence007-opacity.jpg')]
  if(name==='cricket')return [...urls,'/models/cricket-shell.glb',
    ...models('apartment-block','plane-tree','cricket-stumps','cricket-bat','cricket-ball'),
    ...assets('grass005-color.jpg','grass005-normal.jpg','grass005-rough.jpg','fence007-opacity.jpg','concrete_floor_diff_1k.jpg','concrete_floor_nor_gl_1k.jpg','cricket-light.png')]
  if(name==='venues')return [...urls,...models('apartment-block','plane-tree','street-lamp','family-sedan'),...assets('concrete_pavement_diff_1k.jpg')]
  const room=name as keyof typeof layouts
  const props=layouts[room].map(item=>item.name)
  const floor=name==='fitness'?'rubber_tiles':name==='carwash'?'concrete_floor':'wood_floor'
  return [...urls,'/models/'+name+'-architecture.glb',...models(...new Set(props)),
    ...assets(name+'-light.png','wood_floor_diff.jpg','concrete_floor_nor_gl_1k.jpg',
      floor+(floor==='wood_floor'?'_diff.jpg':'_diff_1k.jpg'))]
}

const primed=new Set<string>()
export function primeSceneAssets(index:number,selected:number,gl:WebGLRenderer) {
  for(const url of sceneAssets(index,selected)){
    if(primed.has(url))continue
    primed.add(url)
    if(url.endsWith('.hdr')){
      // This primes the HDR fetch/decode through drei's loader cache. PMREM is
      // intentionally not claimed here: useEnvironment.preload does not have a
      // renderer and therefore cannot perform renderer-specific GPU work.
      useEnvironment.preload({files:url})
    }else if(url.endsWith('.glb')){
      if(url.startsWith('/models/licensed/'))useGLTF.preload(url,true,true,basisExtension(gl))
      else useGLTF.preload(url)
    }else useTexture.preload(url)
  }
}
