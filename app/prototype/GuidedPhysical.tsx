import {GoalCheck} from '../GoalCheck'
import {BridgeChange,Locate} from '../BridgeDiagram'
import {ViewBar,ResetView,Transport} from '../CubeControls'
import {useEffect,useMemo,useState} from 'react'
import {ArrowLeft,ArrowRight,Camera as Lens,Check,ChevronRight,Hand,ScanLine} from 'lucide-react'
import {CubeView,home,type Camera} from '../CubeView'
import {apply,at,complete,direction,faceOf,find,solved,standard,timeline,type Cube,type Face,type Scheme} from '../cube'
import {fromEnd} from '../beginner'
import {observation,optionsFor} from '../bridgeLookup'
import {seq} from '../course'
import {usePlayer} from '../player'
import {describeMove,inverseMove} from '../setup'
import {Header} from '../controls'
import {Follow,Entry,adaptColors} from './Follow'
import {route,type Flow} from './flow'
import {Scanner} from './Scanner'
import {example,locationMoves,plan,targets,type Side,type Beat} from './bridgePlan'
import './prototype.css'

const aids={focus:true,labels:false,xray:false,trail:true}
function build(key:string,task:'ld'|'lf'='ld'){
  return apply(solved,fromEnd(optionsFor(task).get(key)!.flat()))
}
const initial=build('UF:U')
const standardEdge=build('UF:F')
const cross=build('DF:D/LUF:U','lf')
const aligned=build('DF:F/LUF:U','lf')
const layers=[
  ['顶层','沿最上面一圈找','转动顶层，把它带到靠自己的上前位置。'],
  ['腰部','四个竖直的棱位','转动它所在的一侧，先把它抬到顶层。'],
  ['底层','抬起来看底面四边','左右的棱转侧面半圈；下前向上勾中层 (M′)，下后转中层半圈 (M2)。']
]
type Step='find'|'pick'|'lift'|'read'|'flip'|'finish'|'done'|'pair'|'try'|'retry'|'paired'
type State={flow?:Flow,step:Step,cube:Cube,full:boolean,layer?:number,bridge?:Side,edge?:string,beats?:Beat[],cursor?:number,graduated?:boolean}
const start:State={step:'find',cube:initial,full:false}

