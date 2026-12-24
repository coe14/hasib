import {captionAt,parseTrack} from './captions.js'
import {t} from './i18n.js'

let loading
function loadAPI(){
  if(window.YT?.Player)return Promise.resolve(window.YT)
  if(!loading)loading=new Promise((resolve,reject)=>{
    const script=document.createElement('script')
    script.src='https://www.youtube.com/iframe_api'
    const timeout=setTimeout(reject,12000)
    window.onYouTubeIframeAPIReady=()=>{clearTimeout(timeout);resolve(window.YT)}
    script.onerror=()=>{clearTimeout(timeout);reject()}
    document.head.append(script)
  }).catch(error=>{loading=null;throw error})
  return loading
}

export function attachYouTube(host,item){
  host.innerHTML=`<div class="frame"><div></div></div>
    <p role="status"></p>
    <div class="tools">
      <button class="primary" aria-pressed="true">${t('cc')}</button>
      <button aria-expanded="false">${t('transcript')}</button>
    </div>
    <p class="caption" lang="am" dir="ltr"></p>
    <div class="text" lang="am" dir="ltr" hidden></div>`
  const [cc,show]=host.querySelectorAll('button')
  const line=host.querySelector('.caption'),full=host.querySelector('.text')
  const status=host.querySelector('[role=status]')
  const abort=new AbortController()
  let player,timer,closed=false,cues=[]
  function transcript(){
    full.textContent=item.transcript||cues.map(c=>c.text).join('\n')
    show.disabled=!full.textContent
    cc.disabled=!cues.length
    line.hidden=!cues.length||cc.getAttribute('aria-pressed')==='false'
  }
  transcript()
  show.onclick=()=>{
    full.hidden=!full.hidden
    show.setAttribute('aria-expanded',String(!full.hidden))
  }
  cc.onclick=()=>{
    line.hidden=!line.hidden
    cc.setAttribute('aria-pressed',String(!line.hidden))
  }
  async function load(){
    try{
      if(item.track)cues=parseTrack(item.track)
      if(item.link){
        const response=await fetch(item.link,{signal:abort.signal,credentials:'omit',referrerPolicy:'no-referrer'})
        if(!response.ok)throw Error()
        cues=parseTrack(await response.text())
        if(!cues.length)throw Error()
      }
    }catch{
      if(!closed)status.textContent=t('trackError')
    }
    if(closed)return
    transcript()
    if(!cues.length&&item.transcript)show.click()
    if(!cues.length&&!item.transcript&&!item.link)status.textContent=t('noTrack')
  }
  load()
  const unavailable=()=>{if(!closed)host.querySelector('.frame').insertAdjacentHTML('afterend','<p>'+t('blocked')+'</p>')}
  loadAPI().then(YT=>{
    if(closed)return
    player=new YT.Player(host.querySelector('.frame div'),{
      videoId:item.youtube,width:'100%',height:'100%',
      playerVars:{origin:location.origin,playsinline:1,controls:1,hl:document.documentElement.lang},
      events:{
        onError:unavailable,
        onReady:()=>{
          if(closed)return
          timer=setInterval(()=>{
            if(!line.hidden)line.textContent=captionAt(cues,player.getCurrentTime())
          },150)
        }
      }
    })
  }).catch(unavailable)
  return ()=>{closed=true;abort.abort();clearInterval(timer);player?.destroy()}
}
