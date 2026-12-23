import {chromium} from 'playwright'
import {writeFile} from 'node:fs/promises'
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--enable-webgl']})
const page=await browser.newPage({viewport:{width:1440,height:900}})
await page.addInitScript(()=>{
  window.__longTasks=[]
  new PerformanceObserver(list=>list.getEntries().forEach(e=>window.__longTasks.push({at:e.startTime,ms:e.duration}))).observe({entryTypes:['longtask']})
})
await page.goto(process.env.PYS_URL||'http://127.0.0.1:5180/',{waitUntil:'domcontentloaded'})
await page.waitForFunction(()=>window.__PYS_STATE__?.stage===0&&window.__PYS_STATE__?.webgl)
const start=Date.now()
await page.evaluate(()=>document.getElementById('carwash').scrollIntoView({behavior:'instant'}))
await page.waitForFunction(()=>window.__PYS_STATE__?.stage===6&&window.__PYS_STATE__?.webgl,null,{timeout:120000})
await page.screenshot({path:'test-evidence/carwash-optimized.png'})
const data=await page.evaluate(()=>({
  readiness:window.__PYS_READINESS__,
  phases:window.__PYS_PHASES__,
  longTasks:window.__longTasks,
  resources:performance.getEntriesByType('resource').filter(e=>/\.(glb|hdr|jpg|png|ktx2|wasm)(\?|$)/.test(e.name)).map(e=>({url:e.name,start:e.startTime,duration:e.duration,transfer:e.transferSize,encoded:e.encodedBodySize})),
  state:window.__PYS_STATE__,
  memory:performance.memory?.usedJSHeapSize
}))
data.firstEntryMs=Date.now()-start
await writeFile('test-evidence/carwash-profile.json',JSON.stringify(data,null,2))
console.log(JSON.stringify({entryMs:data.firstEntryMs,assemblyMs:data.phases?.['carwash assemblyMs'],longMax:Math.max(...data.longTasks.map(t=>t.ms))}))
await browser.close()