function info({step,cube,layer}:State,scheme:Scheme){
  const front=observation(find(cube,'LD')).split(':')[0]
  const path=locationMoves[front]
  const leftUp=faceOf(find(cube,'LD').stickers.L!)==='U'
  const wrong=faceOf(find(cube,'LF').stickers.L!)==='D'
  const {L,D,F,B}=scheme
  const book:Record<Step,[string,string,string,string]> = {
    find:[`搭左桥 (FB)，先找${L}${D}底棱`,`沿着${L}色找一圈，找到另一面是${D}色的那条棱块。它在顶层、腰部，还是底层？`,`左桥分三步搭：先把${L}${D}底棱放到${L}中心下面，再往前补${L}${F}一对，往后补${L}${B}一对。`,''],
    pick:[`${L}${D}棱的${L}色朝哪儿？`,`把图转到和手里一样，点${L}${D}棱上${L}色的那一格。`,`棱块只有两种颜色，夹在两个角块之间。找到${L}色那一格，顺着棱看过去，另一面应该是${D}色。`,''],
    lift:[`先把${L}${D}棱带到上前`,`看顶面最靠近你的一排，中间那格就是上前位置。跟着示范把${L}${D}棱带到这里。`,`先统一位置，再看朝向。棱块到了上前，就只剩两种情况：${D}色朝上，或者${D}色朝前。`,path],
    read:[`${D}色朝上，还是朝前？`,`看上前这条棱，对照手里的魔方，选朝上的颜色。`,`想把${L}色接到左边的${L}中心，${L}色得先朝前。如果朝前的是${D}色，直接往左拨就会接反。`,''],
    flip:[`先翻棱，再接${L}中心`,`中层往前上方勾一下（M′），把棱送到顶面后排；再把顶层转半圈（U2），带回前排。`,`${L}色原本朝上，这样让棱回到上前，但把${L}、${D}两色对调朝向，这就叫翻棱。`,"M' U2"],
    finish:[`${L}色接上中心，再落到底层`,`把顶层前排向左拨一下（U），让两格${L}色连起来；左层再转半圈（L2），把棱送到${L}中心下方。`,`${D}色朝上、${L}色朝前，就是这一步要找的标准形态。${L}色先对上左面，转左层时它就始终朝左。`,'U L2'],
    done:[`${L}${D}底棱归位了吗？`,`看${L}中心下面那一格，再看看同一条棱的底面。左边${L}、底下${D}，就可以接着做${L}${F}这一对。`,`记住开头定的${D}底。转过中层 (M) 后，底面中心可能换了颜色，不用追着中心重新拿魔方。`,''],
    pair:[`藏好棱，先猜能不能配上`,`${L}${F}棱藏在下前，${L}${F}${D}角在左前上且${D}色朝左。选一种棱的朝向，试着猜一猜。`,`从前排提棱，棱上朝前的颜色会翻到顶面。角的${L}色朝上，棱的${L}色该朝哪里？`,''],
    try:[`提棱试配，先看顶面`,`中层往前上方勾一下（M′）。先看顶面挨着的两格，再看正面挨着的两格。`,`棱和角要配成一对，得${L}挨${L}、${F}挨${F}。要是${L}挨着${F}，就配反了。`,"M'"],
    retry:[`配反了，换到后排再提棱`,`先把棱藏回下前，顶层转半圈让角去后排，再把中层转半圈（M2）把棱提到角旁边。`,`角的${L}色还是朝上。换到后排，棱上原本朝下的${L}色会翻到顶面，这回就能对齐了。`,'M U2 M2'],
    paired:[`${L}挨${L}、${F}挨${F}，配好了！`,`转动视角，找出连在一起的两格${L}和两格${F}。接下来就能把它们当作一整块来移动。`,`下次遇到颜色交叉，先看角的${D}色：${D}色朝左或朝右时，都可以用“藏棱 → 换边 → 再提棱”来纠正。`,'']
  }
  return {data:book[step],leftUp,wrong,layer}
}

function Diagram({scheme,cube,targets,angle=home}:{scheme:Scheme,cube:Cube,targets:string[],angle?:Camera}){
  return <CubeView small cube={cube} scheme={scheme} targets={targets} selected={targets.filter(t=>t.length>1)} aids={aids} camera={angle} progress={0}/>
}
function LayerIcon({n}:{n:number}){
  return <svg viewBox="0 0 62 55" width="54" aria-hidden="true">{[0,1,2].map(i=><g key={i} transform={'translate(0,'+i*10+')'} stroke="#fff" strokeWidth="1.5">
    <path d="M5 14L30 24L56 14V24L30 34L5 24Z" fill={i===n?'#129c87':'#c5d8d6'}/>
    <path d="M30 24L56 14V24L30 34Z" fill={i===n?'#006558':'#9ab7b6'}/>
    {!i&&<path d="M5 14L30 4L56 14L30 24Z" fill={n===0?'#68d7bc':'#dfebe9'}/>}
  </g>)}</svg>
}
function observationSafe(q:Cube[number]){
  return solved.find(v=>v.p.every((n,i)=>n===q.p[i]))!.id
}

