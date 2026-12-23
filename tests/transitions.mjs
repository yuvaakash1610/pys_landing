import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {writeFile} from 'node:fs/promises'
const browser=await chromium.launch({
  executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',
  headless:true,args:['--enable-webgl','--enable-unsafe-swiftshader']
})
try {
  const page=await browser.newPage({viewport:{width:1440,height:900}})
  await page.goto(process.env.PYS_URL||'http://127.0.0.1:5173/',{waitUntil:'networkidle'})
  const samples=[]
  for(const p of [0,.61,1.24,1.65,2,1.65,1.24,.61,0]) {
    await page.evaluate(p=>{
      const sections=document.querySelectorAll('main section'),i=Math.floor(p)
      const y=sections[i].offsetTop+(sections[i+1].offsetTop-sections[i].offsetTop)*(p-i)
      window.scrollTo({top:y,behavior:'instant'})
    },p)
    await page.waitForFunction(p=>{
      const s=window.__PYS_STATE__,fraction=p%1,overlap=fraction>.08&&fraction<.58
      return s?.webgl&&!s.loading&&Math.abs(s.current-p)<.001&&Math.abs(s.current-s.target)<.00001&&(!overlap||s.incoming===Math.floor(p)+1)
    },p,{timeout:90000})
    const state=await page.evaluate(()=>window.__PYS_STATE__)
    samples.push({progress:p,...state})
    await page.screenshot({path:'test-evidence/review/scrub-'+p+'.png'})
  }
  for(let n=0;n<4;n++) {
    const a=samples[n],b=samples.at(-1-n)
    assert.deepEqual(a.camera,b.camera)
    assert.equal(a.blend,b.blend)
    assert.equal(a.view,b.view)
  }
  await writeFile('test-evidence/transitions.json',JSON.stringify(samples,null,2))
  console.log('Forward and reverse camera poses, views and transition weights matched at four positions.')
} finally {
  await browser.close()
}
