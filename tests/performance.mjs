import {chromium} from 'playwright'
import {writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',
  headless:true,args:['--enable-webgl','--enable-unsafe-swiftshader']})
const page=await browser.newPage({viewport:{width:1440,height:900}})
const errors=[]
page.on('pageerror',e=>errors.push(e.message))
page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
await page.goto(process.env.PYS_URL||'http://127.0.0.1:5173/',{waitUntil:'networkidle'})
const route=['intro','football','badminton','cricket','fitness','salon','carwash','venues','booking','confirmation','experience']
const samples=[]
async function waitForSettledChapter(index){
  await page.waitForFunction(index=>{
    const s=window.__PYS_STATE__
    if(s?.stage!==index||!s?.webgl||s.triangles<=0||Math.abs(s.current-index)>=.002)return false
    const w=window
    const c=s.camera||[]
    const stable=!w.__pysLastCamera||c.every((n,i)=>Math.abs(n-(w.__pysLastCamera[i]??n))<.0005)
    w.__pysLastCamera=c
    w.__pysStableFrames=stable?(w.__pysStableFrames||0)+1:0
    return w.__pysStableFrames>=3
  },index,{timeout:120000})
}
for(const id of [...route,...route.slice().reverse()]){
  await page.evaluate(id=>document.getElementById(id).scrollIntoView({behavior:'instant'}),id)
  await page.evaluate(()=>{window.__pysLastCamera=null;window.__pysStableFrames=0})
  await waitForSettledChapter(route.indexOf(id))
  samples.push({id,at:Date.now(),state:await page.evaluate(()=>window.__PYS_STATE__)})
  if(samples.length<=route.length)await page.screenshot({path:'test-evidence/'+id+'.png',timeout:90000})
}
for(const id of route){
  const visits=samples.filter(s=>s.id===id)
  const same=visits[0].state.camera.every((n,i)=>Math.abs(n-visits[1].state.camera[i])<.02)
  if(!same)console.error(JSON.stringify({id,forward:visits[0],reverse:visits[1],scrollY:await page.evaluate(()=>scrollY),progress:await page.evaluate(()=>window.__PYS_STATE__?.current),scene:await page.evaluate(()=>window.__PYS_STATE__?.view)},null,2))
  assert.ok(same,id)
}
const renderer=await page.evaluate(()=>{
  const gl=document.querySelector('.canvas-layer canvas').getContext('webgl2')
  const debug=gl.getExtension('WEBGL_debug_renderer_info')
  return debug?gl.getParameter(debug.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER)
})
await page.evaluate(()=>document.getElementById('football').scrollIntoView({behavior:'instant'}))
await page.waitForFunction(()=>window.__PYS_STATE__?.stage===1&&window.__PYS_STATE__.current===1)
const fps=await page.evaluate(async()=>{
  const el=document.getElementById('football'),next=el.nextElementSibling
  const start=el.offsetTop,end=next.offsetTop,frames=[]
  const t0=performance.now(),firstRender=window.__PYS_STATE__.frames
  await new Promise(done=>{
    function step(t){
      frames.push(t)
      window.scrollTo({top:start+(end-start)*Math.min(1,(t-t0)/2800),behavior:'instant'})
      if(t-t0<2800)requestAnimationFrame(step)
      else done()
    }
    requestAnimationFrame(step)
  })
  const gaps=frames.slice(1).map((t,i)=>t-frames[i])
  return {rafFrames:frames.length,elapsedMs:frames.at(-1)-frames[0],approxFps:gaps.length*1000/(frames.at(-1)-frames[0]),
    webglFrames:window.__PYS_STATE__.frames-firstRender,
    webglFps:(window.__PYS_STATE__.frames-firstRender)*1000/(performance.now()-t0),
    p95FrameGapMs:[...gaps].sort((a,b)=>a-b)[Math.floor(gaps.length*.95)],
    maxFrameGapMs:Math.max(...gaps),framesOver100Ms:gaps.filter(g=>g>100).length,
    rawFrameIntervalsMs:gaps,heap:performance.memory?.usedJSHeapSize??null}
})
const venues=[]
for(const [value,name] of [['0','stadium'],['3','training'],['5','wash-cafe']]){
  await page.selectOption('#booking-service',value)
  await page.evaluate(()=>document.getElementById('experience').scrollIntoView({behavior:'instant'}))
  await page.waitForFunction(name=>{
    const s=window.__PYS_STATE__
    return s?.view===name&&s.stage===10&&s.current>9.999&&s.webgl&&s.triangles>0
  },name,{timeout:120000})
  await page.screenshot({path:'test-evidence/'+name+'.png',timeout:90000})
  venues.push(await page.evaluate(()=>window.__PYS_STATE__))
}
const report={browser:'Chrome headless',renderer,fps,samples,venues,errors}
await writeFile('test-evidence/performance-report.json',JSON.stringify(report,null,2))
await browser.close()
console.log(JSON.stringify({renderer,fps,errors,count:samples.length,venues:venues.map(s=>s.view)}))
assert.deepEqual(errors,[])
