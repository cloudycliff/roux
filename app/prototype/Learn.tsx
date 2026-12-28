// Public trial of the physical lesson. Layout comparison via ?variant=A|B|C.
import {useEffect,useMemo,useState} from 'react'
import {createRoot} from 'react-dom/client'
import {ArrowLeft,ArrowRight,Camera as Lens,Check,ChevronLeft,ChevronRight,Hand,Pause,Play,RotateCcw,ScanLine,StepForward,Undo2} from 'lucide-react'
import {CubeView,type Camera} from '../CubeView'
import {apply,at,colors,complete,direction,faceOf,find,solved,standard,timeline,type Cube,type Face,type Move} from '../cube'
import {fromEnd} from '../beginner'
import {observation,optionsFor} from '../bridgeLookup'
import {seq} from '../course'
import {usePlayer} from '../player'
import {describeMove,inverseMove} from '../setup'
import {Scanner} from './Scanner'
import {example,locationMoves,plan,targets,type Side,type Beat} from './bridgePlan'
import '../style.css'
import './prototype.css'

const aids={focus:true,labels:false,xray:false,trail:true}
const home:Camera=[-38,30]
function build(key:string,task:'ld'|'lf'='ld'){
  return apply(solved,fromEnd(optionsFor(task).get(key)!.flat()))
}
const initial=build('UF:U')
const standardEdge=build('UF:F')
const cross=build('DF:D/LUF:U','lf')
const aligned=build('DF:F/LUF:U','lf')
const buttons=['顶面','正面','右面','后面','左面','底面']
const pose:Camera[]=[[0,82],[0,0],[90,0],[180,0],[-90,0],[0,-82]]
const layers=[
 ['顶层','沿最上面一圈找','顶层转动，把它带到靠自己的中间。'],
 ['腰部','四个竖直的棱位','转动它所在的一侧，先把它抬到顶层。'],
 ['底层','抬起来，看底面四边','左右的棱转侧面半圈。下前向上卷中层，下后转中层半圈。']
]
type Step='find'|'pick'|'lift'|'read'|'flip'|'finish'|'done'|'pair'|'try'|'retry'|'paired'
type State={step:Step,cube:Cube,full:boolean,layer?:number,bridge?:Side,edge?:string,beats?:Beat[],cursor?:number,graduated?:boolean}
const start:State={step:'find',cube:initial,full:false}
function info({step,cube,full,layer}:State){
  const front=observation(find(cube,'LD')).split(':')[0]
  const path=locationMoves[front]
  const whiteUp=faceOf(find(cube,'LD').stickers.L!)==='U'
  const wrong=faceOf(find(cube,'LF').stickers.L!)==='D'
  const book:Record<Step,[string,string,string,string]> = {
    find:['先给左桥搭个支点','找到同时有白色和红色的双色块。它在哪一层？','把白红棱放在白中心下方，前后各补一对角棱，就搭成了左桥。',''],
    pick:['点出白红棱的白贴','拖动图找到和实物相同的位置，点白色那一格。','知道白贴在哪一面，就能推算怎样把这枚棱带到上前。',''],
    lift:['把白红棱带到上前','跟着白红棱，把它带到顶层靠你的中间。先不管红贴朝哪里。','把不同的起点变成同一个位置，接下来只需判断红贴朝上还是朝前。',path],
    read:['红色贴纸朝哪里？','看顶面靠你的中格，和正面最上排的中格。只比这两格。','红朝上时，顶层往左拨就能把白贴送到左面。红朝前时，直接拨会把红贴送到左面。',''],
    flip:['原位翻色，让红贴朝上','先让中列往上卷，把白红棱带到上后。再转顶层半圈，回到上前。','这时白贴朝前，下一步向左拨就能和白中心相接。',"M' U2"],
    finish:['接上白中心','顶层前排向左拨，让两张白贴连起来。再转左层半圈，把这一枚送到底下。','两张白贴已经在同一侧。转左层时白贴仍朝左，红贴会从顶面转到底面。','U L2'],
    done:['第一枚棱归位了','白中心下方是白贴，同一块的底面是红贴。其他块还可以是乱的。','有了这枚棱，就可以分别在它的前后补上一对角棱。',''],
    pair:['两块挨着就算配好吗？','这是一道独立对照练习。角在左前上，红贴朝左。白蓝棱在下前，选一种摆法，预测提起后会怎样。','白贴要朝同一面，两张蓝贴也要朝同一面。先看棱的白贴在哪里。',''],
    try:['提起来，看两组颜色','把中层往上卷一次。看角和棱的两张白贴，再看两张蓝贴。','角的白贴朝上。棱的白贴要是朝前，提起后刚好朝上。',"M'"],
    retry:['退回，再换个位置相遇','退回刚才提棱的一手。顶层转半圈让角去后面，再用中层半圈把棱送到上后。','角的红贴已经朝侧，只是两种共享色交叉。让角去对面，再用另一种方式提棱。','M U2 M2'],
    paired:['两种颜色都对齐了','转动视角核对。两白同向、两蓝同向，这才是配好的一对。','再遇到错配，先检查底色朝向和两块的位置，别盲目反复转顶。','']
  }
  return {data:book[step],whiteUp,wrong,layer}
}
function Diagram({cube,targets,angle=home}:{cube:Cube,targets:string[],angle?:Camera}){
  return <CubeView small cube={cube} scheme={standard} targets={targets} selected={targets.filter(t=>t.length>1)} aids={aids} camera={angle} progress={0}/>
}
function LayerIcon({n}:{n:number}){
  return <svg viewBox="0 0 62 55" width="54" aria-hidden="true">{[0,1,2].map(i=><g key={i} transform={'translate(0,'+i*10+')'} stroke="#fff" strokeWidth="1.5">
    <path d="M5 14L30 24L56 14V24L30 34L5 24Z" fill={i===n?'#129c87':'#c5d8d6'}/>
    <path d="M30 24L56 14V24L30 34Z" fill={i===n?'#006558':'#9ab7b6'}/>
    {!i&&<path d="M5 14L30 4L56 14L30 24Z" fill={n===0?'#68d7bc':'#dfebe9'}/>}
  </g>)}</svg>
}
function Lesson({state,go,back,reset,scan,variant,paused,camera,setCamera,show,setShow}:{state:State,go:(s:State)=>void,back:()=>void,reset:()=>void,scan:(local:boolean)=>void,variant:string,paused:boolean,camera:Camera,setCamera:(c:Camera)=>void,show:boolean,setShow:(v:boolean)=>void}){
  const {step,full,layer,bridge,edge,beats,cursor=0,graduated}=state
  const beat=beats?.[cursor],locating=!!bridge&&!beat&&!graduated
  const cube=beat?.cube??state.cube
  const {data,whiteUp,wrong}=info(state)
  const col=bridge==='lf'?'蓝':'绿'
  const ids=bridge?targets(bridge):[]
  const [title,body,why,notation]=graduated?['你搭好了第一座桥','把魔方换个角度，指一指支点和前后两对。换个打乱，试试只看目标，自己构建标态。','中间一列还没有拼好，正好留给右桥和最后六棱使用。','']:
    beat?[beat.title,beat.body,beat.why,'']:locating?[
      '找到白'+col+(edge?'红角':'棱'),
      '拖动图或切换视角，点出手中'+(edge?'这枚三色角':'这枚双色棱')+'的白色贴纸。先别转层。'+(bridge==='lb'?'保留左前四格。':'保留白红棱。'),
      '白和'+col+'是这两块共有的颜色。各自的两贴都朝同一方向，就可以把它们一起送入。','']:data
  const moves=useMemo(()=>beat?.moves??seq(notation),[beat,notation])
  const frames=useMemo(()=>timeline(cube,moves),[cube,moves]),end=frames.at(-1)!
  const p=usePlayer(moves,550)
  useEffect(()=>{if(paused)p.pause()},[paused])
  const picking=step==='pick'||locating,pair=['pair','try','retry','paired'].includes(step)
  const [error,warn]=useState('')
  const [choice,setChoice]=useState<string>()
  const [help,setHelp]=useState(false)
  const target=graduated?['L','LD','LF','LDF','LB','LDB']:beat?.focus??(locating?edge||choice?ids.slice(0,edge&&choice?2:1):['L','R','F','B','U','D']:pair?['LF','LDF']:step==='done'?['L','LD']:['LD'])
  function launch(side:Side,c:Cube,known:boolean){
    go({step:'done',cube:c,bridge:side,full:known,beats:known?plan(side,c):undefined})
  }
  const recommended=():Camera=>{
    if(graduated||beat?.phase===4)return [bridge==='lf'?-45:-132,-28]
    if(locating)return bridge==='lf'?home:[-140,32]
    if(beat){
      const [x,y,z]=find(cube,beat.phase===2||beat.phase===1&&beat.focus.length>1?ids[1]:beat.focus[0]).p
      return [Math.atan2(x,z)*180/Math.PI,y*32]
    }
    if(step==='done')return [-45,-34]
    if(step==='paired'&&find(cube,'LF').p[2]<0)return [140,38]
    if(picking)return layer===2?[-32,-57]:layer===1?[-42,15]:home
    if(step==='lift'){
      const [x,y,z]=find(cube,'LD').p
      return [Math.atan2(x,z)*180/Math.PI,y*40]
    }
    return step==='pair'||step==='try'?[-29,9]:home
  }
  useEffect(()=>{document.querySelector('.vapp')?.scrollTo(0,0)},[])
  const done=p.time===p.end
  const action=moves[Math.floor(p.time)]
  const scene=at(frames,moves,p.time)
  const next=(step:Step,c=cube,keep=full)=>go({step,cube:c,full:keep})
  const pick=(id:string,f:Face)=>{
    if(bridge){
      if(id.length!==(edge?3:2)){warn(edge?'要找三种颜色在一起的角块。':'要找只有两种颜色的棱块。');return}
      const value=id+':'+f
      if(!example(bridge,edge?[edge,value]:[value])){
        warn('这格应当被已做好的块占用。请先核对'+(bridge==='lf'?'白红棱。':'白红棱和左前四格。'))
        setChoice(undefined);return
      }
      warn('');setChoice(value);return
    }
    if(id.length!==2){warn('这是'+(id.length===1?'中心':'角块')+'。沿着缝找只有两贴的棱。');return}
    const height=id.includes('U')?0:id.includes('D')?2:1
    warn(layer!==undefined&&height!==layer?'你点的是'+layers[height][0]+'的棱。可以重新点，也可以按这次选择继续。':'')
    setChoice(id+':'+f)
  }
  const selected=bridge&&locating?example(bridge,[edge,choice].filter((s):s is string=>!!s)):choice?build(choice):null
  const mainCube=picking?selected??solved:scene.cube
  const progress=bridge?['找块','摆位','配对','入槽','核对']:pair?['看摆位','试配','纠错','确认']:['找棱','到上前','辨朝向','归位']
  const stage=bridge?graduated?4:beat?.phase??0:pair?['pair','try','retry','paired'].indexOf(step):step==='find'?0:picking||step==='lift'?1:step==='read'||step==='flip'?2:3
  const depth=bridge==='lf'?'前':'后'
  const goal=beat?.end??(bridge?solved:pair?step==='pair'?apply(aligned,seq("M'")):end:step==='lift'?end:step==='find'||stage===3?solved:standardEdge)
  const goalText=bridge?locating?'把白'+col+'对送入左'+depth:
    stage===1?target.length===1?'棱在下前，顶层可以单独转':'角在顶层，红朝'+direction(goal,ids[1],'D')+'。棱还在下前':
    beat?.question?'比两组贴纸，判断同向还是交叉':
    stage===2?'两白同向，两'+col+'同向':
    stage===3&&!complete(goal,ids[0])?'棱在上'+depth+'，角的红贴朝'+direction(goal,ids[1],'D'):
    bridge==='lf'?'左前四格白，前沿蓝，底沿红':'左侧下两排白，前蓝后绿，底沿红':
    pair?step==='try'?'检查白和蓝是否分别同向':'白与白、蓝与蓝分别同向':
    step==='lift'?'到上前，红贴朝上或朝前都行':step==='find'||stage===3?'白中心下方，白朝左、红朝下':'上前位置，红朝上、白朝前'
  const goalTargets=bridge?stage===4?target:stage===1&&target.length===1?target:ids:pair?target:step==='find'||stage===3?['L','LD']:['LD']
  function lookAtGoal():Camera{
    if(!bridge&&!pair)return step==='find'||stage===3?[-45,-34]:home
    if(bridge&&stage===1&&target.length===1)return [-22,-40]
    const [x,y,z]=find(goal,bridge?ids[1]:'LDF').p
    return [Math.atan2(x,z)*180/Math.PI,y*34]
  }
  const goalCard=<div className="vgoal"><Diagram cube={goal} targets={goalTargets} angle={camera}/>
    <div><small>{moves.length?'这组做完后':'要认出的形态'} · 同一视角</small><strong>{goalText}</strong></div>
    <button onClick={()=>setCamera(lookAtGoal())}>看落点</button></div>
  const viewer=<div className="vvisual">
    <div className="vline"><span>{picking?'在图上点白贴':pair?'对照练习':full?'实物推算 · 待核对':'局部示意 · 灰块可忽略'}</span>
      <div className="vline"><button onClick={()=>setCamera(recommended())}>看起点</button>
      <button onClick={()=>setCamera(home)}><RotateCcw/>回正</button></div></div>
    <div className={'vmodel'+(picking&&!selected?' selecting':'')}>
      <CubeView {...scene} cube={mainCube} small camera={camera} onCamera={setCamera} scheme={standard}
        selected={picking&&!selected?undefined:target.filter(t=>t.length>1)}
        aids={{...aids,focus:!full||!show}} targets={picking&&!selected?['L','D','F','R','B','U']:target}
        onPick={picking?(id,f)=>{
          const q=find(mainCube,id)
          const slot=observationSafe(q)
          pick(slot,f)
        }:undefined}/>
    </div>
    <div className="vangles">{buttons.map((b,i)=><button key={b} onClick={()=>setCamera(pose[i])}>{b}</button>)}</div>
    <small>{picking?'点错可重选，按上方按钮切换视角':'拖动魔方换视角，不会转动实物'}{full&&<button onClick={()=>setShow(!show)}>{show?'只看目标':'显示整方'}</button>}</small>
    {!!moves.length&&<div className="vplayer">
      <div className="vline"><button aria-label="退一手" disabled={!p.time} onClick={()=>p.step(-1)}><Undo2/></button>
        <button className="vmain" onClick={()=>p.playing?p.pause():p.play()}>{p.playing?<Pause/>:<Play/>}{p.playing?'暂停':done?'重播':'播放示范'}</button>
        <button aria-label="下一手" disabled={done} onClick={()=>p.step(1)}><StepForward/></button></div>
      <div>{moves.map((m,i)=><button key={i} onClick={()=>p.one(i)} aria-current={Math.floor(p.time)===i}>{m}</button>)}</div>
      <small>{action?describeMove(action):'已播完 · 请核对实物'}</small>
    </div>}
  </div>
  const prompt=<div className="vquestion"><small>{bridge==='lb'?'03　左后配对':bridge?'02　左前配对':pair?'专项　错配对照':'01　放好左底棱'}　/　{progress[stage]}{beat&&' · '+(cursor+1)+' / '+beats!.length}</small>
    <h1>{title}</h1><p className="vwhy">{why}</p><p>{body}</p></div>
  const answers=<div className="voptions">
    {step==='find'&&<>
      {layers.map(([label,desc],i)=><button key={i} className="vlayer" onClick={()=>go({...start,step:'pick',layer:i})}>
        <LayerIcon n={i}/><span><strong>{label}</strong><small>{desc}</small></span><ChevronRight/></button>)}
      <button onClick={()=>next('read')}>已在上前，直接看朝向 <ArrowRight/></button>
      <button onClick={()=>next('done',solved,false)}>已在左下，白朝左、红朝下</button>
    </>}
    {picking&&!bridge&&<>
      <p>{choice?'看看亮起的白红两贴，和手中的位置、方向一致吗？':layers[layer??0][2]}</p>
      <button className="vmain" disabled={!selected} onClick={()=>selected&&next(complete(selected,'LD')?'done':choice!.startsWith('UF')?'read':'lift',selected,false)}>{selected?'两贴一致，继续':'先点图中的白贴'}</button>
      <button onClick={()=>next('read',initial,false)}>我已自己调到上前</button>
    </>}
    {step==='read'&&<>
      <div className="vduo">{[standardEdge,initial].map((c,i)=><button key={i} onClick={()=>{
        const same=whiteUp===!!i
        next(i?'flip':'finish',same?cube:c,full&&same)
      }}><Diagram cube={c} targets={['LD']}/>{i?'白朝上':'红朝上'}</button>)}</div>
      <button onClick={()=>scan(true)}><ScanLine/>拍一下上前棱</button>
    </>}
    {step==='pair'&&<div className="vduo">{[cross,aligned].map((c,i)=><button key={i} onClick={()=>next('try',c,false)}>
      <Diagram cube={c} targets={target} angle={[-26,-31]}/>{i?'棱白朝前':'棱白朝下'}</button>)}</div>}
    {step==='try'&&<>
      <p>提起之后，配好了吗？</p>
      {['两色都对齐了','白蓝交叉了'].map((label,i)=><button className="voutline" key={i} onClick={()=>{
        if(!done){warn('先播放或逐手走完，再观察亮起的两块。');return}
        if(!!i!==wrong){warn('再看上面两贴。它们同色吗？换到正面再比一次。');return}
        next(wrong?'retry':'paired',end,false)
      }}>{label}</button>)}
    </>}
    {['lift','flip','finish','retry'].includes(step)&&<>
      <button className="vmain" onClick={()=>next(step==='lift'?'read':step==='flip'?'finish':step==='retry'?'paired':'done',end)}>
        <Check/>{step==='lift'?'已到上前，检查朝向':step==='flip'?'已红朝上，继续':step==='retry'?'已看到两色对齐':'已核对，查看完成图'}</button>
      <small>按实物进度确认。退一手只影响动画。</small>
    </>}
    {step==='done'&&!bridge&&<>
      <button className="vmain" onClick={()=>launch('lf',cube,full)}>继续做白蓝这一对 <ArrowRight/></button>
      <button onClick={()=>next('pair',cross,false)}>先练一次错配纠正</button>
    </>}
    {bridge&&locating&&<>
      {choice&&<p>看亮起的{edge?'三色角和双色棱':'双色棱'}，与手里一致吗？点别的贴纸可重选。</p>}
      <button className="vmain" disabled={!choice} onClick={()=>{
        if(!edge)go({...state,edge:choice,cube:selected!})
        else go({...state,edge:undefined,cube:selected!,beats:plan(bridge,selected!)})
      }}>{choice?edge?'两块一致，看怎样配对':'棱已找到，继续找角':'请点图中的白贴'}</button>
      {!edge&&<button onClick={()=>go({...state,cube:solved,beats:plan(bridge,solved)})}>这一对已经入槽，直接核对</button>}
    </>}
    {beat&&bridge&&<>
      {beat.question?<>
        <p>提起来以后，白贴和{col}贴分别同向吗？</p>
        {(['match','cross'] as const).map(answer=><button key={answer} className="voutline" onClick={()=>{
          if(answer!==beat.question){warn('和图上推算的结果不同。先检查两组贴纸，再看实物是否与示范的起点一致。若不同，请按当前实物重新定位。');setHelp(true);return}
          go({...state,cursor:cursor+1})
        }}>{answer==='match'?'两种颜色都对齐了':'白'+col+'交叉了'}</button>)}
      </>:<button className="vmain" onClick={()=>{
        if(beat.phase<4)go({...state,cursor:cursor+1})
        else if(bridge==='lf')launch('lb',end,full)
        else go({step:'done',cube:end,full,bridge,graduated:true})
      }}><Check/>{beat.aim}</button>}
      {moves.length>0&&<small>以实物为准。整组做完再核对，灰块不用相同。</small>}
    </>}
    {graduated&&<>
      <button className="vmain" onClick={reset}>换一颗乱方，再搭一次</button>
      {location.protocol!=='file:'&&<><a className="vcontinue" href="/#learn/solo">进入原站实物自检，继续搭右桥 <ArrowRight/></a>
        <small>在“当前目标”选“保住左桥，放右底棱”。原站使用自己的学习进度，不会接收照片和这颗魔方的状态。</small></>}
    </>}
    {(step==='paired'||(step==='done'&&!bridge))&&<button className="voutline" onClick={reset}>换一颗乱方，重新观察</button>}
    {error&&<p className="verror" role="alert">{error}</p>}
    <div className="vline vhelp"><small>{bridge&&!graduated?(bridge==='lf'?'保住白红棱，搭好左前四格':'保住左前四格，补齐左后'):pair?'观察两种颜色':'红底 · 白左 · 蓝前'}</small>
      <button onClick={()=>{p.pause();setHelp(!help)}}><Hand/>对不上</button></div>
    {help&&<div className="vtip"><p>{bridge?'先核对白红棱和前面做好的部分。只要它们还好，就能从现在的位置接着做。':step==='find'?'沿着白色贴纸找双色棱，看看同一块另一面有没有红色。':pair?'这道题只练两种预设摆位。先核对角的红贴是否朝左，棱是否在下前。':'若只有灰块不同，可以继续。若目标不对，按实物重新定位，不用退回整颗魔方。'}</p>
      {Number.isInteger(p.time)&&p.time>0&&<p>仅当实物刚做了 {moves[p.time-1]}，要退回这一手才做 {inverseMove(moves[p.time-1])}。</p>}
      {bridge&&<><button onClick={()=>launch(bridge,solved,false)}>按实物重新找白{col}对</button>
        {bridge==='lb'&&<button onClick={()=>launch('lf',solved,false)}>左前散了，回白蓝对</button>}</>}
      <button onClick={()=>pair?next('pair',cross,false):go({...start,step:'pick'})}>{bridge?'先修白红棱':pair?'重新选摆位':'按实物重新点白贴'}</button>
    </div>}
  </div>
  return <main className={'vlesson mode'+variant}>
    <div className="vline vprogress"><button onClick={back} disabled={step==='find'}><ArrowLeft/>上一步</button>
      <div>{progress.map((s,i)=><span key={s} className={i===stage?'active':i<stage?'past':''}>{i<stage?<Check/>:i+1} {s}</span>)}</div>
      <button onClick={reset}>重新开始</button></div>
    <div className="vwork">{variant==='B'?<>{prompt}{viewer}{answers}{goalCard}</>:variant==='C'?<>{prompt}{answers}{viewer}{goalCard}</>:<>{viewer}{prompt}{answers}{goalCard}</>}</div>
  </main>
}
function observationSafe(q:Cube[number]){
  return solved.find(v=>v.p.every((n,i)=>n===q.p[i]))!.id
}
const variants=['A','B','C']
function Prototype(){
  const [stack,setStack]=useState([start])
  const [camera,setCamera]=useState<Camera>(home)
  const [show,setShow]=useState(false)
  const [mode,setMode]=useState<''|'full'|'local'>(new URLSearchParams(location.search).has('scan')?'full':'')
  const [variant,setVariant]=useState(Math.max(0,variants.indexOf(new URLSearchParams(location.search).get('variant')||'A')))
  const state=stack.at(-1)!
  const go=(s:State)=>setStack([...stack,s])
  function change(d:number){
    const v=(variant+d+3)%3,url=new URL(location.href)
    url.searchParams.set('variant',variants[v]);history.replaceState(null,'',url);setVariant(v)
  }
  useEffect(()=>{
    function keys(e:KeyboardEvent){
      if(mode||(e.target as HTMLElement)?.closest('input,textarea,select,[contenteditable]'))return
      if(e.key==='ArrowLeft'||e.key==='ArrowRight')change(e.key==='ArrowLeft'?-1:1)
    }
    window.addEventListener('keydown',keys);return ()=>window.removeEventListener('keydown',keys)
  })
  const compare=new URLSearchParams(location.search).has('variant')||location.protocol==='file:'
  return <div className={'vapp'+(compare?'':' trial')}>
    <div inert={!!mode}>
    <div className="vhead"><div className="vline"><a href={location.protocol==='file:'?undefined:'/'}><img src={new URL('../cube.svg',import.meta.url).href}/>桥式自习室</a><small>实物搭左桥 · 试用</small>
      <div className="vhold">{(['D','L','F'] as const).map((f,i)=><span key={f}><i style={{background:colors[standard[f]]}}/>{['红底','白左','蓝前'][i]}</span>)}</div>
      <button className="voutline" onClick={()=>setMode('full')}><Lens/>双角扫描</button></div></div>
    <Lesson key={stack.length+state.step} state={state} go={go} back={()=>setStack(stack.slice(0,-1))} reset={()=>{setCamera(home);setShow(false);setStack([start])}}
      camera={camera} setCamera={setCamera} show={show} setShow={setShow}
      scan={local=>setMode(local?'local':'full')} variant={variants[variant]} paused={!!mode}/>
    {compare&&<div className="vswitch"><button aria-label="上一种布局" onClick={()=>change(-1)}><ChevronLeft/></button>
      {variants[variant]}　{['左右对照','单步跟练','图形优先'][variant]}
      <button aria-label="下一种布局" onClick={()=>change(1)}><ChevronRight/></button></div>}
    </div>
    {mode&&<Scanner close={()=>setMode('')} accept={(cube,angle)=>{
      setCamera(angle)
      const id=observation(find(cube,'LD'))
      go({step:id==='LD:L'?'done':id.startsWith('UF')?'read':'lift',cube,full:true});setMode('')
    }} local={mode==='local'?white=>{
      const same=state.full&&white===(observation(find(state.cube,'LD'))==='UF:U')
      go({step:white?'flip':'finish',cube:same?state.cube:white?initial:standardEdge,full:same});setMode('')
    }:undefined}/>}
  </div>
}
createRoot(document.getElementById('root')!).render(<Prototype/>)
