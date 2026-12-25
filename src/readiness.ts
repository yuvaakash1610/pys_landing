export type Readiness='NOT_REQUESTED'|'ASSET_FETCHING'|'ASSET_DECODING'|'CPU_READY'|'GPU_PREPARING'|'READY'|'ERROR'
export type SceneRecord={state:Readiness;since:number;history:{state:Readiness;at:number}[]}
const records=new Map<string,SceneRecord>()
const order:Readiness[]=['NOT_REQUESTED','ASSET_FETCHING','ASSET_DECODING','CPU_READY','GPU_PREPARING','READY','ERROR']
export function sceneKey(index:number,name:string){return index+':'+name}
export function markScene(key:string,state:Readiness){
  const at=performance.now(),record=records.get(key)??{state:'NOT_REQUESTED' as Readiness,since:at,history:[]}
  if(order.indexOf(record.state)>=order.indexOf(state))return
  record.state=state
  record.history.push({state,at})
  records.set(key,record)
  if((location.hostname==='127.0.0.1'||location.hostname==='localhost')&&Boolean((window as Window&{__PYS_ENABLE_DIAGNOSTICS__?:boolean}).__PYS_ENABLE_DIAGNOSTICS__)){
    performance.mark('pys:'+key+':'+state)
    Object.assign(window,{__PYS_READINESS__:Object.fromEntries(records)})
  }
}
export function sceneStatus(key:string){return records.get(key)?.state??'NOT_REQUESTED'}
