import { chromium } from 'playwright'
import { mkdir, writeFile } from 'node:fs/promises'
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  headless: true,
  args: ['--enable-webgl', '--enable-unsafe-swiftshader', '--use-angle=swiftshader']
})
const dir = new URL('../test-evidence/', import.meta.url).pathname.replace(/^\/(\w:)/, '$1')
await mkdir(dir, {recursive:true})
const page=await browser.newPage({viewport:{width:1440,height:900},deviceScaleFactor:1})
const errors=[]
page.on('pageerror', e=>errors.push(e.message))
page.on('console', msg=>{if(msg.type()==='error') errors.push(msg.text())})
await page.goto('http://127.0.0.1:5173/',{waitUntil:'networkidle'})
await page.waitForTimeout(2500)
const names=['intro','football','badminton','cricket','fitness','salon','carwash','venues','booking','confirmation','experience']
for(const id of names) {
  await page.evaluate(id=>document.getElementById(id).scrollIntoView({behavior:'instant'}),id)
  await page.waitForTimeout(1600)
  await page.screenshot({path:dir+'/'+id+'.png'})
}
await page.locator('#booking').scrollIntoViewIfNeeded()
await page.locator('#booking-service').selectOption('4')
await page.locator('#booking button').filter({hasText:'04:30 PM'}).click()
await page.getByRole('button',{name:'Confirm demo'}).click()
await page.waitForTimeout(1300)
const confirmation=await page.locator('#confirmation').innerText()
await page.emulateMedia({reducedMotion:'reduce'})
await page.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}))
await page.waitForTimeout(500)
await page.screenshot({path:dir+'/reduced-motion.png'})
const mobile=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:1})
await mobile.goto('http://127.0.0.1:5173/',{waitUntil:'networkidle'})
await mobile.waitForTimeout(2000)
await mobile.screenshot({path:dir+'/mobile.png'})
const dimensions=await mobile.evaluate(()=>({width:document.documentElement.scrollWidth,viewport:innerWidth}))
const metrics=await page.evaluate(()=>window.__PYS_METRICS__||null)
await writeFile(dir+'/browser-report.json',JSON.stringify({errors,confirmation,dimensions,metrics},null,2))
await browser.close()
