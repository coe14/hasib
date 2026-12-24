import './style.css'
import {t} from './i18n.js'
import {records,put,remove} from './store.js'
import {mediaURL,attachSolar} from './solar.js'

const root=document.querySelector('#app')
const modal=document.createElement('dialog')
document.body.append(modal)
const categories=['basics','panels','storage','personal']
const samples=['daylight','tilt','storage'].map((name,i)=>({
  id:name,category:categories[i],key:['day','tilt','battery'][i],
  url:'/studies/'+name+'.webm',poster:'/studies/'+name+'.webp'
}))
const label=item=>item.key?t(item.key):item.title
let entries=[],filter='all',problem=false,release=()=>{}
const escape=s=>String(s).replace(/[&<>"']/g,x=>'&#'+x.charCodeAt(0)+';')
const icon='<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M6 3L21 12L6 21Z" fill="currentColor"/></svg>'

function render(){
  const list=[...entries,...samples].filter(item=>filter==='all'||item.category===filter)
  root.innerHTML=`
    <header><div class="wrap row"><div class="brand" dir="ltr"><i></i>Solara</div>
      <nav><button aria-pressed="true">${t('solar')}</button></nav>
      <div class="actions"><button class="primary" id="add"><b aria-hidden="true">＋</b> ${t('add')}</button></div>
    </div></header>
    <main class="wrap">
      <section class="hero">
        <div class="eyebrow">${t('featured')}</div>
        <h1>${t('hero')}</h1><p>${t('desc')}</p>
        <button id="watch">${icon} ${t('play')}</button>
      </section>
      <div class="row bar"><h2>${t('library')}</h2>
        <div class="filters">${['all',...categories].map(c=>`<button data-category="${c}" aria-pressed="${filter===c}">${t(c)}</button>`).join('')}</div>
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
        </article>`).join('')||'<p>'+t('empty')+'</p>'}
      </div>
    </main>`
  root.querySelector('#add').onclick=add
  root.querySelector('#watch').onclick=()=>openVideo(samples[0])
  root.querySelectorAll('[data-category]').forEach(el=>el.onclick=()=>{filter=el.dataset.category;render()})
  root.querySelectorAll('[data-index]').forEach(el=>el.onclick=()=>openVideo(list[el.dataset.index]))
}

function dialog(title,body){
  modal.innerHTML=`<div class="row top"><h2 dir="auto">${escape(title)}</h2><button class="close" aria-label="${t('close')}">×</button></div>${body}<p role="alert"></p>`
  modal.querySelector('.close').onclick=()=>modal.close()
  modal.showModal()
}
modal.onclose=()=>{release();release=()=>{};modal.replaceChildren()}
function error(key){modal.querySelector('[role=alert]').textContent=t(key)}

function add(){
  dialog(t('add'),`<form>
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
  release=attachSolar(modal.querySelector('.player'),item,()=>error('failed'))
  if(!item.key)modal.querySelector('#remove').onclick=async()=>{
    if(!confirm(t('confirm')))return
    try{await remove(item.id);entries=await records();modal.close();render()}catch{error('db')}
  }
}

render()
records().then(data=>{entries=data;render()}).catch(()=>{problem=true;render()})
