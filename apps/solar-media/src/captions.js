export function youtubeID(raw){
  try{
    const url=new URL(raw)
    const hosts=['www.youtube.com','youtube.com','www.youtube-nocookie.com','youtube-nocookie.com']
    if(url.protocol!=='https:'||url.username||url.password||url.port||!hosts.includes(url.hostname))return
    return /^\/embed\/([\w-]{11})\/?$/.exec(url.pathname)?.[1]
  }catch{return}
}

function seconds(raw){
  const parts=/^(?:(\d+):)?([0-5]?\d):([0-5]\d)[.,](\d{3})$/.exec(raw)
  return parts?Number(parts[1]||0)*3600+Number(parts[2])*60+Number(parts[3])+Number(parts[4])/1000:NaN
}

export function parseTrack(raw){
  const cues=[]
  for(const block of raw.replace(/\r\n?/g,'\n').trim().split(/\n[ \t]*\n+/)){
    const lines=block.split('\n')
    if(/^(WEBVTT|NOTE|STYLE|REGION)(\s|$)/.test(lines[0]))continue
    const index=lines[0].includes('-->')?0:1
    const match=lines[index]?.trim().match(/^(\S+)\s+-->\s+(\S+)/)
    if(!match)continue
    const start=seconds(match[1]),end=seconds(match[2])
    const text=lines.slice(index+1).join('\n').replace(/<[^>]*>/g,'').trim()
    if(end>start&&text)cues.push({start,end,text})
  }
  return cues.sort((a,b)=>a.start-b.start)
}

export function captionAt(cues,time){
  return cues.filter(c=>c.start<=time&&time<c.end).map(c=>c.text).join('\n')
}
