import { useEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from 'react'
import { ArrowRight, Box, EyeOff, RotateCcw } from 'lucide-react'
import {
  assessRoute, blockTasks, changed, chapters, coverage, goals, nextLook, parseRoute, positionLabel,
  reported, restoreBlock, shortcut, type BlockTask, type Session,
} from './blockAheadModel.ts'
import { signatures } from './cmllAlgorithms.ts'
import { Dot, Header, Transport } from './controls'
import { CubeView, type Camera } from './CubeView'
import type { Cube, Move, Scheme } from './cube.ts'
import { facing, pieceName, sample, slot } from './labModel.ts'
import type { Settings } from './Library'
import { PhysicalSetup } from './PhysicalSetup'
import { Checkpoint } from './Checkpoint'
import { BlockLab } from './Lab'
import { usePlayer } from './player'
import { read, write } from './progress.ts'
import './blockAhead.css'

const storage='advanced.blocks'
type Props={task:BlockTask;state:Session;patch:(data:Partial<Session>)=>void;scheme:Scheme}
const lanes={reference:'参考路线',example:'对照示例',mine:'我的路线'}
const display=(value:string,locate?:string)=>locate?positionLabel(value):value

function Choices({title,values,current,choose}:{
  title:string;values:string[];current:string;choose:(v:string)=>void
}) {
  return <div className="ba-stack" role="group" aria-label={title}>
    <b>{title}</b>
    <div className="ba-choices">{values.map(v=><button key={v} aria-pressed={current===v}
      onClick={()=>choose(current===v?'':v)}>{v}</button>)}</div>
  </div>
}

function Notes({state:p,patch}:Pick<Props,'state'|'patch'>) {
  return <section className="ba-stack ba-notes">
    <h3>回看实际执行</h3>
    <p>计划：{p.plan||'未标记'}{p.note&&` · ${p.note}`}</p>
    <Choices title="实际怎么走？" values={changed} current={p.change} choose={change=>patch({change})}/>
    {p.change==='中途改线'&&<label>改线理由
      <textarea value={p.reason} onChange={e=>patch({reason:e.target.value})} maxLength={300}
        placeholder="例如：看见后角已经和底棱配好，就先送这对。"/>
    </label>}
    <Choices title="实物自检（选填）" values={reported} current={p.physical} choose={physical=>patch({physical})}/>
    <p>实物由你核对。预判没猜中、中途改线和最后完成可以同时成立。输入完整路线才能逐手验证。</p>
  </section>
}

function Plan({task,state:p,patch,scheme}:Props) {
  return <>
    <h2>先看结构，再想第一手</h2>
    <p>{task.intro}</p>
    <div className="ba-readout">从复原态按 {scheme.D}底、{scheme.L}左、{scheme.F}前拿好。换色后，实物要重新摆题。
      <details><summary>查看打乱手顺</summary><code>{task.setup.join(' ')}</code></details>
    </div>
    <Choices title="计划覆盖到哪里？" values={coverage} current={p.plan} choose={plan=>patch({plan})}/>
    <label>先走哪组？下一眼看谁？
      <textarea value={p.note} maxLength={300} onChange={e=>patch({note:e.target.value})}
        placeholder="写下块名、落点或准备做的几手，也可以只在心里想。"/>
    </label>
    {task.chapter===2&&<p>第一遍先尝试接上双桥，核对后再回来预判。读角时忽略棱和移动过的中心。</p>}
    <button className="primary" onClick={()=>patch({mode:task.chapter===3?'compare':'quiz'})}>
      {task.chapter===3?'同题比路线':p.revealed||p.index?'继续分段预判':'开始分段预判'}<ArrowRight/>
    </button>
    {task.chapter!==3&&<button className="secondary" onClick={()=>patch({mode:'compare'})}>直接检验自己的路线</button>}
  </>
}

function Prediction({task,state:p,patch}:Props) {
  const {index,answers,revealed}=p
  const q=task.questions[index]
  const next=task.questions[index+1]
  const sameTurn=next?.to===q.to
  const chosen=answers[index]
  const pick=(v:string)=>patch({answers:answers.map((a,i)=>i===index?v:a)})
  const group=task.questions.filter(other=>other.to===q.to)
  return <>
    <h2>{revealed?'看这一段发生了什么':q.prompt}</h2>
    <div className="ba-readout">从{q.from?`第 ${q.from} 手后`:'题面'}出发。
      {revealed||(!q.chooseMoves&&task.chapter!==3)?
        <>参考动作 <code>{task.moves.slice(q.from,q.to).join(' ')}</code>{!revealed&&'，按这条路线预判。'}</>:
        '先不转，想好再选。'}</div>
    {revealed?<div className="ba-stack" aria-live="polite">
      {group.map(other=>{
        const answer=answers[task.questions.indexOf(other)]
        return <div className="ba-stack" key={other.prompt}>
          <b>{other.prompt}</b>
          <div className={answer===other.answer?'ba-readout':'ba-warn'}>
            {answer===other.answer?'预判一致':'你选了 '+display(answer,other.locate)} · 实际 {display(other.answer,other.locate)}
          </div>
          <p>{other.why}</p>
        </div>
      })}
      <button className="primary" onClick={()=>patch(next?{revealed:false,index:index+1}:{mode:'compare'})}>
        {next?'下一段预判':'比较路线与终点'}<ArrowRight/>
      </button>
      <button className="secondary" onClick={()=>patch({index:task.questions.indexOf(group[0]),revealed:false,
        answers:answers.map((a,i)=>task.questions[i].to===q.to?'':a)})}>重新预测这一段</button>
    </div>:<>
      {q.locate&&<p>选择落点，或直接点魔方上将要占据的格子。方向按固定拿法，拖动只换镜头。</p>}
      <div className={'ba-choices'+(q.locate?' ba-slots':'')}>{q.options.map(v=>
        <button key={v} aria-pressed={chosen===v} onClick={()=>pick(v)}>{display(v,q.locate)}</button>)}</div>
      {q.options.includes('Pi')&&<details><summary>大类怎么看？</summary>
        <p>从左前上起，依次读右前上、右后上、左后上。每个字母是顶色贴的朝向，允许转顶层对齐。</p>
        <code>{Object.entries(signatures).map(([k,v])=>`${k}：${v}`).join(' · ')}</code>
      </details>}
      <button className="primary" disabled={!chosen} onClick={()=>patch(sameTurn?{index:index+1}:{revealed:true})}>
        {sameTurn?q.chooseMoves?'记下选择，再预判顶角':'记下选择，继续预判':'核对这一段'}<ArrowRight/>
      </button>
      {index>0&&<button className="secondary" onClick={()=>patch({index:index-1})}>上一问</button>}
    </>}
  </>
}

type Result=ReturnType<typeof assessRoute>
function RouteResult({title,result:r,moves,scheme,strict,show}:{
  title:string;result:Result;moves:Move[];scheme:Scheme;strict:boolean;show:(n:number)=>void
}) {
  const accepted=r.finished&&(!strict||r.protected!==false)
  const names=(ids:string[])=>ids.map(id=>pieceName(id,scheme)).join('、')
  const cut=shortcut(moves)
  return <article className="ba-stack ba-route">
    <div className="row"><b>{title}</b><span>{r.turns} 手 · 整方换向 {r.rotations} 次</span></div>
    <code>{moves.join(' ')}</code>
    <div className={accepted?'ba-readout':'ba-warn'}>
      <strong>{accepted?'符合本题条件':'尚未满足条件'}</strong>
      <p>终点：{r.finished?'目标已还原':`检查${names(r.missing)}的位置和朝向`}</p>
      {r.protected!==undefined&&<p>全程保护：{r.protected?'左桥始终完整':`第 ${r.firstBreak} 个动作 ${moves[r.firstBreak!-1]} 首次移开${names(r.displaced)}`}</p>}
    </div>
    <p>{nextLook(r.last,scheme)}</p>
    {cut&&<p>从第 {cut.at} 个动作起，<code>{cut.old}</code> {cut.replace?`可以合成 ${cut.replace}`:'可以抵消'}。改完重验终点和保护。</p>}
    <div className="ba-choices">
      <button onClick={()=>show(moves.length)}>看{title}终点</button>
      {r.firstBreak&&<button onClick={()=>show(r.firstBreak!)}>看首次离位</button>}
      {cut&&<button onClick={()=>show(cut.at-1)}>看合并前</button>}
    </div>
  </article>
}

function Compare({task,state:p,patch,scheme,show,mine,reference,example,personal}:Props&{
  show:(lane:Session['lane'],step:number)=>void;mine:Move[];reference:Result;example:Result;personal:Result
}) {
  const parsed=parseRoute(p.draft)
  const compare=p.personal?'mine':'example'
  const other=p.personal?personal:example
  const moves=compare==='mine'?mine:task.example
  const delta=other.turns-reference.turns
  const cut=shortcut(moves)
  return <>
    <h2>从同一题面出发</h2>
    <p>只数有手顺的路线。转层、半转、宽转 r 各一手；整方 z 另列，拖镜头不计。按起始拿法验桥，参考不保证最短。</p>
    {reference.protected!==undefined?<label className="ba-check">
      <input type="checkbox" checked={p.strict} onChange={e=>patch({strict:e.target.checked})}/>
      {p.strict?'全程保护：每一手都要保住左桥':'只看终态 · 勾选改为全程保护左桥'}
    </label>:<p>这题起点还没有完整左桥，只查终点，不限定顺序和手数。</p>}
    <label>个人替代解 · 从题面起输入
      <textarea value={p.draft} maxLength={2048} spellCheck={false} placeholder="如 R U R'，动作间加空格"
        onChange={e=>patch({draft:e.target.value})}/>
    </label>
    <p>可用 U D L R F B M E S r z，后接 ′ 或 2。支持单条最多 256 个动作。</p>
    {parsed.error&&<p className="ba-warn" role="alert">{parsed.error}</p>}
    <button className="primary" disabled={!parsed.moves?.length}
      onClick={()=>p.submitted===p.draft?show('mine',mine.length):
        patch({submitted:p.draft,lane:'mine',personal:true,step:parsed.moves!.length})}>检验我的路线</button>
    {p.submitted&&p.submitted!==p.draft&&<p>草稿已变更，对照区仍使用上次检验的手顺。</p>}
    <div className="ba-choices">
      <button aria-pressed={compare==='example'} onClick={()=>show('example',task.example.length)}>对照示例</button>
      {mine.length>0&&<button aria-pressed={compare==='mine'} onClick={()=>show('mine',mine.length)}>我的路线</button>}
    </div>
    <p aria-live="polite">{lanes[compare]}{delta?`比参考${delta>0?'多':'少'} ${Math.abs(delta)} 手`:'与参考手数相同'}。{compare==='example'?task.contrast:'先核对是否达成同一个目标，再比较手数。'}</p>
    <RouteResult title={lanes[compare]} result={other} moves={moves} scheme={scheme} strict={p.strict} show={step=>show(compare,step)}/>
    {cut&&<button className="secondary" onClick={()=>patch({draft:cut.moves.join(' ')})}>用合并后的路线替换草稿</button>}
    <RouteResult title={lanes.reference} result={reference} moves={task.moves} scheme={scheme} strict={p.strict} show={step=>show('reference',step)}/>
    <details><summary>回顾我的预判</summary>
      {task.questions.map((q,i)=><p key={i}>{q.prompt} {p.answers[i]?`我选 ${display(p.answers[i],q.locate)}，实际 ${display(q.answer,q.locate)}`:'未选'}</p>)}
    </details>
    <button className="secondary" onClick={()=>patch({mode:'quiz',revealed:false,index:0,answers:task.questions.map(()=>'')})}>
      清空本题预判，重新练习
    </button>
  </>
}

function Board({task,state:p,patch,scheme,frames,moves,start,focus,hide,show,intact,pause}:Props&{
  pause:RefObject<()=>void>
  frames:Cube[];moves:Move[];start:number;focus:string[];hide:()=>void;intact:boolean[]
  show:(lane:Session['lane'],step:number)=>void
}) {
  const home:Camera=[task.chapter===0?-37:37,27]
  const [camera,setCamera]=useState<Camera>(home)
  const [highlight,setHighlight]=useState(false)
  const [inspect,setInspect]=useState('')
  const comparing=p.mode==='compare',quiz=p.mode==='quiz'
  const q=task.questions[p.index]
  const player=usePlayer(moves,200,start)
  useEffect(()=>{pause.current=player.pause},[player.pause,pause])
  const frame=sample(frames,moves,player.time)
  const {cube,step}=frame
  useEffect(()=>{
    if(comparing&&step!==p.step)patch({step})
  },[step,comparing])
  const predicting=quiz&&!p.revealed&&q.locate
  const selected=predicting?cube.filter(q=>slot(cube,q.id)===p.answers[p.index]).map(q=>q.id):[]
  const targets=inspect?[inspect]:highlight?focus:[]
  function pick(id:string) {
    if(predicting) {
      const key=slot(cube,id)
      if(q.options.includes(key))patch({answers:p.answers.map((a,i)=>i===p.index?key:a)})
    } else setInspect(id===inspect?'':id)
  }
  return <div className="viewer ba-board">
    <div className="stage">
      <div className="row stage-top">
        <b>{comparing?lanes[p.lane]:quiz?`第 ${q.from+step} 手后`:'自由观察'}</b>
        <button className="reset" onClick={hide}><EyeOff/>隐去题面</button>
      </div>
      <div className="models">
        <CubeView {...frame} scheme={scheme} camera={camera} onCamera={setCamera} targets={targets}
          onPick={pick} selected={selected} aids={{focus:!!targets.length,labels:true,trail:true,xray:false}}/>
      </div>
      <div className="ba-camera">
        <button onClick={()=>setCamera(home)}><RotateCcw/>正面</button>
        <button onClick={()=>setCamera([140,25])}>背面</button>
        <button onClick={()=>setCamera([38,-54])}>底面</button>
        <button onClick={()=>setCamera([0,77])}>顶面</button>
      </div>
    </div>
    <div className="ba-board-foot ba-stack">
      <div className="ba-choices">
        <button aria-pressed={highlight&&!inspect} onClick={()=>{setInspect('');setHighlight(!highlight||!!inspect)}}>标出目标</button>
        {inspect&&<button onClick={()=>setInspect('')}>取消追踪</button>}
        {comparing&&Object.keys(lanes).map(key=>{
          const lane=key as Session['lane']
          return (lane!=='mine'||p.submitted)&&<button key={key} aria-pressed={p.lane===lane}
            onClick={()=>show(lane,step)}>{lanes[lane]}</button>
        })}
      </div>
      {inspect?<p>{pieceName(inspect,scheme)} · {positionLabel(slot(cube,inspect))}，{facing(cube,inspect,scheme)}</p>:
        predicting?<p>{q.prompt} {p.answers[p.index]&&`已选 ${positionLabel(p.answers[p.index])}`}</p>:
        <p>拖动换视角，轻点贴纸追踪整块。方向按{scheme.F}前、{scheme.L}左。</p>}
      {moves.length>0&&<>
        <div className="ba-choices ba-track">
          <button onClick={()=>player.seek(0)} aria-pressed={!player.time}>段首</button>
          {moves.map((m,i)=><button key={i} onClick={()=>player.seek(i+1)} aria-pressed={i===Math.ceil(player.time)-1}>{m}</button>)}
        </div>
        {comparing&&intact[0]&&<p>当前整步 · {intact[step]?'左桥完整':'左桥离位'}</p>}
      </>}
    </div>
    {moves.length>0&&<Transport p={player} moves={moves}/>}
  </div>
}

function Study({task,scheme,change,next,picker}:{task:BlockTask;next?:()=>void;picker:ReactNode}&Settings) {
  const key=`${storage}.${task.id}`
  const [p,set]=useState(()=>restoreBlock(task,read<Session>(key)))
  const [hidden,setHidden]=useState(false)
  const [lab,setLab]=useState(false)
  const patch=(data:Partial<Session>)=>set(prev=>({...prev,...data}))
  const setup=usePlayer(task.setup,350,p.setupStep)
  const setupStep=Math.floor(setup.time)
  useEffect(()=>write(key,{...p,setupStep}),[key,p,setupStep])
  const {mode,index,revealed}=p
  const quiz=mode==='quiz',comparing=mode==='compare',q=task.questions[index]
  const reference=useMemo(()=>assessRoute(task,task.moves),[task])
  const example=useMemo(()=>assessRoute(task,task.example),[task])
  const mine=useMemo(()=>parseRoute(p.submitted).moves??[],[p.submitted])
  const personal=useMemo(()=>assessRoute(task,mine),[task,mine])
  const results={reference,example,mine:personal}
  const routes={reference:task.moves,example:task.example,mine}
  const segment=useMemo(()=>quiz&&revealed?task.moves.slice(q.from,q.to):[],[task,q,quiz,revealed])
  const moves=comparing?routes[p.lane]:segment
  const frames=comparing?results[p.lane].frames:task.frames.slice(quiz?q.from:0)
  const focus=quiz?q.targets:task.targets
  const desk=useRef<HTMLDivElement>(null)
  const pause=useRef(()=>{})
  const [revision,refresh]=useState(0)
  useEffect(()=>{
    const el=desk.current
    if(el&&el.getBoundingClientRect().top<0)el.scrollIntoView?.({block:'start'})
  },[mode,index,revealed,revision,p.submitted])
  function show(lane:Session['lane'],step:number) {
    patch({lane,personal:lane==='reference'?p.personal:lane==='mine',step:Math.min(step,routes[lane].length)})
    refresh(n=>n+1)
  }
  const props={task,state:p,patch,scheme}
  const leaveSetup=()=>{setup.pause();patch({settingUp:false})}
  if(lab)return <BlockLab scheme={scheme} change={change} source={{
    program:{setup:task.setup,A:task.moves,B:p.personal?mine:task.example},
    title:`A 参考路线 · B ${p.personal?'我的路线':'对照示例'}`,
    back:()=>{setLab(false);window.scrollTo({top:0})},
  }}/>
  return <>
    <Header title="搭桥预判" scheme={scheme} change={change} pause={()=>p.settingUp?setup.pause():pause.current()} midSetup={p.settingUp&&setup.time>0}/>
    <main className="wrap block-ahead">
      <a href="#advanced">← 进阶教学</a>
      {p.settingUp?<PhysicalSetup lesson={task} scheme={scheme} player={setup} onBack={leaveSetup} onReady={leaveSetup}/>:
      hidden?<section className="ba-hidden">
        <h1>题面已隐去</h1>
        <p>看着手里的魔方按计划执行，发现更合适的路线也可以改。</p>
        <button className="primary" onClick={()=>setHidden(false)}>显示题面，回看计划</button>
      </section>:<>
        <div className="ba-title">
          <h1>搭桥预判</h1>
          <span>{(['D','L','F'] as const).map((f,i)=><b key={f}><Dot color={scheme[f]}/>{scheme[f]}{['底','左','前'][i]}</b>)}</span>
          <button className="secondary" onClick={()=>patch({settingUp:true})}><Box/>实物摆题</button>
        </div>
        {picker}
        <div className="ba-modes">
          {(['plan','quiz','compare'] as const).map((value,i)=><button key={value}
            aria-pressed={mode===value} onClick={()=>patch({mode:value})}>{['观察与计划','分段预判','同题对照'][i]}</button>)}
        </div>
        <div className="desk" ref={desk}>
          <Board {...props} key={`${mode}-${index}-${revealed}-${p.lane}-${p.submitted}-${revision}`}
            moves={moves} frames={frames} start={comparing?p.step:moves.length} focus={focus}
            hide={()=>setHidden(true)} show={show} intact={results[p.lane].intact} pause={pause}/>
          <section className="panel ba-study">
            <div className="ba-rubric">{task.name} · 目标：{goals[task.goal]}</div>
            {!quiz&&<Checkpoint scheme={scheme} setup={task.setup} storageKey={`advanced.blocks.${task.id}`}
              pause={()=>pause.current()} label="从题面自己转"
              evaluate={(_,history)=>{
                const r=assessRoute(task,history)
                if(!r.finished)return {ok:false,message:`${goals[task.goal]}还没完成。${nextLook(r.last,scheme)}`}
                if(p.strict&&r.protected===false)return {ok:false,message:`终点正确，但第 ${r.firstBreak} 手打开了左桥。`}
                return {ok:true,message:`完成${goals[task.goal]}。${r.turns} 手，整方换向 ${r.rotations} 次。`}
              }}
              compare={moves=>{
                const text=moves.join(' ')
                patch({mode:'compare',lane:'mine',personal:true,draft:text,submitted:text,step:moves.length})
                refresh(n=>n+1)
              }}/>}
            {mode==='plan'?<Plan {...props}/>:quiz?<Prediction {...props}/>:
              <Compare {...props} mine={mine} show={show} reference={reference} example={example} personal={personal}/>}
            {comparing&&<button className="secondary ba-lab" onClick={()=>{setLab(true);window.scrollTo({top:0})}}>
              实验室同步比较 · 参考与{p.personal?'我的路线':'示例'} <ArrowRight/>
            </button>}
            <Notes {...props}/>
            {next?<button className="primary" onClick={next}>下一题<ArrowRight/></button>:<a href="#advanced">回到进阶教学 →</a>}
          </section>
        </div>
        <p className="ba-tail">本机按题保留计划、预判和路线。切题或换色后，请核对实物再继续。</p>
      </>}
    </main>
  </>
}

function TaskPicker({task,tasks,choose}:{task:BlockTask;tasks:BlockTask[];choose:(id:string)=>void}) {
  return <nav className="ba-picker" aria-label="搭桥预判课程">
    <div>{chapters.map((title,i)=><button key={title} aria-pressed={i===task.chapter}
      onClick={()=>choose(tasks.find(t=>t.chapter===i)!.id)}><span>0{i+1}</span>{title}</button>)}</div>
    <div className="ba-choices">{tasks.filter(t=>t.chapter===task.chapter).map(t=>
      <button key={t.id} aria-pressed={t.id===task.id} onClick={()=>choose(t.id)}>{t.name}</button>)}</div>
  </nav>
}

export function BlockAhead(settings:Settings) {
  const tasks=useMemo(()=>blockTasks(settings.scheme),[settings.scheme])
  const [id,setId]=useState(()=>read<string>(storage))
  const task=tasks.find(t=>t.id===id)??tasks[0]
  const next=tasks[tasks.indexOf(task)+1]
  function choose(value:string) {
    setId(value)
    write(storage,value)
    window.scrollTo({top:0})
  }
  return <Study key={task.id} {...settings} task={task} next={next?()=>choose(next.id):undefined}
    picker={<TaskPicker task={task} tasks={tasks} choose={choose}/>}/>
}