function GuidedLesson({scheme,state,go,back,reset,scan,paused,camera,setCamera,show,setShow}:{
  scheme:Scheme,state:State,go:(s:State)=>void,back:()=>void,reset:()=>void,
  scan:(local:boolean)=>void,paused:boolean,camera:Camera,setCamera:(c:Camera)=>void,show:boolean,setShow:(v:boolean)=>void
}){
  const {step,full,layer,bridge,edge,beats,cursor=0,graduated}=state
  const t=(s:string)=>adaptColors(s,scheme)
  const beat=beats?.[cursor],locating=!!bridge&&!beat&&!graduated
  const cube=beat?.cube??state.cube
  const {data,leftUp,wrong}=info(state,scheme)
  const col=bridge==='lf'?scheme.F:scheme.B
  const ids=bridge?targets(bridge):[]
  const {L,D,F,B}=scheme
  const [title,body,why,notation]=graduated?
    ['你搭好了左桥 (FB)！',`换一颗乱方再练一次，或直接保住左桥继续搭右桥 (SB)。`,`从${L}${D}底棱开始，前面接${L}${F}角棱对，后面接${L}${B}角棱对，左侧下两排就这样拼好了。`,'']:
    beat?[t(beat.title),t(beat.body),t(beat.why),'']:locating?[
      `找${L}${col}${edge?D+'角':'棱'}`,
      `先别转层。找到${edge?`${L}、${col}、${D}三色的角块`:`只有${L}、${col}两色的棱块`}，在图上点它的${L}色那一格。`,
      edge?`角和棱都有${L}、${col}两色；角上多出来的${D}色，等会儿用来判断怎么配对。`:
        (bridge==='lf'?`${L}${D}底棱放好了，接着搭左前。`:'保住左前四格，用同样的方法补齐左后。')+`${L}${col}棱和${L}${col}${D}角配在一起，就是一对。`,'']:data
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
  useEffect(()=>{window.scrollTo({top:0})},[])
  const done=p.time===p.end
  const action=moves[Math.floor(p.time)]
  const scene=at(frames,moves,p.time)
  const next=(step:Step,c=cube,keep=full)=>go({step,cube:c,full:keep})
  const pick=(id:string,f:Face)=>{
    if(bridge){
      if(id.length!==(edge?3:2)){warn(edge?'要找三种颜色在一起的角块。':'要找只有两种颜色的棱块。');return}
      const value=id+':'+f
      if(!example(bridge,edge?[edge,value]:[value])){
        warn(`这格应当被已做好的块占用，请先核对${bridge==='lf'?`${L}${D}底棱`:`${L}${D}底棱和左前四格`}。`)
        setChoice(undefined);return
      }
      warn('');setChoice(value);return
    }
    if(id.length!==2){warn('这是'+(id.length===1?'中心块':'角块')+'，沿着缝找只有两张贴纸的棱块。');return}
    const height=id.includes('U')?0:id.includes('D')?2:1
    warn(layer!==undefined&&height!==layer?'你点的是'+layers[height][0]+'的棱，可以重新点，也可以按这次选择继续。':'')
    setChoice(id+':'+f)
  }
  const selected=bridge&&locating?example(bridge,[edge,choice].filter((s):s is string=>!!s)):choice?build(choice):null
  const mainCube=picking?selected??solved:scene.cube
  const progress=bridge?['找块','藏棱','调角','试配','入槽','核对']:pair?['藏棱','试配','换边','核对']:['找棱','到上前','辨朝向','归位']
  const stage=bridge?graduated?4:beat?.phase??0:pair?['pair','try','retry','paired'].indexOf(step):step==='find'?0:picking||step==='lift'?1:step==='read'||step==='flip'?2:3
  const navStep=bridge&&stage>0?(stage===1&&target.length===1?1:stage+1):stage
  const cues=(beat?.cues?.map(t))??(step==='retry'?['藏棱，退回下前','转顶，让角换边','提棱，再比两色']:
    step==='flip'?[`翻棱，${D}色转到上面`,'转顶，回到上前']:step==='finish'?[`接上${L}中心`,'底棱归位']:undefined)
  const depth=bridge==='lf'?'前':'后'
  const goal=beat?.end??(bridge?solved:pair?step==='pair'?apply(aligned,seq("M'")):end:step==='lift'?end:step==='find'||stage===3?solved:standardEdge)
  const goalText=bridge?locating?`把${L}${col}角棱对放进左${depth}槽`:
    stage===1?target.length===1?'棱在正面底排的中间':`角在顶层，${D}色朝${direction(goal,ids[1],'D')}，棱还在下前`:
    beat?.question?'顶面两格同色吗？另一面呢？':
    stage===2?`${L}挨${L}，${col}挨${col}`:
    stage===3&&!complete(goal,ids[0])?`棱在上${depth}，角的${D}色朝${direction(goal,ids[1],'D')}`:
    bridge==='lf'?`左面四格${L}，前面两格${F}，底下两格${D}`:`左面下两排${L}，前${F}后${B}，底下三格${D}`:
    pair?step==='try'?`${L}挨${L}、${F}挨${F}了吗？`:`${L}挨${L}，${F}挨${F}`:
    step==='lift'?'看上前棱哪一色朝上':step==='find'||stage===3?`${L}中心下方，${L}朝左、${D}朝下`:`上前棱${D}朝上、${L}朝前`
  const goalTargets=bridge?stage===4?target:stage===1&&target.length===1?target:ids:pair?target:step==='find'||stage===3?['L','LD']:['LD']
  function lookAtGoal():Camera{
    if(!bridge&&!pair)return step==='find'||stage===3?[-45,-34]:home
    if(bridge&&stage===1&&target.length===1)return [-22,-40]
    const [x,y,z]=find(goal,bridge?ids[1]:'LDF').p
    return [Math.atan2(x,z)*180/Math.PI,y*34]
  }
  const goalCard=<div className="vgoal"><Diagram scheme={scheme} cube={goal} targets={goalTargets} angle={camera}/>
    <div><small>{moves.length?'这组做完后':'要认出的形态'} · 同一视角</small><strong>{goalText}</strong></div>
    <button onClick={()=>setCamera(lookAtGoal())}>看落点</button></div>
  const viewer=<div className="vvisual">
    <div className="vline"><span>{picking?`在图上点${L}色贴纸`:pair?'对照练习':full?'实物推算 · 待核对':'局部示意 · 浅色仅供参考'}</span>
      <div className="vline"><button onClick={()=>setCamera(recommended())}>看起点</button>
      <ResetView reset={()=>setCamera(home)}/></div></div>
    <div className={'vmodel'+(picking&&!selected?' selecting':'')}>
      <CubeView {...scene} cube={mainCube} small camera={camera} onCamera={setCamera} scheme={scheme}
        selected={picking&&!selected?undefined:target.filter(t=>t.length>1)}
        aids={{...aids,focus:!full||!show}} targets={picking&&!selected?['L','D','F','R','B','U']:target}
        onPick={picking?(id,f)=>{
          const q=find(mainCube,id)
          const slot=observationSafe(q)
          pick(slot,f)
        }:undefined}/>
    </div>
    <ViewBar camera={camera} setCamera={setCamera}>
      <small>{picking?'点错可重选，拖动换视角':'拖动换视角'}</small>
      {full&&<button onClick={()=>setShow(!show)}>{show?'突出目标':'显示原色'}</button>}
    </ViewBar>
    {!!moves.length&&<Transport p={p} moves={moves} showMoves>
      {action?<>{cues&&<strong>{cues[Math.floor(p.time)]} · </strong>}{describeMove(action)}</>:'已播完 · 请核对实物'}
    </Transport>}
  </div>
  const prompt=<div className="vquestion"><small>{bridge==='lb'?`03　左后 ${L}${B} 对`:bridge?`02　左前 ${L}${F} 对`:pair?'专项　提棱试配':`01　${L}${D} 底棱`}　/　{progress[navStep]}{beat&&' · '+(cursor+1)+' / '+beats!.length}</small>
    <h1>{title}</h1><p className="vwhy">{why}</p><p>{body}</p></div>
  const answers=<div className="voptions">
    {beat?.phase===4&&bridge&&<GoalCheck scheme={scheme} id={bridge==='lf'?'insert':'lb'}/>}
    {step==='done'&&!bridge&&<GoalCheck scheme={scheme} id="ld"/>}
    {step==='find'&&<>
      {layers.map(([label,desc],i)=><button key={i} className="vlayer" onClick={()=>go({...start,step:'pick',layer:i})}>
        <LayerIcon n={i}/><span><strong>{label}</strong><small>{desc}</small></span><ChevronRight/></button>)}
      <button onClick={()=>next('read')}>已在上前，直接看朝向 <ArrowRight/></button>
      <button onClick={()=>next('done',solved,false)}>已在左下，{L}朝左、{D}朝下</button>
    </>}
    {picking&&!bridge&&<>
      <p>{choice?`看看亮起的${L}${D}两贴，和手里的位置、方向一致吗？`:layers[layer??0][2]}</p>
      <button className="vmain" disabled={!selected} onClick={()=>selected&&next(complete(selected,'LD')?'done':choice!.startsWith('UF')?'read':'lift',selected,false)}>{selected?'两贴一致，继续':`先点图中的${L}色贴纸`}</button>
      <button onClick={()=>next('read',initial,false)}>我已自己调到上前</button>
    </>}
    {step==='read'&&<>
      <div className="vduo">{[standardEdge,initial].map((c,i)=><button key={i} onClick={()=>{
        const same=leftUp===!!i
        next(i?'flip':'finish',same?cube:c,full&&same)
      }}><Diagram scheme={scheme} cube={c} targets={['LD']}/>{i?`${L}色朝上`:`${D}色朝上`}</button>)}</div>
      {scheme===standard&&<button onClick={()=>scan(true)}><ScanLine/>拍一下上前棱</button>}
    </>}
    {step==='pair'&&<div className="vduo">{[cross,aligned].map((c,i)=><button key={i} onClick={()=>next('try',c,false)}>
      <Diagram scheme={scheme} cube={c} targets={target} angle={[-26,-31]}/>{i?`棱的${L}色朝前`:`棱的${L}色朝下`}</button>)}</div>}
    {step==='try'&&<>
      <p>提起之后，配好了吗？</p>
      {['两色都对齐了',`${L}${F}交叉了`].map((label,i)=><button className="voutline" key={i} onClick={()=>{
        if(!done){warn('先播放或逐手走完，再观察亮起的两块。');return}
        if(!!i!==wrong){warn('再看上面两格，它们同色吗？换到正面再比一次。');return}
        next(wrong?'retry':'paired',end,false)
      }}>{label}</button>)}
    </>}
    {['lift','flip','finish','retry'].includes(step)&&<>
      <button className="vmain" onClick={()=>next(step==='lift'?'read':step==='flip'?'finish':step==='retry'?'paired':'done',end)}>
        <Check/>{step==='lift'?'已到上前，检查朝向':step==='flip'?`已${D}色朝上，继续`:step==='retry'?'已看到两色对齐':'已核对，查看完成图'}</button>
      <small>按实物进度确认。退一手只影响动画。</small>
    </>}
    {step==='done'&&!bridge&&<>
      <button className="vmain" onClick={()=>launch('lf',cube,full)}>继续做{L}{F}这一对 <ArrowRight/></button>
      <button onClick={()=>next('pair',cross,false)}>先练一次错配纠正</button>
    </>}
    {bridge&&locating&&<>
      {choice&&<p>看亮起的{edge?'三色角和双色棱':'双色棱'}，与手里一致吗？点别的贴纸可重选。</p>}
      <button className="vmain" disabled={!choice} onClick={()=>{
        if(!edge)go({...state,edge:choice,cube:selected!})
        else go({...state,edge:undefined,cube:selected!,beats:plan(bridge,selected!)})
      }}>{choice?edge?'两块一致，看怎样配对':'棱已找到，继续找角':`请点图中的${L}色贴纸`}</button>
      {!edge&&<button onClick={()=>go({...state,cube:solved,beats:plan(bridge,solved)})}>这一对已经入槽，直接核对</button>}
    </>}
    {beat&&bridge&&<>
      {beat.question?<>
        <p>提棱后，是{L}挨{L}、{col}挨{col}，还是{L}挨着{col}？</p>
        {(['match','cross'] as const).map(answer=><button key={answer} className="voutline" onClick={()=>{
          if(answer!==beat.question){warn(`再看顶面挨着的两格，它们同色吗？如果实物跟图不同，先确认棱是从下前提起来的，角的${D}色朝左或朝右。`);setHelp(true);return}
          go({...state,cursor:cursor+1})
        }}>{answer==='match'?'配好了，两面都同色':`配反了，${L}${col}交叉`}</button>)}
      </>:<button className="vmain" onClick={()=>{
        if(beat.phase<4)go({...state,cursor:cursor+1})
        else if(bridge==='lf')launch('lb',end,full)
        else go({step:'done',cube:end,full,bridge,graduated:true})
      }}><Check/>{t(beat.aim)}</button>}
      {moves.length>0&&<small>{full?'整组做完，对照实物核对描边的块。':'只核对描边的块，其他颜色可以和实物不同。'}</small>}
    </>}
    {graduated&&<>
      <button className="vmain" onClick={()=>go({step:'done',cube,full,flow:{unit:'rd',beats:full?route('rd',cube):undefined}})}>保住左桥，继续搭右桥 (SB) <ArrowRight/></button>
      <button className="voutline" onClick={reset}>换一颗乱方，再搭一次左桥</button>
    </>}
    {(step==='paired'||(step==='done'&&!bridge))&&<button className="voutline" onClick={reset}>换一颗乱方，重新观察</button>}
    {error&&<p className="verror" role="alert">{error}</p>}
    <div className="vline vhelp"><small>{bridge&&!graduated?(bridge==='lf'?`保住${L}${D}底棱，搭好左前四格`:'保住左前四格，补齐左后'):pair?'观察两种颜色':`${D}底 · ${L}左 · ${F}前`}</small>
      <button onClick={()=>{p.pause();setHelp(!help)}}><Hand/>对不上</button></div>
    {help&&<div className="vtip"><p>{bridge?`先核对${L}${D}底棱和前面做好的部分。只要它们还好，就能从现在的位置接着做。`:step==='find'?`沿着${L}色贴纸找双色棱，看看同一块另一面有没有${D}色。`:pair?`这道题只练两种预设摆位。先核对角的${D}色是否朝左，棱是否在下前。`:full?`切到“显示原色”核对整颗魔方。若有差异，可按实物重新点选${L}${D}底棱。`:`只要描边的${L}${D}底棱位置和朝向都对，就可以继续。若对不上，按实物重新点选即可。`}</p>
      {Number.isInteger(p.time)&&p.time>0&&<p>仅当实物刚做了 {moves[p.time-1]}，要退回这一手才做 {inverseMove(moves[p.time-1])}。</p>}
      {bridge&&<><button onClick={()=>launch(bridge,solved,false)}>按实物重新找{L}{col}对</button>
        {bridge==='lb'&&<button onClick={()=>launch('lf',solved,false)}>左前散了，回{L}{F}对</button>}</>}
      <button onClick={()=>pair?next('pair',cross,false):go({...start,step:'pick'})}>{bridge?`先修${L}${D}底棱`:pair?'重新选摆位':`按实物重新点${L}色贴纸`}</button>
    </div>}
  </div>
  return <div className="vlesson modeA">
    <div className="vline vprogress"><button onClick={back} disabled={step==='find'}><ArrowLeft/>上一步</button>
      <div>{progress.map((s,i)=><span key={s} className={i===navStep?'active':i<navStep?'past':''}><b>{i<navStep?<Check/>:i+1}</b> {s}</span>)}</div>
      <button onClick={reset}>重新开始</button></div>
    {picking&&<details className="bd-guide" open={!choice}><summary>按图选位置和朝向，也可以在下方点 3D 魔方</summary>
      <Locate key={edge??'edge'} stage={bridge??'ld'} scheme={scheme} first={edge} initial={layer}
        onChoose={v=>{setChoice(v);warn('')}}/>
    </details>}
    {bridge&&beat&&beat.moves.length>0&&!beat.question&&<details className="bd-guide">
      <summary>看这组动作前后的三层图</summary>
      <BridgeChange stage={bridge} scheme={scheme} before={beat.cube} after={beat.end}/>
    </details>}
    <div className="vwork">{viewer}{prompt}{answers}{goalCard}</div>
  </div>
}

