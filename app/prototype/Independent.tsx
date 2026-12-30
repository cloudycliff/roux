import {GoalCheck} from '../GoalCheck'
import {independentGoals} from '../checkpoints'
import {Help} from '../Rescue'
import {lessonNames} from '../learning'
import type {SolveStep} from '../beginner'
import {ViewBar,ResetView,Manual} from '../CubeControls'
import {useMemo,useState,type ReactNode} from 'react'
import {apply,solved,standard} from '../cube'
import {CubeView,home,type Camera} from '../CubeView'
import {usePractice} from '../practice'
import {challenge} from '../catalog'
import {levels,read,record,write} from '../progress'
import {goals,reached,levelOf,withHelp,fresh,type Round} from './soloModel'
import {units,type Unit} from './flow'


type Topic='left'|Unit
const key='physical.independent'
type Revise=(unit:Topic,exit:()=>void)=>ReactNode
export function Independent({review}:{review:Revise}){
  const [saved,save]=useState(()=>read<Round>(key))
  const [round,start]=useState<Round>()
  const [topic,setTopic]=useState<Topic>()
  const begin=(r:Round)=>{start(r);if(r.physical){save(r);write(key,r)}}
  return <>{round?<Attempt initial={round} revise={unit=>setTopic(unit)} hidden={!!topic}
    done={()=>{if(round.physical){save(undefined);write(key,undefined)}}}
    leave={()=>{start(undefined);save(read<Round>(key))}}/>:
    <main className="vapp trial independent"><section className="soloCard">
      <a href="/">← 桥式自习室</a><small>独立还原 · 换一颗打乱</small>
      <h1>这次，自己还原六面</h1>
      <p>只看每一段做完的样子，自己想怎么转。不计时，卡住了再看观察提示或回到跟练。求助过的步骤会留到最后复盘。</p>
      {saved?.physical&&goals[saved.step]&&Array.isArray(saved.help)&&<button className="vmain" onClick={()=>begin(saved)}>继续上次实物练习 · {goals[saved.step].name}</button>}
      <button className={saved?'voutline':'vmain'} onClick={()=>begin(fresh(true))}>拿实物，从新打乱开始</button>
      <button className="voutline" onClick={()=>begin(fresh(false))}>没有实物，试一颗网页乱方</button>
      <small>实物按本人核对记录，在此浏览器保留进度。网页乱方由程序验证，离开后不保留手顺。</small>
      <a href="./prototype.html">回到六面跟练</a>
    </section></main>}
    {topic&&review(topic,()=>setTopic(undefined))}
  </>
}
function Attempt({initial,revise,hidden,done,leave}:{initial:Round,revise:(u:Topic)=>void,hidden:boolean,done:()=>void,leave:()=>void}){
  const [r,set]=useState(initial)
  const [hint,open]=useState(false),[result,finish]=useState(false),[message,say]=useState('')
  const [camera,cam]=useState<Camera>(home),[drag,toggle]=useState(false)
  const virtual=useMemo(()=>challenge(initial.seed,standard),[initial.seed])
  const cube=useMemo(()=>apply(solved,virtual.setup),[virtual])
  const t=usePractice(cube,true)
  const pending=t.attempt?.pending
  const {physical,step}=r,goal=goals[step]
  function update(next:Round){
    set(next);say('')
    if(next.physical)write(key,next)
    if(next.step!==step)open(false)
  }
  function advance(){
    if(pending||result)return
    if(!physical){
      const current=reached(t.cube)
      const solvedNow=virtual.assess(t.cube,t.attempt!.history,false).ok
      if(!solvedNow){
        if(current<=step){say('当前局面还有部分没对齐。再检查目标，或点“给我观察提示”。');return}
        update({...r,step:current});return
      }
    }else if(step<5){update({...r,step:step+1});return}
    record({path:physical?'learn/solo':'challenge/'+r.seed,source:physical?'physical':'virtual',level:levelOf(r),cards:false})
    write('done.solo',true);done();finish(true)
  }
  if(hidden)return null
  if(result)return <main className="vapp trial independent"><section className="soloCard">
    <small>{physical?'实物自评':'网页六面校验通过'} · {levels[levelOf(r)]}</small>
    <h1>六面复原了！</h1>
    <p>{r.help.length?'下一次先在这些地方自己做判断，再看提示。':'回想一下，哪一步你在转动之前就已经知道结果？'}</p>
    {r.help.map(i=><button key={i} className="voutline" onClick={()=>revise(goals[i].units[0])}>回顾 · {goals[i].name}</button>)}
    <button className="vmain" onClick={leave}>再练一颗</button><a href="/#home">回首页</a>
  </section></main>
  return <main className="vapp trial independent"><div className="soloCard">
    <div className="vline"><button onClick={leave}>{physical?'保存并退出':'退出本局'}</button><small>{physical?'实物自评':'网页验证'} · {levelOf(r)==='alone'?'未求助':'已用提示'}</small></div>
    <div className="soloSteps">{goals.map(({name},i)=><span key={name} aria-current={i===step?'step':undefined}>{i<step?'✓ ':''}{name}</span>)}</div>
    <h1>{step+1} / 6　{goal.name}</h1><p className="vwhy">{goal.check}</p>
    {physical&&<GoalCheck id={independentGoals[step]} scheme={standard} solo/>}
    {physical?<p>红底、白左、蓝前。自己完成这一段，符合目标再确认。中层转过后，仍按起初的方向拿。</p>:
      <div className="soloPlay">
        <div className="vline"><small>{drag?'拖贴纸转层，拖空白处换视角':'拖动换视角'}</small><ResetView reset={()=>cam(home)}/></div>
        <CubeView small cube={t.cube} camera={camera} onCamera={cam} onTurn={drag&&!pending?t.turn:undefined}
        progress={t.fraction} move={pending} scheme={standard} targets={[]} aids={{trail:false,focus:false,labels:false,xray:false}}/>
        <ViewBar camera={camera} setCamera={cam}/>
        <Manual extended busy={!!pending} history={t.attempt?.history??[]} drag={drag} toggleDrag={()=>toggle(!drag)}
          turn={t.turn} undo={t.undo} redo={t.canRedo?t.redo:undefined}
          reset={()=>{t.begin(cube);update({...r,step:0})}}/>
      </div>}
    <button className="vmain" disabled={!!pending} onClick={advance}>{physical?step===5?'已逐面检查，记录实物自评':'已达到目标，继续':'检查当前局面'}</button>
    {message&&<p className="verror" role="alert">{message}</p>}
    <div className="vline"><button disabled={!step} onClick={()=>update({...r,step:step-1})}>回上一步</button>
      <button disabled={!!pending} onClick={()=>{open(!hint);update(withHelp(r,step))}}>{hint?'收起提示':'给我观察提示'}</button></div>
    {hint&&<div className="vtip"><p>{goal.hint}</p>
      {physical&&<PhysicalHint key={step} items={goal.units}/>}
      <p>需要演示时选下面的课。返回后手里的进度仍在。</p>
      <div className="fchoices">{goal.units.map(u=><button key={u} onClick={()=>revise(u)}>{u==='left'?'左桥跟练':units[u]}</button>)}</div>
    </div>}
    <label><input type="checkbox" checked={r.external} disabled={r.external} onChange={()=>update({...r,external:true})}/> 本轮还查过公式或接受了其他帮助</label>
  </div></main>
}

function PhysicalHint({items}:{items:readonly Topic[]}){
  const ids: SolveStep[]=items.flatMap<SolveStep>(u=>u==='left'?['ld','insert','lb']:[u])
  const [id,select]=useState(ids[0])
  return <details className="bd-guide">
    <summary>按实物选图，找下一步</summary>
    {ids.length>1&&<div className="bd-tabs">{ids.map(u=>
      <button key={u} aria-pressed={id===u} onClick={()=>select(u)}>{u==='insert'?'左前配对和入槽':lessonNames[u]}</button>)}</div>}
    <Help key={id} scheme={standard} id={id}/>
  </details>
}
