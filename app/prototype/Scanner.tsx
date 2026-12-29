import {ViewBar,ResetView} from '../CubeControls'
import {useEffect,useRef,useState} from 'react'
import {Camera,ImagePlus,ScanLine,X,RefreshCw,Check} from 'lucide-react'
import {apply,colors,standard,solved,faces,type Color,type Cube,type Face} from '../cube'
import {centers,flip,grid,guide,palette,reviewPair,sample,snapshot,tiles,CheckSticker,type Point,type Sample} from './vision'
import {fitGrid} from './align'
import {CubeView} from '../CubeView'
import {seq} from '../course'

const ids=Array.from({length:27},(_,i)=>i)
const trial=apply(solved,seq("R2 B D' L U2 F R' U B2 F2"))
const top:Face[]=['U','F','R']
const read=(s:Sample[])=>s.map(v=>v.color)
function FlipDemo({triple}:{triple:Face[]}){
  const [pitch,setPitch]=useState(35.264)
  const [replay,setReplay]=useState(0)
  useEffect(()=>{
    const start=performance.now()
    let id=0
    function frame(now:number){
      const t=Math.min(1,Math.max(0,(now-start-550)/1950))
      setPitch(35.264-180*t*t*(3-2*t))
      if(t<1)id=requestAnimationFrame(frame)
    }
    id=requestAnimationFrame(frame)
    return ()=>cancelAnimationFrame(id)
  },[replay])
  const [u,f,r]=triple,[d,l,b]=flip(triple)
  return <div className="vflip">
    <CubeView small cube={solved} progress={0} camera={[45,pitch]}
      targets={faces} scheme={{U:standard[u],F:standard[f],R:standard[r],D:standard[d],L:standard[l],B:standard[b]}}
      aids={{focus:true,labels:false,xray:false,trail:false}}/>
    <div><small>整颗上下翻半圈，只看中心色。</small>
      <button onClick={()=>setReplay(n=>n+1)}><RefreshCw/>重看翻转</button></div>
  </div>
}
function mock(second:boolean){
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=600
  const ctx=canvas.getContext('2d')!
  ctx.fillStyle='#18333a';ctx.fillRect(0,0,600,600)
  snapshot(trial,second?flip(top):top).forEach((col,i)=>{
    ctx.beginPath()
    tiles(guide,i,.025).forEach(([x,y])=>ctx.lineTo(x,y))
    ctx.fillStyle=colors[col];ctx.fill()
  })
  return canvas
}
type Props={close:()=>void,accept:(c:Cube,angle:[number,number])=>void,local?:(whiteUp:boolean)=>void}
export function Scanner({close,accept,local}:Props){
  const [frames,setFrames]=useState<(HTMLCanvasElement|null)[]>([null,null])
  const [points,setPoints]=useState([guide,guide])
  const [shots,setShots]=useState<Sample[][]>([[],[]])
  const [index,setIndex]=useState(0)
  const [demo,setDemo]=useState(false)
  const [active,setActive]=useState(false)
  const [auto,setAuto]=useState(false)
  const [busy,setBusy]=useState(false)
  const [error,setError]=useState('')
  const [picked,setPicked]=useState(-1)
  const [check,setCheck]=useState<CheckSticker>()
  const [result,setResult]=useState<ReturnType<typeof reviewPair>>()
  const [adjust,setAdjust]=useState(false)
  const [invalidGrid,setInvalidGrid]=useState(false)
  const [cam,setCam]=useState<[number,number]>([-38,30])
  const video=useRef<HTMLVideoElement>(null),canvas=useRef<HTMLCanvasElement>(null)
  const panel=useRef<HTMLDivElement>(null)
  const stream=useRef<MediaStream|null>(null),token=useRef(0),drag=useRef(-1)
  const frozen=frames[index],pts=points[index],shot=shots[index]
  const target=index===1?flip(centers(read(shots[0]))):top
  const weak=shot.filter(s=>s.weak).length
  function stop(){
    token.current++
    stream.current?.getTracks().forEach(t=>t.stop())
    stream.current=null
    if(video.current)video.current.srcObject=null
    setActive(false);setBusy(false)
  }
  useEffect(()=>{
    function hide(){if(document.hidden)stop()}
    function key(e:KeyboardEvent){if(e.key==='Escape')close()}
    document.addEventListener('visibilitychange',hide);window.addEventListener('keydown',key)
    return ()=>{stop();document.removeEventListener('visibilitychange',hide);window.removeEventListener('keydown',key)}
  },[])
  useEffect(()=>{
    if(frozen)canvas.current?.getContext('2d')?.drawImage(frozen,0,0)
    panel.current?.scrollTo(0,0)
  },[frozen,index,result])
  function analyse(c:HTMLCanvasElement,p:Point[],fresh=false){
    setCheck(undefined)
    const values=sample(c.getContext('2d')!.getImageData(0,0,600,600).data,p)
    setShots(prev=>prev.map((s,i)=>i===index?values.map((v,k)=>!fresh&&s[k]?.locked?s[k]:v):s))
    setError('');setPicked(-1);setInvalidGrid(false)
  }
  function align(c:HTMLCanvasElement,fresh=false){
    const data=c.getContext('2d')!.getImageData(0,0,600,600).data
    let p=fitGrid(data)
    try{analyse(c,p,fresh)}catch{p=guide;analyse(c,p,fresh)}
    setPoints(prev=>prev.map((v,i)=>i===index?p:v))
    setAdjust(false)
  }
  function freeze(c:HTMLCanvasElement,isDemo=false){
    stop()
    setFrames(prev=>prev.map((v,i)=>i===index?c:v))
    setDemo(isDemo)
    align(c,true)
  }
  function grab(source:HTMLVideoElement|ImageBitmap){
    const w='videoWidth' in source?source.videoWidth:source.width,h='videoHeight' in source?source.videoHeight:source.height
    const n=Math.min(w,h)
    if(!n)throw Error('等待相机画面')
    const c=document.createElement('canvas');c.width=c.height=600
    c.getContext('2d')!.drawImage(source,(w-n)/2,(h-n)/2,n,n,0,0,600,600)
    return c
  }
  async function start(front=false){
    stop();setError('')
    if(!window.isSecureContext||!navigator.mediaDevices?.getUserMedia){
      setError('当前页面无法调用相机。可在本机或 HTTPS 打开，也可以导入照片或继续看图。');return
    }
    const ticket=token.current
    setBusy(true)
    try{
      const s=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:front?'user':'environment'},width:{ideal:1280}},audio:false})
      if(ticket!==token.current){s.getTracks().forEach(t=>t.stop());return}
      stream.current=s
      s.getVideoTracks()[0].onended=()=>{if(ticket===token.current){stop();setError('相机已断开，当前任务仍保留。')}}
      video.current!.srcObject=s;await video.current!.play()
      if(ticket===token.current){setActive(true);setBusy(false)}
    }catch(e){
      if(ticket!==token.current)return
      stop()
      setError('相机不可用或未授权。可导入照片，或关闭此窗口继续看图。')
    }
  }
  useEffect(()=>{
    if(!auto||!active)return
    let last='',count=0
    const timer=setInterval(()=>{
      try{
        const c=grab(video.current!),data=c.getContext('2d')!.getImageData(0,0,600,600).data
        const v=sample(data,fitGrid(data))
        const key=read(v).join('')
        if(local){
          if(v[1].weak||v[10].weak||!['白红','红白'].includes(key[1]+key[10])){count=0;return}
        }else{
          if(v.some(x=>x.weak)||new Set(centers(read(v))).size<3){count=0;return}
          snapshot(solved,centers(read(v)))
          if(index&&centers(read(v)).some(f=>!target.includes(f))){count=0;return}
        }
        count=key===last?count+1:1;last=key
        if(count>=5)freeze(c)
      }catch{count=0}
    },240)
    return ()=>clearInterval(timer)
  },[auto,active,index])
  function reset(all=false){
    setCheck(undefined)
    stop();setResult(undefined);setError('');setPicked(-1);setDemo(false);setAdjust(false);setInvalidGrid(false)
    if(all)setIndex(0)
    setFrames(frames.map((v,i)=>all||i===index?null:v))
    setShots(shots.map((v,i)=>all||i===index?[]:v))
    setPoints(points.map((v,i)=>all||i===index?guide:v))
  }
  function next(pair=shots,recheck=false){
    setCheck(undefined)
    try{
      const curr=read(shot)
      if(local){
        if(!['白红','红白'].includes(curr[1]+curr[10]))throw Error('上前这枚棱没有同时读到白和红，请确认拿法并点格修正。')
        local(curr[1]==='白');return
      }
      snapshot(solved,centers(curr))
      if(index===0&&!recheck){
        setIndex(1);setPicked(-1);setError('');setAdjust(false)
        if(demo&&!frames[1]){
          const c=mock(true)
          setFrames([frozen,c]);setShots([shot,sample(c.getContext('2d')!.getImageData(0,0,600,600).data,guide)])
        }
      }else setResult(reviewPair(pair))
    }catch(e){
      if(e instanceof CheckSticker){
        setIndex(e.j);setPicked(e.i);setCheck(e);setAdjust(false);setError('')
        return
      }
      const message=(e as Error).message
      const all=pair.flat()
      const excess=palette.filter(c=>all.filter(v=>v.color===c).length>9)
      const missing=palette.filter(c=>all.filter(v=>v.color===c).length<9)
      const hint=all.length===54&&excess.length&&new Set(shots.flatMap(s=>centers(read(s)))).size===6?
        '先看'+excess.join('、')+'色里有没有误读的'+missing.join('、')+'色。':''
      setError(message+' '+hint)
    }
  }
  const [front,setFront]=useState(false)
  return <div className="vveil" ref={panel} onClick={e=>{if(e.target===e.currentTarget)close()}}>
    <div className="vscanner" role="dialog" aria-modal="true" aria-label="拍摄识别">
    <div className="vline"><b><ScanLine/> {local?'局部确认':result?'重建结果':'双角识别 · '+(index+1)+' / 2'}</b>
      <button onClick={close} aria-label="关闭相机"><X/></button></div>
    {result?<div className="vresult">
      <h2>{demo?'模拟图已还原为三维状态':'已通过三阶合法性检查'}</h2>
      <p>把实物拿回红中心朝下、白中心朝左、蓝中心朝前。拖动核对几处贴纸，合法性检查不能排除所有误读。</p>
      {!!result.changes.length&&<div className="vtip">根据中心色和整方校验，建议修正 {result.changes.length} 格。请核对后再使用。
        <div>{result.changes.map(({j,i,from,to})=><button key={j+'-'+i} onClick={()=>{
          setIndex(j);setResult(undefined);setPicked(i);setAdjust(false)
        }}>第 {j+1} 张 · {['上','左','右'][Math.floor(i/9)]}面 {from} → {to}</button>)}</div>
      </div>}
      <CubeView cube={result.cube} progress={0} camera={cam} onCamera={setCam} scheme={standard} targets={[]} aids={{focus:false,trail:false,labels:false,xray:false}}/>
      <ViewBar camera={cam} setCamera={setCam}><ResetView reset={()=>setCam([-34,27])}/></ViewBar>
      <button className="vmain" onClick={()=>accept(result.cube,cam)}><Check/>用这颗魔方学习</button>
      <button onClick={()=>setResult(undefined)}>返回修正</button>
    </div>:<div className="vscanGrid">
    <div className="vframe">
      <video playsInline muted ref={video} hidden={!!frozen}/>
      <canvas ref={canvas} width="600" height="600" hidden={!frozen}/>
      <svg viewBox="0 0 600 600" onPointerMove={e=>{
        if(drag.current<0||!frozen)return
        const r=e.currentTarget.getBoundingClientRect()
        const clamp=(v:number)=>Math.max(2,Math.min(598,v))
        const pos:Point=[clamp((e.clientX-r.left)*600/r.width),clamp((e.clientY-r.top)*600/r.height)]
        const p=pts.map((v,i)=>drag.current===i?pos:v)
        setPoints(points.map((v,i)=>i===index?p:v))
        try{analyse(frozen,p)}catch{setError('请把圆点拖到清晰的三个面上。');setInvalidGrid(true)}
      }} onPointerUp={()=>drag.current=-1} onPointerCancel={()=>drag.current=-1}>
        {ids.map(i=>{
          const poly=tiles(pts,i,.02),focus=local&&(i===1||i===10)
          return <polygon key={i} points={poly.flat().every(Number.isFinite)?poly.join(' '):''}
            stroke={picked===i?'#fd5':focus?'#5ff5c4':'white'} strokeWidth={focus||picked===i?6:1.4}
            fill={frozen||active?'transparent':i%9===4&&index?colors[standard[target[Math.floor(i/9)]]]:'#ffffff12'}
            onClick={()=>!adjust&&shot.length&&(!local||focus)&&setPicked(i)}/>
        })}
        {frozen&&!adjust&&shot.map((v,i)=>{
          if((local&&i!==1&&i!==10)||picked===i)return null
          const [x,y]=grid(pts,Math.floor(i/9),(i%3+.5)/3,(Math.floor(i%9/3)+.5)/3)
          return <circle key={i} className="vreading" cx={x} cy={y} r="10" fill={colors[v.color]} pointerEvents="none"
            stroke={picked===i?'#ffdf31':'#152d30'} strokeWidth={picked===i?6:2} strokeDasharray={v.weak?'4 3':undefined}/>
        })}
        {frozen&&adjust&&pts.map(([x,y],i)=><circle key={i} cx={x} cy={y} r="14" fill="#13a68e" stroke="white" strokeWidth="3"
          onPointerDown={e=>{drag.current=i;e.currentTarget.setPointerCapture(e.pointerId)}}/>)}
      </svg>
    </div>
    <div className="vscanInfo">
      <h2>{local?'露出上前棱的两贴':check&&picked===check.i&&index===check.j?'确认黄框里的颜色':frozen?'核对三个中心色':index?'翻到对角，不转层':'把一个角对准镜头'}</h2>
      <p>{local?'保持红底白左，画面上、左、右分别展示顶面、前面和右面。只核对描边的两格。':frozen?
        centers(read(shot)).map((f,i)=>['上','左','右'][i]+'面 '+standard[f]).join('　'):index?
        '整颗翻转。画面上、左、右建议依次是 '+target.map(f=>standard[f]).join('、')+' 中心。':
        '从任意角开始，露出上、左、右三个完整面。三面交点对准中心，手指避开贴纸。'}</p>
      {index===1&&(!frozen||demo)&&!check&&<FlipDemo triple={centers(read(shots[0]))}/>}
      {frozen?<><small>{demo?'模拟图 · ':''}{adjust?'拖动绿色圆点微调网格。手动改过的颜色会保留。':'小圆点是读到的颜色。对准贴纸就能继续，颜色不对可直接点照片。'}</small>
        <div className="vline">
          <button disabled={invalidGrid} onClick={()=>{setAdjust(!adjust);setPicked(-1)}}>{adjust?'完成微调':'网格没对齐'}</button>
          {adjust&&<button onClick={()=>align(frozen)}>重新自动对齐</button>}
        </div>
        {!invalidGrid&&shot.length>0&&<>
          {local?<div className="vlocal">{[1,10].map((i,j)=><button key={i} className="voutline" onClick={()=>setPicked(i)}>
            <i style={{background:colors[shot[i].color]}}/>{j?'朝前':'朝上'} · {shot[i].color}{shot[i].weak?'？':''}</button>)}</div>:
          <details key={index}><summary>逐格查看颜色{weak?' · '+weak+' 格待核对':''}</summary>
          <div className="vgrids">{['上','左','右'].map((label,j)=><div key={j}><small>{label}面</small><div>
            {shot.slice(j*9,j*9+9).map((_,k)=>{
              const i=j*9+(j===0?8-k:j===1?k+2-2*(k%3):k),v=shot[i]
              return <button key={i} aria-label={label+(k+1)+v.color}
              className={i===picked?'picked':v.weak?'weak':''} onClick={()=>setPicked(i)} style={{background:colors[v.color]}}>{v.color}</button>})}
          </div></div>)}</div></details>}
          {check&&picked===check.i&&index===check.j&&<p role="status" className="vtip">{check.message}</p>}
          {picked!==-1?<div className="vpalette">{palette.map(c=><button key={c} style={{background:colors[c]}} onClick={()=>{
            const pair=shots.map((s,j)=>j===index?s.map((v,i)=>i===picked?{...v,color:c,weak:false,locked:true}:v):s)
            setShots(pair)
            setPicked(-1);setError('')
            if(check&&picked===check.i&&index===check.j)next(pair,true)
            else setCheck(undefined)
          }}>{c}</button>)}</div>:weak&&!local?<small>虚线圈的颜色可能有误，确认中心色后可继续整方校验。</small>:null}
          <button className="vmain" onClick={()=>next()}>{local?'确认两贴':index?'检查并重建魔方':'确认第一张，翻到对角'}</button>
        </>}
        <div className="vline"><button onClick={()=>reset(demo||!index)}><RefreshCw/>{demo?'退出模拟':'重拍'}</button>
          {index===1&&!invalidGrid&&<button onClick={()=>{stop();setIndex(0);setPicked(-1);setAdjust(false);setError('')}}>修改第一张</button>}</div>
      </>:<>
        {active?<><button className="vmain" onClick={()=>{try{freeze(grab(video.current!))}catch{setError('等待相机画面')}}}><Camera/>拍摄并读色</button>
          <label><input type="checkbox" checked={auto} onChange={e=>setAuto(e.target.checked)}/> 颜色稳定约一秒后自动拍摄</label>
          <button onClick={()=>{setFront(!front);start(!front)}}>切换前后镜头</button></>:
          <button className="vmain" onClick={()=>busy?stop():start(front)}><Camera/>{busy?'等待授权 · 取消':'打开摄像头'}</button>}
        <label className="vfile"><ImagePlus/>导入照片<input type="file" accept="image/*" hidden onChange={async e=>{
          const file=e.target.files?.[0];e.target.value=''
          if(!file)return
          stop();const id=token.current
          try{const img=await createImageBitmap(file,{imageOrientation:'from-image'})
            if(token.current===id)freeze(grab(img));img.close()
          }catch{setError('无法读取这张图片，请换用 PNG 或 JPEG。')}
        }}/></label>
        {!index&&!local&&<button onClick={()=>freeze(mock(false),true)}>用模拟照片试一遍</button>}
        {!!index&&<button onClick={()=>{stop();setIndex(0);setError('')}}>返回第一张</button>}
        <small>照片居中裁成正方形，仅在本页处理。请使用未镜像的照片。</small>
      </>}
      {error&&<p className="verror" role="alert">{error}</p>}
      <button onClick={close}>不用相机，继续看图</button>
    </div></div>}
    </div>
  </div>
}
