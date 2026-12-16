import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, Check, Eye, RotateCcw } from 'lucide-react'
import { apply, solved, timeline } from './cube'
import { CubeView, home, type Camera } from './CubeView'
import { Dot, Header, Transport } from './controls'
import { Checkpoint } from './Checkpoint'
import { examples, type Example } from './examplesData'
import type { Settings } from './Library'
import { usePlayer } from './player'
import { read, write } from './progress'
import { describeMove, inverseMove } from './setup'
import { solveLandmarks } from './solve'
import './solve.css'
import './examples.css'

export { examples }

const stepKey=(id:string)=>`examples.step.${id}`
function savedStep(e:Example) {
  const step=read<number>(stepKey(e.id))
  return typeof step==='number'&&Number.isInteger(step)&&step>=0&&step<=e.moves.length?step:0
}

export function Examples({scheme,change,id}:Settings&{id?:string}) {
  const list=useMemo(()=>examples(scheme),[scheme])
  const example=list.find(e=>e.id===id)
  if(example)return <Playback key={example.id} example={example} scheme={scheme} change={change}/>
  return <>
    <Header title="整解示例" scheme={scheme} change={change} pause={()=>{}}/>
    <main className="wrap examples library">
      <span className="eyebrow">ROUX · 整解示例</span>
      <h1>换个打乱，看每一步怎么选</h1>
      <p>两组教学打乱都从六面复原开始。先看局面，想好下一手再播放。停在整步时，可以自己接着转。</p>
      <div className="example-shelf">
        {list.map((e,i)=>{
          const setup=e.stages[0],step=savedStep(e)
          return <a key={e.id} href={'#examples/'+e.id} className="example-card">
            <div className="stage" aria-hidden="true">
              <CubeView cube={apply(solved,setup.moves)} camera={home} onCamera={()=>{}} scheme={scheme}
                progress={0} targets={[]} aids={{focus:false,xray:false,trail:false,labels:false}}/>
              <span>示例 0{i+1} · 打乱后</span>
            </div>
            <div className="example-info">
              <small>打乱 {setup.end} 手 · 复原 {e.moves.length-setup.end} 手</small>
              <h2>{e.title}</h2>
              <p>{e.intro}</p>
              <b>{step===e.moves.length?'回看终局':step?`从第 ${step} 手继续`:'从复原态开始'}<ArrowRight/></b>
            </div>
          </a>
        })}
      </div>
      <a href="#solve" className="text-link">回到原教程的完整复原 →</a>
    </main>
  </>
}

const views:[string,Camera][]=[['左前',home],['右前',[36,26]],['俯视',[0,80]],['底面',[-32,-55]],['背面',[145,22]]]

