import {chromium} from 'playwright'
import {writeFile} from 'node:fs/promises'
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--enable-webgl']})
const context=await browser.newContext({viewport:{width:1440,height:900}})
await context.route('**/*',async route=>{
  const request=route.request()
  if(request.resourceType()==='document'||/\.(glb|hdr|jpg|png|ktx2|wasm)(\?|$)/i.test(request.url()))
    await route.continue({headers:{...request.headers(),'cache-control':'no-cache'}})
  else await route.continue()
})
const page=await context.newPage()
const errors=[],requests=[]
page.on('pageerror',e=>errors.push(e.message))
page.on('response',r=>{if(/\.(glb|hdr|jpg|png|ktx2|wasm)(\?|$)/i.test(r.url()))requests.push({url:r.url(),at:Date.now(),status:r.status(),bytes:Number(r.headers()['content-length']||0)})})
await page.addInitScript(()=>{
  window.__longTasks=[]
  new PerformanceObserver(list=>list.getEntries().forEach(e=>window.__longTasks.push({start:e.startTime,duration:e.duration}))).observe({entryTypes:['longtask']})
})
const start=Date.now()
await page.goto(process.env.PYS_URL||'http://127.0.0.1:5180/',{waitUntil:'domcontentloaded'})
const samples=[]
async function visit(index){
  await page.evaluate(i=>document.querySelectorAll('main section')[i].scrollIntoView({behavior:'instant'}),index)
  const entered=Date.now()
  await page.waitForFunction(i=>window.__PYS_STATE__?.stage===i&&window.__PYS_STATE__?.webgl,index,{timeout:120000})
  samples.push({index,readyMs:Date.now()-entered,atMs:Date.now()-start,state:await page.evaluate(()=>window.__PYS_STATE__)})
}
for(let i=0;i<11;i++)await visit(i)
for(let i=10;i>=0;i--)await visit(i)
const result={samples,requests,errors,longTasks:await page.evaluate(()=>window.__longTasks),
  readiness:await page.evaluate(()=>window.__PYS_READINESS__??{}),
  phases:await page.evaluate(()=>window.__PYS_PHASES__??{}),
  heap:await page.evaluate(()=>performance.memory?.usedJSHeapSize??null)}
await writeFile(process.argv[2]||'test-evidence/cold-baseline.json',JSON.stringify(result,null,2))
console.log(JSON.stringify({readyMs:samples.map(s=>s.readyMs),longTaskMax:Math.max(0,...result.longTasks.map(t=>t.duration)),errors}))
await browser.close()
