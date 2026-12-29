import {useMemo,useState} from 'react'
import {ChevronDown} from 'lucide-react'
import type {Cube,Scheme} from './cube'
import {milestone,recognize,samples,type EdgeStage} from './edgeStudy'
import type {Beat} from './prototype/bridgePlan'
import {route} from './prototype/flow'
import {EdgeChange,EdgeDiagram} from './EdgeDiagram'
import {read,write} from './progress'

type Props={scheme:Scheme,stage:EdgeStage}
export function Look({scheme:s,stage}:Props){
  return <>
    <p>拿稳两座桥，让<strong>{s.F}色那端朝自己，{s.D}面朝下</strong>。两张图下边都靠近你。看底面时，靠近你的叫下前，远处的叫下后。</p>
    {stage==='eo'?<>
      <p>只看顶面十字的四个端点，再看底面靠前、靠后的两条棱。先别看侧面，也别把中心算进去。</p>
      <p><b className="ed-yes">✓ 好棱</b>　朝上或朝下的那格是{s.U}色或{s.D}色，哪一种都行。<br/><b className="ed-no">× 坏棱</b>　看到其他颜色，这条棱就需要翻一下。</p>
    </>:stage==='lr'?<>
      <p>上一步只管方向，这一步找两条棱。一条是<strong>{s.U}{s.L}</strong>，另一条是<strong>{s.U}{s.R}</strong>。顶面没找到，就看看底面。</p>
      <p>图里双色格是一条棱，单色小格是角朝前或朝后的颜色。要让一条棱夹在两个同色角中间，再一起转回桥上。</p>
    </>:<>
      <p>先确认左右两面各自九格同色。现在只看中间一列。上前和下前都靠近你，另两条在背面。图里每个双色格代表一条棱，两个颜色都要对上。</p>
      <p>选图时先别动手。如果顶中心是{s.D}色，先把中间一列转半圈。四条棱也会跟着换位，转完再找{s.D}{s.F}和{s.D}{s.B}。</p>
    </>}
  </>
}

export function GoalDiagram({stage,scheme,steps,index}:{steps:Beat[],index:number}&Props){
  const goal=milestone(stage,steps,index)
  if(!goal)return null
  return <details className="ed-key ed-goal">
    <summary>先看要摆成什么样</summary>
    <div><EdgeDiagram stage={stage} cube={goal.cube} s={scheme}/><p>{goal.text}</p></div>
  </details>
}

export function EdgePlan({scheme:s,stage,cube}:{cube:Cube}&Props){
  const [index,set]=useState(0)
  const steps=useMemo(()=>route(stage,cube,s),[stage,cube,s])
  const step=steps[index]
  return <div className="ed-plan">
    {step.moves.length>0&&<p className="ed-note"><strong>{recognize(stage,step.cube,s)}</strong></p>}
    <GoalDiagram stage={stage} scheme={s} steps={steps} index={index}/>
    {steps.length>1&&<div className="ed-steps">
      <button disabled={!index} onClick={()=>set(index-1)}>上一步</button>
      <b>{index+1} / {steps.length}</b>
      <button disabled={index===steps.length-1} onClick={()=>set(index+1)}>{index===steps.length-2?'最后核对':'下一步'}</button>
    </div>}
    <strong>{step.title}</strong>
    <p>{step.why}</p>
    {step.moves.length?<><code>{step.moves.join(' ')}</code>
      <EdgeChange stage={stage} s={s} before={step.cube} after={step.end}/>
      <p>{stage==='eo'?step.aim:stage==='lr'?step.body:step.aim}</p>
    </>:<p>{steps.length===1&&'这一步可以跳过。'}{step.body}</p>}
  </div>
}

export function EdgeGuide({scheme,stage,section,lesson,expanded=false,onStudy}:Props&{
  section:string,lesson?:Cube,expanded?:boolean,onStudy?:()=>void
}){
  const key='edgeGuide.'+section+'.'+stage
  const [open,toggle]=useState(()=>expanded&&!read<boolean>(key))
  const current={eo:1,lr:2,ep:3}[stage]
  const [index,select]=useState(lesson?current:0)
  const examples=useMemo(()=>{
    const list=samples(stage)
    if(lesson)list[current]={...list[current],cube:lesson}
    return list
  },[stage,lesson,current])
  const name={eo:'EO 六棱方向',lr:'LR 左右顶棱',ep:'EP 最后四棱'}[stage]
  const close=()=>{toggle(false);write(key,true)}
  return <section className="edge-help ed-guide" aria-label={name+'图解'}>
    <button className="ed-toggle" aria-expanded={open} onClick={()=>{if(open)close();else{onStudy?.();toggle(true)}}}>
      图解 · {name}怎么看、怎么摆 <ChevronDown size={16}/>
    </button>
    {open&&<div className="ed-body">
      <Look scheme={scheme} stage={stage}/>
      {stage==='eo'?<p>顶层转动只会换位置。中层转四分之一圈，会把里面四条棱的好坏互换。所以最后要把四条坏棱都送进中间一列。</p>:
        stage==='lr'?<p>怎么同时接住两条棱？先把它们藏到底面。中层转半圈时，下前会去上后，下后会去上前。先把同色的两个角转到对面等它。</p>:
        <p>先送下前，再送下后。要送的棱就在正上方，先上下换。它在斜上方，就先把顶层转半圈。两种顺序都能让左右两面在这组结束时拼回来。</p>}
      <b>{lesson?'先看本课，再换个例子试试':'选个例子，看看怎么摆'}</b>
      <div className="ed-options">{examples.map(({label},i)=><button key={label} aria-pressed={i===index} onClick={()=>select(i)}>{label}{lesson&&i===current&&<small>本课</small>}</button>)}</div>
      <EdgePlan key={stage+index} stage={stage} scheme={scheme} cube={examples[index].cube}/>
      {lesson&&stage==='eo'&&index===current&&<p>图里六格都打勾，翻棱就完成了。3D 演示最后还会做一次 U′，把顶角和桥对齐，方便接着学下一步。</p>}
      <MoveKey/>
      <button className="ed-back" onClick={close}>收起图解</button>
    </div>}
  </section>
}

export function MoveKey(){
  return <details className="ed-key"><summary>U、M 怎么转？</summary>
    <p>从正面看，U 把顶层前排往左拨，M 把中间一列往下卷。带 ′ 就反过来，带 2 就转半圈。</p>
    <p>想把前面上下两条棱交换，用 M′ U2 M。换后面这两条，用 M U2 M′。做完，顶层左右两条棱也会互换，四个角会跟着转半圈。</p>
  </details>
}
