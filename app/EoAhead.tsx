import { useEffect, useMemo, useState } from 'react'
import { ArrowRight, Box, RotateCcw } from 'lucide-react'
import { CubeView, home, type Camera } from './CubeView'
import { Header, Transport } from './controls'
import type { Settings } from './Library'
import { PhysicalSetup } from './PhysicalSetup'
import { Checkpoint } from './Checkpoint'
import { timeline, type Scheme } from './cube'
import { usePlayer } from './player'
import { eoState, epDone, lrDone } from './lse'
import { pieceName, sample, slot } from './labModel'
import { checkPrediction, choices, lessonsAhead, place, positions, type Ahead, type Direction } from './eoAheadModel'
import { read, write } from './progress'

const key='advanced.eo.1'
const cameras:[string,Camera][]=[['正面',[0,15]],['俯视',[0,80]],['底面',[0,-70]],['背面',[165,24]],['侧面',[84,-15]]]
const results=['首答正确','提示后完成','纠正后完成','对照学习'] as const
type Result=typeof results[number]
type Self='实物自评正确'|'实物需重练'
const roundKey=(i:number)=>key+'.'+i

export function EoAhead(settings:Settings) {
  const [index,setIndex]=useState(()=>{
    const i=read<number>(key)
    return i!==undefined&&Number.isInteger(i)&&lessonsAhead[i]?i:0
  })
  return <Round key={index} {...settings} index={index} choose={i=>{
    write(key,i);setIndex(i);window.scrollTo({top:0})
  }}/>
}

type Saved={found:boolean;hint:boolean;missed:boolean;result?:Result;self?:Self;physical:boolean;setupStep:number;
  answers:string[];direction?:Direction;lane?:number;step:number}
