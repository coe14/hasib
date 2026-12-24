import {attachYouTube} from './youtube.js'
import {parseTrack,youtubeID} from './captions.js'
import './style.css'
import {t,setLocale,locale} from './i18n.js'
import {records,put,remove} from './store.js'
import {safeURL,mediaURL,attachSolar} from './solar.js'

const root=document.querySelector('#app')
const modal=document.createElement('dialog')
document.body.append(modal)
const categories=['basics','panels','storage','personal']
const samples=['daylight','tilt','storage'].map((name,i)=>({
  id:name,category:categories[i],key:['day','tilt','battery'][i],
  url:'/studies/'+name+'.webm',poster:'/studies/'+name+'.webp'
}))
const label=item=>item.key?t(item.key):item.title
let talks=false,entries=[],filter='all',problem=false,release=()=>{}
const escape=s=>String(s).replace(/[&<>"']/g,x=>'&#'+x.charCodeAt(0)+';')
const icon='<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M6 3L21 12L6 21Z" fill="currentColor"/></svg>'

function render(){
  const list=talks?entries.filter(item=>item.youtube):[...entries,...samples].filter(item=>!item.youtube).filter(item=>filter==='all'||item.category===filter)
  root.innerHTML=`
    <header><div class="wrap row"><div class="brand" dir="ltr"><i></i>Solara</div>
      <nav><button aria-pressed="${!talks}">${t('solar')}</button><button aria-pressed="${talks}">${t('motivation')}</button></nav>
      <div class="actions"><select id="language" aria-label="${t('language')}"><option value="en">English</option><option value="am">አማርኛ</option><option value="ar">العربية</option></select><button class="primary" id="add"><b aria-hidden="true">＋</b> ${t(talks?'addTalk':'add')}</button></div>
    </div></header>
    <main class="wrap">
      <section class="hero ${talks?'talks':''}">
        <div class="eyebrow">${t(talks?'motivation':'featured')}</div>
        <h1>${t(talks?'inspire':'hero')}</h1><p>${t(talks?'ideas':'desc')}</p>
        <button id="watch">${icon} ${t(talks?'addTalk':'play')}</button>
      </section>
      <div class="row bar"><h2>${t(talks?'talks':'library')}</h2>
        <div class="filters" ${talks?'hidden':''}>${['all',...categories].map(c=>`<button data-category="${c}" aria-pressed="${filter===c}">${t(c)}</button>`).join('')}</div>
      </div>
      ${problem?'<p role="alert">'+t('db')+'</p>':''}
      <div class="grid">${list.map((item,i)=>`
        <article>
          <button class="card" data-index="${i}">
            <span class="cover">
              ${item.poster?`<img src="${item.poster}" alt="">`:''}
              <span class="play">${icon}</span>
              <small dir="ltr">${item.key?'0:12':escape(item.format)}</small>
            </span>
            <span class="meta">${t(item.category)}</span>
            <strong dir="auto">${escape(label(item))}</strong>
          </button>
        </article>`).join('')||'<p>'+t(talks?'emptyTalk':'empty')+'</p>'}
      </div>
    </main>`
  const language=root.querySelector('#language')
  language.value=locale
  language.onchange=()=>{setLocale(language.value);render()}
  root.querySelectorAll('nav button').forEach((el,i)=>el.onclick=()=>{talks=!!i;filter='all';render()})
  root.querySelector('#add').onclick=add
  root.querySelector('#watch').onclick=()=>talks?add():openVideo(samples[0])
  root.querySelectorAll('[data-category]').forEach(el=>el.onclick=()=>{filter=el.dataset.category;render()})
  root.querySelectorAll('[data-index]').forEach(el=>el.onclick=()=>openVideo(list[el.dataset.index]))
}

function dialog(title,body){
  modal.innerHTML=`<div class="row top"><h2 dir="auto">${escape(title)}</h2><button class="close" aria-label="${t('close')}">×</button></div>${body}<p role="alert"></p>`
  modal.querySelector('.close').onclick=()=>modal.close()
  modal.querySelectorAll('input[type=file]').forEach(input=>{
    const text=document.createElement('span')
    text.className='picker'
    text.textContent=t('browse')
    input.after(text)
    input.onchange=()=>{text.textContent=Array.from(input.files,f=>f.name).join(', ')||t('browse')}
  })
  modal.showModal()
}
modal.onclose=()=>{release();release=()=>{};modal.replaceChildren()}
function error(key){modal.querySelector('[role=alert]').textContent=t(key)}

function addTalk(){
  dialog(t('addTalk'),`<form novalidate>
    <label>${t('title')}<input name="title" required maxlength="130"></label>
    <label>${t('embed')}<input name="url" required dir="ltr" placeholder="https://www.youtube.com/embed/…"></label>
    <p>${t('optional')}</p>
    <label>${t('file')}<input type="file" name="file" accept=".vtt,.srt"></label>
    <label>${t('track')}<input name="link" dir="ltr" placeholder="https://…"></label>
    <label>${t('transcript')}<textarea name="transcript" lang="am" dir="ltr" rows="3"></textarea></label>
    <p>${t('privacy')}</p><button class="primary">${t('save')}</button>
  </form>`)
  const form=modal.querySelector('form')
  form.onsubmit=async event=>{
    event.preventDefault()
    const fields=new FormData(form)
    const youtube=youtubeID(fields.get('url').trim()),title=fields.get('title').trim()
    const raw=fields.get('link').trim(),link=safeURL(raw)
    const file=form.elements.file.files[0]
    if(!youtube||!title||(raw&&!link)||(file&&(raw||!/[.](vtt|srt)$/i.test(file.name))))return error('badTalk')
    let track
    if(file){
      try{track=await file.text()}catch{return error('trackError')}
      if(!parseTrack(track).length)return error('trackError')
    }
    await save([{youtube,title,link,track,transcript:fields.get('transcript').trim(),category:'motivation',format:'YouTube'}])
  }
}

function add(){
  if(talks)return addTalk()
  dialog(t(talks?'addTalk':'add'),`<form novalidate>
    <label>${t('select')}<input name="files" type="file" multiple accept=".mp4,.webm"></label>
    <div class="divider">${t('or')}</div>
    <label>${t('url')}<input name="url" dir="ltr" placeholder="https://…"></label>
    <label>${t('title')}<input name="title" maxlength="130"></label>
    <label>${t('category')}<select name="category">${[...categories].reverse().map(c=>`<option value="${c}">${t(c)}</option>`).join('')}</select></label>
    <p>${t('privacy')}</p><button class="primary">${t('save')}</button></form>`)
  const form=modal.querySelector('form')
  form.onsubmit=async e=>{
    e.preventDefault()
    const fields=new FormData(form)
    const category=fields.get('category'),title=fields.get('title').trim()
    const files=Array.from(form.elements.files.files)
    const raw=fields.get('url').trim()
    let items
    if(files.length&&!raw&&files.every(f=>/\.(mp4|webm)$/i.test(f.name))){
      items=files.map(file=>({file,category,title:files.length===1&&title||file.name,format:file.name.split('.').pop().toUpperCase()}))
    }else if(!files.length&&title&&mediaURL(raw)){
      const url=mediaURL(raw)
      items=[{url,category,title,format:/\.m3u8$/i.test(new URL(url).pathname)?'HLS':new URL(url).pathname.split('.').pop().toUpperCase()}]
    }else return error('invalid')
    await save(items)
  }
}

async function save(items){
  try{
    await put(items)
    entries=await records()
    filter='all';modal.close();render()
  }catch{error('db')}
}

function openVideo(item){
  dialog(label(item),`<div class="player"></div>
    ${item.key?'<p>'+t('info')+'</p>':'<button id="remove">'+t('remove')+'</button>'}`)
  release=item.youtube?attachYouTube(modal.querySelector('.player'),item):attachSolar(modal.querySelector('.player'),item,()=>error('failed'))
  if(!item.key)modal.querySelector('#remove').onclick=async()=>{
    if(!confirm(t('confirm')))return
    try{await remove(item.id);entries=await records();modal.close();render()}catch{error('db')}
  }
}

render()
records().then(data=>{entries=data;render()}).catch(()=>{problem=true;render()})
