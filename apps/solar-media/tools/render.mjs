// Rebuild the original silent study clips with a local Chrome installation.
import { chromium } from 'playwright-core'
import { mkdir, writeFile } from 'node:fs/promises'

await mkdir('public/studies', {recursive:true})
const browser = await chromium.launch({channel:'chrome', headless:true})
try {
  for(const [kind,name] of ['daylight','tilt','storage'].entries()){
    if(process.argv[2] && name!==process.argv[2])continue
    const page=await browser.newPage()
    const output=await page.evaluate(async kind=>{
      const canvas=document.createElement('canvas')
      const w=canvas.width=1280,h=canvas.height=720
      const c=canvas.getContext('2d')
      const pi=Math.PI
      function shape(points,color,stroke,width=2){
        c.beginPath()
        for(const [x,y] of points)c.lineTo(x,y)
        if(color){c.closePath();c.fillStyle=color;c.fill()}
        if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke()}
      }
      function circle(x,y,r,color){
        c.beginPath();c.arc(x,y,r,0,pi*2);c.fillStyle=color;c.fill()
      }
      function panel(x,y,s,angle){
        c.save();c.translate(x,y);c.scale(s,s)
        c.fillStyle='#172f38';c.fillRect(-9,0,18,160)
        c.rotate(angle)
        c.transform(1,0,-.45,1,0,0)
        c.fillStyle='#0d2334';c.fillRect(-218,-90,436,192)
        const p=c.createLinearGradient(-220,-90,180,100)
        p.addColorStop(0,'#548597');p.addColorStop(.45,'#224862');p.addColorStop(1,'#13283e')
        c.fillStyle=p;c.fillRect(-216,-88,432,176)
        for(let i=-216;i<=216;i+=54)shape([[i,-88],[i,88]],null,'#b1d7da',1.5)
        for(let i=-88;i<=88;i+=44)shape([[-216,i],[216,i]],null,'#b1d7da',1.5)
        c.strokeStyle='#edf1d8';c.lineWidth=4;c.strokeRect(-216,-88,432,176)
        c.restore()
      }
      function draw(t,poster=false){
        const palettes=[['#528b9b','#ffd096','#ff9356'],['#366682','#90d2d7','#fde8ba'],['#40395e','#ef9173','#ffc575']]
        const g=c.createLinearGradient(0,0,0,510)
        palettes[kind].forEach((v,i)=>g.addColorStop(i*.5,v))
        c.fillStyle=g;c.fillRect(0,0,w,h)
        const x=kind===1?420:580+580*t,y=385-250*Math.sin(t*pi)
        const glow=c.createRadialGradient(x,y,65,x,y,320)
        glow.addColorStop(0,'#ffed9888');glow.addColorStop(1,'#ffed9800')
        circle(x,y,320,glow);circle(x,y,78,'#fff4bd')
        if(kind===2){c.fillStyle='rgba(11,31,65,'+Math.max(0,t-.55)*1.65+')';c.fillRect(0,0,w,h)}
        for(let i=0;i<4;i++){
          const pts=[[0,h]]
          for(let a=0;a<=w;a+=4)pts.push([a,320+i*78+58*Math.sin(a/196+i*4)+26*Math.sin(a/78+i)+9*Math.sin(a/27+i)])
          shape([...pts,[w,h]],['#56647377','#457276','#254e52','#123639'][i])
        }
        for(let i=0;i<65;i++){
          const a=i*49%1320, b=600+Math.sin(i*21)*55, size=20+(i*43%76)
          shape([[a,b-size],[a-14,b],[a+14,b]],'#103135')
        }
        shape([[0,610],[620,546],[1280,600],[1280,h],[0,h]],'#0a292f')
        const angle=kind===1 ? .55*Math.cos(t*pi*2) : -.13
        if(kind===0){
          for(let i=0;i<5;i++)panel(130+i*270,455,.56,-.14)
          panel(272,594,1.1,-.13);panel(817,556,1.3,-.13);panel(1382,507,1.2,-.13)
        }else{

          panel(475,515,1.4,angle)
          if(kind===1){
            for(let i=-1;i<=1;i++){
              const end=[475+i*130*Math.cos(angle),515+i*130*Math.sin(angle)]
              shape([[x,y],end],null,'#fff3aa95',4)
              circle(x+(end[0]-x)*(t*6%1),y+(end[1]-y)*(t*6%1),8,'#fff9cd')
            }
          }else{
            c.fillStyle='#122e38';c.fillRect(914,359,180,242);c.fillRect(972,340,64,20)
            for(let i=0;i<6;i++){
              c.fillStyle=i<Math.round(6*Math.sin(t*pi))?'#b2ed94':'#33535a'
              c.fillRect(930,553-36*i,148,27)
            }
          }
        }
        if(poster)return
        const power=kind===1?Math.max(0,Math.sin(pi*t)*Math.cos(angle)):Math.sin(pi*t)
        c.fillStyle='#09232edb';c.fillRect(62,65,260,26)
        c.fillStyle='#ffd56b';c.fillRect(68,71,248*power,14)
        c.strokeStyle='#ffdf8c';c.lineWidth=3;c.beginPath();c.arc(38,78,10,0,2*pi);c.stroke()
        for(let i=0;i<8;i++){
          const a=i*pi/4
          shape([[38+14*Math.cos(a),78+14*Math.sin(a)],[38+20*Math.cos(a),78+20*Math.sin(a)]],null,'#ffdf8c',3)
        }
      }
      draw(.43,true)
      const poster=canvas.toDataURL('image/webp',.94)
      const stream=canvas.captureStream(24)
      const rec=new MediaRecorder(stream,{mimeType:'video/webm;codecs=vp8',videoBitsPerSecond:1600000})
      const chunks=[]
      rec.ondataavailable=e=>chunks.push(e.data)
      const done=new Promise(resolve=>rec.onstop=resolve)
      rec.start();const start=performance.now()
      await new Promise(resolve=>{
        const interval=setInterval(()=>{
          const t=(performance.now()-start)/12000
          draw(Math.min(1,t))
          if(t>=1){clearInterval(interval);resolve()}
        },1000/24)
      })
      rec.stop();await done
      const video=await new Promise(resolve=>{
        const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.readAsDataURL(new Blob(chunks))
      })
      return {webp:poster,webm:video}
    },kind)
    for(const [ext,src] of Object.entries(output))
      await writeFile('public/studies/'+name+'.'+ext,Buffer.from(src.split(',')[1],'base64'))
    await page.close()
  }
} finally {await browser.close()}
