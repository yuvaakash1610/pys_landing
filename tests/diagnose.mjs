import { chromium } from 'playwright'
const b=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']})
const p=await b.newPage({viewport:{width:1440,height:900}})
await p.goto('http://127.0.0.1:5173/',{waitUntil:'networkidle'})
for(const id of ['intro','football','badminton','cricket','fitness','salon','carwash','venues','booking','confirmation','experience']) {
  await p.evaluate(id=>document.getElementById(id).scrollIntoView({behavior:'instant'}),id)
  await p.waitForTimeout(3500)
  console.log(id, await p.evaluate(()=>({scroll:scrollY,state:window.__PYS_STATE__,metrics:window.__PYS_METRICS__})))
  await p.screenshot({path:'C:/Users/yuvaa/Documents/Codex/2026-12-22/new-chat/work/'+id+'-diag.png'})
}
await b.close()
