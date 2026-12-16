import { useEffect, useMemo, useState } from 'react'
import { ArrowLeft, Check, RotateCcw } from 'lucide-react'
import { CubeView, home, type Camera } from './CubeView'
import { Dot, Manual } from './controls'
import { bridges } from './bridges.ts'
import { cmll } from './cmll.ts'
import { lse } from './lse.ts'
import { dot, find, type Cube, type Face, type Move, type Scheme } from './cube.ts'
import { usePractice } from './practice'
import { read } from './progress.ts'
import { solveLandmarks, solveVersion, type Branch, type solveRoute } from './solve.ts'

type Stage=ReturnType<typeof solveRoute>['stages'][number]
type Trials={version:number,last:number|null,histories:Record<number,Move[]>}

export const trialKey=(id:string,branch:Branch)=>`solve.trials.${id}.${branch}`

// Rebuild from the authored whole frame. Never load cube coordinates or a
// pending animation from storage, and never share a history across forks.
export function readTrials(stage:Stage,branch:Branch):Trials {
  const data=read<Trials>(trialKey(stage.id,branch))
  const histories:Trials['histories']={}
  if(data?.version===solveVersion && data.histories) {
    for(let i=0;i<stage.frames.length;i++) {
      const h=data.histories[i]
      if(Array.isArray(h)&&h.length<=4096&&h.every(m=>typeof m==='string'&&/^[UDRLFBMESrz]['2]?$/.test(m)))
        histories[i]=h
    }
  }
  const last=data?.last
  return {version:solveVersion,histories,last:last!=null&&Number.isInteger(last)&&histories[last]?last:null}
}

const views:[string,Camera][]=[['左前',home],['右前',[36,26]],['俯视',[0,80]],['底面',[-32,-50]],['背面',[145,22]]]

export function SolveGrip({scheme:{D,L,F,B,U},setup}:{scheme:Scheme,setup:boolean}) {
  return <div className="solve-hold">
    {setup?'打乱拿法':'复原目标'}
    {(setup?[['顶',L],['前',B],['左',U]] as const:[['底',D],['左',L],['前',F]] as const).map(([side,color])=>
      <b key={side}><Dot color={color}/>{color}{side}</b>)}
  </div>
}

export function SolveViews({camera,setCamera,drag=false}:{camera:Camera,setCamera:(v:Camera)=>void,drag?:boolean}) {
  return <div className="view-row row">
    <span>{drag?'拖贴纸转层':'拖动只换视角'}</span>
    <div className="views">{views.map(([label,cam])=>
      <button key={label} onClick={()=>setCamera(cam)} aria-pressed={cam[0]===camera[0]&&cam[1]===camera[1]}>{label}</button>)}</div>
  </div>
}

function stageGoal(stage:Stage,scheme:Scheme) {
  const {id}=stage
  if(id==='setup') {
    const target=stage.frames.at(-1)!
    return {
      check:`按打乱拿法转到示例局面。${solveLandmarks(target,scheme)}`,
      assess(cube:Cube) {
        const missing=target.filter(q=>Object.entries(q.stickers).some(([f,n])=>
          dot(n,find(cube,q.id).stickers[f as Face]!)!==1))
        if(!missing.length)return {ok:true,message:'打乱局面与示例完全一致，换向留到左桥段。'}
        const piece=[...missing[0].id].map(f=>scheme[f as Face]).join('')
        return {ok:false,message:`还有 ${missing.length} 块的位置或朝向不同。先对照示例末尾的${piece}块。`}
      },
    }
  }
  // Use the same state checks as the standalone practice tasks (not the
  // intermediate recognition questions, or a comparison to the sample moves).
  const units=id==='fb'||id==='sb'?bridges(scheme):id==='cmll'?cmll(scheme):lse(scheme)
  const goal=units.find(u=>u.topic===id&&u.blind)!
  // The standalone bridge introductions describe a different scramble.
  const check=id==='fb'?`左侧下两排全${scheme.L}，前沿${scheme.F}、后沿${scheme.B}、底沿${scheme.D}。`:
    id==='sb'?`保持左桥完整，右侧下两排全${scheme.R}，两边的前后角和底棱都要对齐。`:goal.check
  return {check,assess:goal.assess}
}

type TrialProps={
  stage:Stage,scheme:Scheme,branch:Branch,origin:number,history:Move[],demoStep:number,
  commit:(history:Move[])=>void,back:()=>void,labels:boolean,initialCamera:Camera
}

export function SolveTrial({stage,scheme,branch,origin,history:saved,demoStep,commit,back,labels,initialCamera}:TrialProps) {
  const start=stage.frames[origin]
  const trial=usePractice(start,true,{start,history:saved})
  const {history,pending}=trial.attempt!
  const [camera,setCamera]=useState(initialCamera)
  const [drag,setDrag]=useState(false)
  const [checked,setChecked]=useState(false)
  const goal=useMemo(()=>stageGoal(stage,scheme),[stage,scheme])
  const result=checked&&!pending?goal.assess(trial.cube,history,false):null
  const setup=stage.id==='setup'||(stage.id==='fb'&&origin===0&&!history.some(m=>m.startsWith('z')))
  useEffect(()=>commit(history),[commit,history])

  function turn(move:Move) {setChecked(false);trial.turn(move)}
  function reset() {
    setChecked(false)
    trial.begin(start)
    setCamera(initialCamera)
  }
  return <div className="desk solve-trial" data-origin={origin}>
    <div className="viewer">
      <div className="stage">
        <div className="stage-top row">
          <button className="link" onClick={back}><ArrowLeft/>回演示</button>
          <b>自己试 · {stage.name}</b>
          <button className="reset" aria-label="复位视角" onClick={()=>setCamera(initialCamera)}><RotateCcw/><span>复位视角</span></button>
        </div>
        <SolveGrip scheme={scheme} setup={setup}/>
        <div className="models">
          <CubeView scheme={scheme} cube={trial.cube} move={pending} progress={trial.fraction}
            camera={camera} onCamera={setCamera} onTurn={drag&&!pending?turn:undefined}
            targets={[]} aids={{focus:false,labels,trail:false,xray:false}}/>
        </div>
        <SolveViews camera={camera} setCamera={setCamera} drag={drag}/>
        <div className="solve-caption">{origin===0?'从段首':`从第 ${origin} 手后`}接管 · 已转 {history.length} 手</div>
      </div>
      <Manual extended busy={!!pending} history={history} drag={drag} toggleDrag={()=>setDrag(!drag)}
        turn={turn} undo={()=>{setChecked(false);trial.undo()}}
        redo={trial.canRedo?()=>{setChecked(false);trial.redo()}:undefined}
        reset={reset} back={back}/>
    </div>
    <section className="panel">
      <div className="row solve-meta"><b>虚拟练习{['eo','lr','ep'].includes(stage.id)&&` · 5${branch}`}</b>
        <span>演示暂停在 {demoStep} / {stage.moves.length} 手</span>
      </div>
      <h1>{stage.name} · 本段目标</h1>
      <p>{goal.check}</p>
      <button className="primary submit-unit" disabled={!!pending} onClick={()=>setChecked(true)}><Check/>检查当前局面</button>
      {result&&<p role="status" className={'feedback '+(result.ok?'ok':'')}>{result.message}</p>}
      <p className="solve-tip">只检查本段目标，走法可以不同。重试回到接管点；回演示保留你的手顺，不会把新局面接到示例里。</p>
      <details className="solve-recover">
        <summary>我的手顺 · {history.length} 手</summary>
        <code>{history.join(' ')||'还没有转动'}</code>
      </details>
      <div className="solve-links">
        {stage.id!=='setup'&&<a href={`#${stage.id}`}>补课 · {stage.name}</a>}
        <a href="#cards">查公式卡</a><a href="#basics">转动记号</a>
      </div>
    </section>
  </div>
}
