export function safeURL(input){
  if(!input || !/^(https?:\/\/|\/(?!\/))/i.test(input))return
  try{
    const url=new URL(input,location.origin)
    if(url.username||url.password)return
    if(url.protocol==='https:' || url.origin===location.origin || (url.protocol==='http:'&&['localhost','127.0.0.1','[::1]'].includes(url.hostname)))return url.href
  }catch{return}
}

export function mediaURL(input){
  const url=safeURL(input)
  if(url&&/\.(mp4|webm|m3u8)$/i.test(new URL(url).pathname))return url
}

export function attachSolar(host,item,failed){
  const video=document.createElement('video')
  video.controls=true
  video.playsInline=true
  video.autoplay=true
  host.append(video)
  const src=item.file?URL.createObjectURL(item.file):item.url
  let hls,closed=false
  video.onerror=()=>{if(!closed)failed()}
  if(item.format==='HLS'&&!video.canPlayType('application/vnd.apple.mpegurl')){
    import('hls.js').then(({default:Hls})=>{
      if(closed)return
      if(!Hls.isSupported())return failed()
      hls=new Hls()
      hls.on(Hls.Events.ERROR,(_,event)=>{if(event.fatal&&!closed)failed()})
      hls.loadSource(src)
      hls.attachMedia(video)
    }).catch(()=>{if(!closed)failed()})
  }else video.src=src
  return ()=>{
    closed=true
    hls?.destroy()
    video.pause()
    video.removeAttribute('src')
    video.load()
    if(item.file)URL.revokeObjectURL(src)
  }
}