function Round({scheme:s,change,index,choose}:Settings&{index:number;choose:(i:number)=>void}) {
  const q=lessonsAhead[index],dual=q.targets.length===2
  const [saved]=useState(()=>read<Saved>(roundKey(index)))
  const [found,setFound]=useState(saved?.found===true)
  const [hint,setHint]=useState(saved?.hint===true)
  const [missed,setMissed]=useState(saved?.missed===true)
  const [result,setResult]=useState<Result|undefined>(saved?.result&&results.includes(saved.result)?saved.result:undefined)
  const [self,setSelf]=useState<Self|undefined>(saved?.self)
  const [physical,setPhysical]=useState(saved?.physical===true)
  const [inspect,setInspect]=useState(false)
  const [camera,setCamera]=useState<Camera>(home)
  const [picked,setPicked]=useState<string[]>([])
  const [answers,setAnswers]=useState<string[]>(()=>Array.isArray(saved?.answers)&&saved.answers.length<=q.targets.length*2?
    saved.answers.map(a=>typeof a==='string'&&Object.hasOwn(positions,a)?a:''):[])
  const [direction,setDirection]=useState<Direction|undefined>(saved?.direction&&choices.includes(saved.direction)?saved.direction:undefined)
  const [error,setError]=useState('')
  const [lane,setLane]=useState<number|undefined>(result&&(saved?.lane===0||saved?.lane===1)?saved.lane:undefined)
  const source=useMemo(()=>({name:'预看顶棱',setup:q.setup,targets:['UF','DF']}),[q])
  const setup=usePlayer(q.setup,1100,Number.isInteger(saved?.setupStep)?saved!.setupStep:0)
  const restored=result&&Number.isInteger(saved?.step)?saved!.step:0
  const p=usePlayer(q.lanes[0].moves,450,lane===undefined?restored:q.lanes[0].moves.length)
  const selected=q.lanes[lane??0]
  const follow=usePlayer(selected.finish,400,lane===undefined?0:restored)
  const finishFrames=useMemo(()=>timeline(selected.end,selected.finish),[selected])
  const playing=physical?setup:lane===undefined?p:follow
  const setupStep=Math.round(setup.time)
  const step=Math.round(lane===undefined?p.time:follow.time)
  useEffect(()=>write(roundKey(index),{found,hint,missed,result,self,physical,setupStep,answers,direction,lane,step}),
    [found,hint,missed,result,self,physical,setupStep,index,answers,direction,lane,step])
  const header=<Header scheme={s} change={change} title="EO → 左右顶棱" pause={playing.pause} midSetup={physical&&setup.time>0}/>
  if(physical)return <>{header}<main className="wrap unit-setup">
    <PhysicalSetup lesson={source} scheme={s} player={setup} onBack={()=>{setup.pause();setPhysical(false)}}
      onReady={()=>{setPhysical(false);setInspect(true);window.scrollTo({top:0})}}/>
  </main></>
  function pick(id:string){
    setError('')
    setPicked(prev=>prev.includes(id)?prev.filter(k=>k!==id):[...prev,id].slice(-q.targets.length))
  }
  function verify(){
    if(!found) {
      if(q.targets.every(id=>picked.includes(id))){setFound(true);setError('');return}
      setMissed(true);setError(`看两张贴纸，不要看槽位。先找${s.U}和${s.R}在一起的双色块${dual?`，再找${s.U}${s.L}棱`:''}。`)
      return
    }
    if(!direction)return
    const why=checkPrediction(q,{landings:answers,direction})
    if(why){setMissed(true);setError(why);return}
    reveal(missed?'纠正后完成':hint?'提示后完成':'首答正确')
  }
  function reveal(mark:Result) {
    setResult(mark);setError('');p.play(false,true)
    window.scrollTo({top:0})
  }
  function reset() {
    p.seek(0);follow.seek(0);setup.seek(0);setLane(undefined)
    setPicked([]);setAnswers([]);setDirection(undefined);setError('')
    setFound(false);setHint(false);setInspect(false);setMissed(true);setResult(undefined);setSelf(undefined)
    window.scrollTo({top:0})
  }
  const goal=q.goal==='top'?'回到顶层，与左目标一起接上顶角':'留在底层，准备下一次借位'
  const focus=!!result||hint
  return <>{header}<main className="wrap lesson ahead">
    <a href="#advanced" className="text-link">← 进阶教学</a>
    <div className="row unit-head">
      <b>EO → LR · {index+1} / {lessonsAhead.length}</b>
      <select aria-label="选择衔接题" value={index} onChange={e=>choose(Number(e.target.value))}>
        {lessonsAhead.map((l,i)=><option key={l.title} value={i}>{l.title}</option>)}
      </select>
    </div>
    <div className="desk">
      <section className="viewer">
        <div className="stage">
          <div className="stage-top row">
            <b>{!result?found?'停在题面 · 先预测':'轻点贴纸 · 找目标':lane===undefined?'同步比较':'接着走 · '+selected.direction+' 之后'}</b>
            <button className="reset" onClick={()=>setCamera(home)}><RotateCcw/>复位视角</button>
          </div>
          <div className="models">
            {(!result||lane!==undefined?[selected]:q.lanes).map(l=>{
              const compare=!!result&&lane===undefined
              const scene=lane!==undefined?sample(finishFrames,l.finish,follow.time):sample(l.frames,l.moves,p.time)
              return <div key={l.direction} className={compare?'duo':'ahead-single'}>
                {compare&&<span>{l.moves.join(' ')}</span>}
                <CubeView scheme={s} cube={scene.cube} move={scene.move} progress={scene.progress}
                  camera={camera} onCamera={setCamera} targets={focus?q.targets:[]} small={compare} callouts={false}
                  onPick={!result&&!found?pick:undefined} selected={!result&&!found?picked:[]}
                  aids={{labels:focus,focus,xray:focus,trail:!!result}}/>
              </div>
            })}
          </div>
          <div className="view-row row"><span>拖动换视角</span><div className="views">
            {cameras.map(([name,cam])=><button key={name} onClick={()=>setCamera(cam)}>{name}</button>)}
          </div></div>
        </div>
        {result?<Transport p={playing} moves={lane===undefined?q.lanes[0].moves:selected.finish}/>:
          <div className="still"><button className="link" onClick={()=>{setup.seek(0);setPhysical(true);window.scrollTo({top:0})}}>
            <Box/>从复原态摆实物 · {q.setup.length} 手</button></div>}
        {lane!==undefined&&<p className="readout">{follow.time===follow.end?'六面已复原':`参考收尾 · ${selected.finish.join(' ')}`}</p>}
      </section>
      <section className="panel">
        <div className="eyebrow">{result??(found?'第二步 · 先想再转':'第一步 · 认块不认槽')}</div>
        <h1>{q.title}</h1>
        {!result?<><p>右目标是{pieceName('RU',s)}{dual?`，左目标是${pieceName('LU',s)}`:''}。{q.lead.length?`先在脑中做 ${q.lead[0]}，再比较两个方向。`:''}怎样让右目标{goal}？</p>
          {!found?<p>{inspect?'用手里的魔方预测，或者在图上点出目标。':`转动视角，点出${dual?'这两枚棱':'右目标棱'}。`} 已选 {picked.length}/{q.targets.length}</p>:
          <div className="ahead-inputs">
            {q.lanes.map((l,i)=><fieldset key={l.direction}><legend>{l.moves.join(' ')} 之后</legend>
              {q.targets.map((id,j)=>{
                const k=q.targets.length*i+j
                return <label key={id}>{j?'左':'右'}目标
                  <select value={answers[k]??''} onChange={e=>{
                    const next=answers.slice();next[k]=e.target.value;setAnswers(next);setError('')
                  }}>
                    <option value="">落在哪？</option>
                    {Object.keys(positions).map(pos=><option key={pos} value={pos}>{place(pos)}</option>)}
                  </select>
                </label>
              })}
            </fieldset>)}
            <div className="row">最后一手选
              {choices.map(m=><button className="secondary" aria-pressed={direction===m} key={m}
                onClick={()=>{setDirection(m);setError('')}}>{m}</button>)}
            </div>
          </div>}
          {error&&<p className="feedback" role="status">{error}</p>}
          <button className="primary" disabled={found?!direction||answers.filter(Boolean).length!==q.targets.length*2:picked.length!==q.targets.length}
            onClick={verify}>{found?'核对预测':'核对选块'}</button>
          {hint&&<p className="feedback">已标出目标。M 让前列向下卷，M′ 反过来。只在中间那一圈追，左右槽不会跟着 M 走。</p>}
          <div className="row">
            <button className="link" disabled={hint} onClick={()=>setHint(true)}>给个提示</button>
            <button className="link" onClick={()=>reveal('对照学习')}>直接看对照</button>
          </div>
          <details open={inspect||undefined}><summary>用实物口答</summary>
            <p>先说出两路的落点，再试一手。换路线前请退回题面，点下方按钮核对。</p>
            <button className="secondary" onClick={()=>reveal('对照学习')}>说完了，看结果</button>
          </details></>:<>
          <Comparison q={q} s={s} lane={lane} follow={i=>{
            p.seek(p.end);follow.seek(0);setLane(i);window.scrollTo({top:0})
          }}/>
          {lane!==undefined&&<>
            <Checkpoint scheme={s} storageKey={'ahead.'+index} setup={[...q.setup,...selected.moves]}
              pause={()=>follow.seek(0)} label="从翻好棱后接管" evaluate={c=>epDone(c)?{ok:true,message:'六面已复原。'}:
                lrDone(c)?{ok:true,message:'左右顶棱和顶角接好了。再看末四棱与中心。'}:{ok:false,message:'再核对 EO、中心轴和左右棱是否与顶角一起接上桥。'}}/>
            <button className="secondary" onClick={()=>follow.play(false,true)}>播放这一路的收尾</button>
            <button className="link" onClick={()=>{follow.pause();setLane(undefined);p.play(false,true)}}>再看同步对照</button>
          </>}
          <div className="row ahead-self">
            {(['实物自评正确','实物需重练'] as const).map(x=><button key={x} className="link" aria-pressed={self===x} onClick={()=>setSelf(self===x?undefined:x)}>{x}</button>)}
          </div>
          {index<lessonsAhead.length-1?<button className="primary" onClick={()=>choose(index+1)}>下一题 · {lessonsAhead[index+1].title}<ArrowRight/></button>:
            <a className="primary" href="#challenge">换新打乱，试一次整解 <ArrowRight/></a>}
          <button className="link" onClick={reset}>遮住答案重练</button>
        </>}
        <div className="related"><a href="#eo/compare">复习 EO</a><a href="#lr/diagonal">左右顶棱</a><a href="#solve/eo">看整解岔路</a></div>
      </section>
    </div>
  </main></>
}

function Comparison({q,s,lane,follow}:{q:Ahead;s:Scheme;lane?:number;follow:(i:number)=>void}) {
  return <>
    <p>最后一手前，右目标在{place(slot(q.lanes[0].frames.at(-2)!,'RU'))}。四坏都在中层，两路都能翻好，中心也都回到{s.U}{s.D}轴。</p>
    {q.lanes.map((l,i)=><button key={l.direction} className="secondary ahead-route" aria-pressed={lane===i} onClick={()=>follow(i)}>
      <b>{l.direction} · {l.correct?'符合本题目标':'EO 也正确'} · 顶中心{s[eoState(l.end).top]}</b>
      <span>右 → {place(l.right)}　左 → {place(l.left)}　接着走 →</span>
    </button>)}
    <p>{q.goal==='top'?'这次把目标留在底下反而要再提一次。送回顶层，左右目标刚好都接上顶角，只差转 U 对齐。':
      '留底只是在给借位法做准备，不保证整解最短。点一路，先接管试着完成左右顶棱，再看参考收尾。'}</p>
  </>
}