export function GuidedPhysical({scheme,change,atUnit,exit}:{
  scheme:Scheme,change:(s:Scheme)=>void,atUnit?:Flow['unit'],exit?:()=>void
}){
  const [stack,setStack]=useState<State[]>(()=>atUnit?[start,{...start,step:'done',flow:{unit:atUnit}}]:[start])
  const [camera,setCamera]=useState<Camera>(home)
  const [show,setShow]=useState(false)
  const [mode,setMode]=useState<''|'full'|'local'>('')
  const state=stack.at(-1)!
  const go=(s:State)=>setStack([...stack,s])

  return <>
    {!exit&&<Header scheme={scheme} change={change} title="实物跟练 · 六面还原" pause={()=>{}}/>}
    <main className="wrap vapp embedded" data-guided="true">
      <div inert={!!mode}>
        {exit&&<button className="vmain reviewReturn" onClick={exit}>← 返回独立还原 · 保留本局</button>}
        <div className="guided-bar">
          <div>
            <b>实物跟练 · 按手里的乱方一步步还原六面</b>
            <small>支持任意合法打乱，全程跟随你右上角设置的持方（{scheme.D}底 · {scheme.L}左 · {scheme.F}前）。</small>
          </div>
          <div className="guided-bar-actions">
            {scheme===standard&&<button className="voutline" onClick={()=>setMode('full')}><Lens/>双角拍照识别</button>}
            <a className="voutline guided-link" href="#learn/solo">会了？去独立还原 <ArrowRight/></a>
          </div>
        </div>
        {state.flow?<Follow key={stack.length} scheme={scheme} flow={state.flow} full={state.full} camera={camera} setCamera={setCamera} paused={!!mode}
          show={show} setShow={setShow} exit={exit}
          go={(flow,full)=>go({...start,step:'done',flow,full})} back={()=>setStack(stack.slice(0,-1))}
          reset={()=>{setCamera(home);setShow(false);setStack([start])}}/>:
        <GuidedLesson key={stack.length+state.step} scheme={scheme} state={state} go={go} back={()=>setStack(stack.slice(0,-1))} reset={()=>{setCamera(home);setShow(false);setStack([start])}}
          camera={camera} setCamera={setCamera} show={show} setShow={setShow}
          scan={local=>setMode(local?'local':'full')} paused={!!mode}/>}
        {state.step==='find'&&<Entry scheme={scheme} enter={unit=>go({...start,step:'done',flow:{unit}})}/>}
      </div>
      {mode&&<Scanner close={()=>setMode('')} accept={(cube,angle)=>{
        setCamera(angle)
        const id=observation(find(cube,'LD'))
        go({step:id==='LD:L'?'done':id.startsWith('UF')?'read':'lift',cube,full:true});setMode('')
      }} local={mode==='local'?leftUp=>{
        const same=state.full&&leftUp===(observation(find(state.cube,'LD'))==='UF:U')
        go({step:leftUp?'flip':'finish',cube:same?state.cube:leftUp?initial:standardEdge,full:same});setMode('')
      }:undefined}/>}
    </main>
  </>
}
