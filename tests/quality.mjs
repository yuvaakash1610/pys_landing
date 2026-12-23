import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
const dir=fileURLToPath(new URL('../test-evidence/',import.meta.url))
await mkdir(dir,{recursive:true})
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',
  headless:true,args:['--enable-webgl','--enable-unsafe-swiftshader']})
const page=await browser.newPage({viewport:{width:1440,height:900}})
const errors=[]
page.on('pageerror',e=>errors.push(e.message))
page.on('console',m=>{if(m.type()==='error') errors.push(m.text())})
await page.goto(process.env.PYS_URL||'http://127.0.0.1:5173/',{waitUntil:'networkidle'})
const results=[]
for(const id of ['intro','football','badminton','cricket','fitness','salon','carwash','venues','booking','confirmation','experience']) {
  await page.evaluate(id=>document.getElementById(id).scrollIntoView({behavior:'instant'}),id)
  await page.waitForFunction(i=>window.__PYS_STATE__?.stage===i && window.__PYS_STATE__.webgl && Math.abs(window.__PYS_STATE__.current-i)<.001,results.length,{timeout:120000})
  await page.waitForLoadState('networkidle')
  await page.waitForTimeout(800)
  await page.screenshot({path:dir+'/'+id+'.png',timeout:60000})
  results.push({id,state:await page.evaluate(()=>window.__PYS_STATE__)})
}
await page.locator('#booking-service').selectOption('4')
await page.getByRole('button',{name:'04:30 PM'}).click()
await page.getByRole('button',{name:'Confirm demo'}).click()
await page.waitForTimeout(1500)
const confirmation=await page.locator('#confirmation').innerText()
await page.emulateMedia({reducedMotion:'reduce'})
await page.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}))
await page.locator('.fallback').waitFor()
await page.screenshot({path:dir+'/reduced-motion.png'})
const mobile=await browser.newPage({viewport:{width:390,height:844}})
await mobile.goto(process.env.PYS_URL||'http://127.0.0.1:5173/',{waitUntil:'networkidle'})
await mobile.waitForTimeout(1500)
await mobile.screenshot({path:dir+'/mobile.png'})
const dimensions=await mobile.evaluate(()=>({width:document.documentElement.scrollWidth,viewport:innerWidth}))
const metrics=await page.evaluate(()=>window.__PYS_METRICS__||null)
const noGL=await browser.newPage()
await noGL.addInitScript(()=>{
  const get=HTMLCanvasElement.prototype.getContext
  HTMLCanvasElement.prototype.getContext=function(type,...args){return type==='webgl2'||type==='webgl'?null:get.call(this,type,...args)}
})
await noGL.goto(process.env.PYS_URL||'http://127.0.0.1:5173/',{waitUntil:'networkidle'})
const fallback=await noGL.locator('.fallback').count()
await writeFile(dir+'/quality-report.json',JSON.stringify({errors,results,confirmation,dimensions,metrics,webglFallback:fallback===1},null,2))
await browser.close()
assert.deepEqual(errors,[])
assert.equal(dimensions.width,dimensions.viewport)
assert.equal(fallback,1)
assert.match(confirmation,/Salon.*04:30 PM/)
assert.ok(results.every(row=>row.state.webgl&&row.state.triangles>0))