function Playback({example,scheme,change}:Settings&{example:Example}) {
  const {stages,moves}=example
  const frames=useMemo(()=>timeline(solved,moves),[moves])
  const [initial]=useState(()=>savedStep(example))
  const [stops,setStops]=useState(true)
  const [labels,setLabels]=useState(true)
  const [camera,setCamera]=useState<Camera>(home)
  const viewer=useRef<HTMLDivElement>(null)
  const p=usePlayer(moves,stops?600:0,initial)
  const step=Math.round(p.time)
  const done=p.time===p.end
  const stopped=!p.playing&&Number.isInteger(p.time)
  const i=p.reverse?Math.ceil(p.time)-1:Math.min(Math.floor(p.time),moves.length-1)
  const stage=stages.find(s=>i<s.end)!
  const checked=stages.find(s=>p.time===s.end)
  const move=p.reverse?inverseMove(moves[i]):moves[i]
  useEffect(()=>{write(stepKey(example.id),step)},[example.id,step])

  function play(reverse=false) {
    if(reverse||!stops){p.play(reverse);return}
    const from=done?0:p.time
    p.playTo(stages.find(s=>s.end>from)!.end,from)
  }
  function revealViewer() {
    if(viewer.current&&viewer.current.getBoundingClientRect().top<0)viewer.current.scrollIntoView?.({block:'start'})
  }
  function seek(t:number) {
    p.seek(t)
    revealViewer()
  }
  return <>
    <Header title={example.title} scheme={scheme} change={change} pause={p.pause} midSetup={p.time>0}/>
    <main className="wrap solve example-play" data-example={example.id} data-stage={stage.id} data-time={p.time}>
      <div className="example-heading">
        <a href="#examples"><ArrowLeft/>整解示例</a>
        <h1>{example.title}</h1>
      </div>
      <nav className="solve-nav" aria-label="示例阶段">
        {stages.map((s,j)=><button key={s.id} data-stage={s.id} aria-label={s.name}
          aria-current={s===stage?'step':undefined} onClick={()=>seek(s.begin)}>
          <span>{j}</span>{j<4?s.name:<><b>{s.id.toUpperCase()}</b><em>{s.name}</em></>}
        </button>)}
      </nav>
      <div className="desk">
        <div className="viewer" ref={viewer} data-single-pass={stops}>
          <div className="stage">
            <div className="stage-top row">
              <div className="solve-hold">
                <b><Dot color={scheme.D}/>{scheme.D}底</b>
                <b><Dot color={scheme.L}/>{scheme.L}左</b>
                <b><Dot color={scheme.F}/>{scheme.F}前</b>
              </div>
              <button className="reset" aria-label="复位视角" onClick={()=>setCamera(home)}><RotateCcw/><span>复位视角</span></button>
            </div>
            <div className="models">
              <CubeView cube={done?frames[p.end]:frames[i]} scheme={scheme} camera={camera} onCamera={setCamera}
                move={done?undefined:moves[i]} progress={done?0:p.time-i} callouts={false} targets={stage.targets}
                aids={{trail:true,focus:false,labels,xray:false,eo:labels&&stage.id==='eo'&&Number.isInteger(p.time)}}/>
            </div>
            <div className="view-row row">
              <span>拖动只换视角</span>
              <div className="views">{views.map(([name,cam])=><button key={name}
                aria-pressed={cam[0]===camera[0]&&cam[1]===camera[1]} onClick={()=>setCamera(cam)}>{name}</button>)}</div>
            </div>
            <div className="solve-caption" aria-live="polite">
              {done?<><Check/>示例已复原 · 翻看六面</>:<>
                <span>{stage.name} · {p.reverse?'退回':Number.isInteger(p.time)?'下一手':'跟转'}</span>
                <strong>{move}</strong>{describeMove(move)}
              </>}
            </div>
          </div>
          <Transport p={{...p,play}} moves={moves}/>
          <div className="tools">
            <button aria-pressed={stops} onClick={()=>{p.pause();p.setLoop(false);setStops(!stops)}}>每段暂停</button>
            <button aria-pressed={labels} onClick={()=>setLabels(!labels)}><Eye/>贴纸字</button>
            <button onClick={()=>seek(0)}><RotateCcw/>从头打乱</button>
          </div>
        </div>
        <section className="panel">
          {stopped&&checked&&<div className="solve-check" role="status">
            <b><Check/>{checked.name}结束 · 停下核对</b><p>{checked.check}</p>
          </div>}
          <div className="solve-meta row">
            <b>{stage.name}{stage.id!=='setup'&&' · '+stage.id.toUpperCase()}</b>
            <span>全程 {Math.floor(p.time)} / {p.end} 手</span>
          </div>
          <h2>{done?'试着自己走一遍':stage.title}</h2>
          {done?<div className="example-end">
            <p>回到一个停点，换一种走法。对比下一段的起手局面，看看多动了哪几块。</p>
            <a className="primary" href="#examples">再选一个示例<ArrowRight/></a>
          </div>:<>
            <div className="solve-guide">
              <p><b>段首观察</b>{stage.observe}</p>
              <p><b>这样走</b>{stage.decision}</p>
              <p><b>{stage.id==='setup'?'只看演示':'换条路呢'}</b>{stage.alternative}</p>
            </div>
            <div className="steps-title row"><span>本段手顺</span><small>点一组回到组首</small></div>
            <div className="solve-groups">
              {stage.groups.map((g,j)=><button key={g.from} aria-current={i>=g.from&&i<g.to?'step':undefined}
                onClick={()=>seek(g.from)}>
                <span>第 {j+1} 组</span>
                <code>{g.moves.map((m,k)=><b key={k} className={i===g.from+k?'active':''}>{m}</b>)}</code>
              </button>)}
            </div>
            <button className="primary" disabled={p.playing} onClick={()=>{p.playTo(stage.end);revealViewer()}}>
              播放到{stage.name}结束<ArrowRight/>
            </button>
          </>}
          {stopped?<Checkpoint scheme={scheme} setup={moves.slice(0,Math.round(p.time))}
            storageKey={'examples.'+example.id} pause={p.pause}/>:
            !p.playing&&<button className="link" onClick={()=>seek(step)}>停到最近整步，自己接着转</button>}
          {stopped&&step>0&&!done&&checked?.id!=='setup'&&<p className="solve-tip">第 {step} 手后 · {solveLandmarks(frames[step],scheme)}</p>}
          <p className="solve-tip">实物从六面复原开始，按上方持方逐手跟转。跳段、换色或恢复进度后请先核对实物；对不上时还原实物，再点「从头打乱」。</p>
          <p className="solve-tip">关闭「每段暂停」后，点播放可连续看完整条路线。</p>
          <div className="solve-links">
            {stage.id!=='setup'&&<a href={'#'+stage.id}>补课 · {stage.name}</a>}
            <a href="#basics">转动记号</a><a href="#cards">公式速查</a>
          </div>
        </section>
      </div>
    </main>
  </>
}
