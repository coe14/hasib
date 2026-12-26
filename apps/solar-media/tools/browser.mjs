import {chromium} from 'playwright-core'
import {createServer} from 'vite'
import assert from 'node:assert/strict'
const server=await createServer({server:{host:'127.0.0.1',port:5192}})
await server.listen()
const browser=await chromium.launch({channel:'chrome',headless:true})
try{
 const p=await browser.newPage()
 p.setDefaultTimeout(5500)
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 await p.route('https://www.youtube.com/iframe_api',r=>r.fulfill({contentType:'text/javascript',body:
 'window.YT={Player:class {constructor(el,opts){window.buffer=()=>opts.events.onStateChange({data:3});opts.events.onReady()}getCurrentTime(){return 1}destroy(){}}};window.onYouTubeIframeAPIReady()'}))
 await p.goto(server.resolvedUrls.local[0])
 await p.waitForSelector('.card')
 for(const width of [1366,375]){
  await p.setViewportSize({width,height:840})
  for(const [lang,dir] of [['ar','rtl'],['am','ltr'],['en','ltr']]){
   await p.selectOption('#language',lang)
   assert.equal(await p.getAttribute('html','dir'),dir)
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
  }
 }
 for(const card of await p.locator('.card').all()){
   await card.click()
   await p.waitForFunction(()=>document.querySelector('video')?.currentTime>0)
   await p.click('.close')
 }
 await p.evaluate(()=>Object.defineProperty(navigator,'connection',{configurable:true,value:{saveData:true}}))
 await p.locator('.card').first().click()
 assert.ok(await p.locator('video').evaluate(v=>!v.autoplay&&v.preload==='none'))
 await p.click('.close')
 await p.evaluate(()=>delete navigator.connection)
 await p.click('#add')
 await p.setInputFiles('[name=files]',['public/studies/tilt.webm','public/studies/storage.webm'])
 await p.click('form button')
 await p.waitForSelector('dialog',{state:'hidden'})
 await p.reload()
 await p.click('[data-category=personal]')
 await p.waitForSelector('.card')
 assert.equal(await p.locator('.card').count(),2)
 await p.click('nav button:last-child')
 await p.click('#add')
 await p.fill('input[name=title]','Sample')
 await p.fill('[name=url]','https://www.youtube.com/embed/Abc-def_123')
 await p.setInputFiles('[name=file]',{name:'sample.srt',mimeType:'text/plain',buffer:Buffer.from('1\n00:00:00,000 --> 00:00:03,000\nተስፋ')})
 await p.click('form button')
 await p.click('.card')
 await p.waitForSelector('.caption:text("ተስፋ")')
 await p.click('.tools button:first-child')
 assert.ok(await p.isHidden('.caption'))
 await p.evaluate(()=>window.buffer())
 assert.ok(await p.isVisible('.text'))
 await p.emulateMedia({reducedMotion:'reduce'})
 assert.equal(await p.locator('.tools button').first().evaluate(el=>getComputedStyle(el).transitionDuration),'0s')
 await p.click('.tools button:last-child')
 assert.ok(await p.isHidden('.text'))
 await p.click('.tools button:last-child')
 assert.equal(await p.innerText('.text'),'ተስፋ')
 assert.deepEqual(errors,[])
 console.log('Pass: desktop, mobile, RTL, 3 clips, batch import, IndexedDB, simulated YouTube clock and Amharic captions')
}finally{await browser.close();await server.close()}
