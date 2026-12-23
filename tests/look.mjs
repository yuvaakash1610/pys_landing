import {chromium} from 'playwright'
import {mkdir} from 'node:fs/promises'
import {chapters} from '../src/timeline.js'
const chrome=process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe'
const browser=await chromium.launch({headless:true,executablePath:chrome,args:['--enable-webgl','--enable-unsafe-swiftshader']})
const page=await browser.newPage({viewport:{width:1440,height:900}})
page.on('pageerror',e=>console.log('ERROR',e.message));page.on('console',e=>{if(['error','warning'].includes(e.type()))console.log(e.text().slice(0,1500))})
page.on('response',r=>{if(r.status()>=400)console.log(r.status(),r.url())})
await mkdir('test-evidence/review',{recursive:true})
await page.goto(process.env.PYS_URL||'http://127.0.0.1:5173/',{waitUntil:'networkidle'})
for(const v of process.argv.slice(2)){
 const p=+v, n=Math.floor(p)
 await page.evaluate(({n,p,chapters})=>{const el=document.getElementById(chapters[n]),next=el.nextElementSibling
 window.scrollTo({top:el.offsetTop+(p-n)*((next?.offsetTop??el.offsetTop)-el.offsetTop),behavior:'instant'})},{n,p,chapters})
 await page.waitForFunction(p=>Math.abs(window.__PYS_STATE__?.current-p)<.003&&window.__PYS_STATE__.stage===Math.floor(p),p,{timeout:18000}).catch(()=>console.log('unsettled',p))
 await page.waitForLoadState('networkidle');await page.waitForTimeout(350)
 console.log(p,await page.evaluate(()=>window.__PYS_STATE__))
 await page.screenshot({path:'test-evidence/review/'+v+'.png'})
}
await browser.close()
