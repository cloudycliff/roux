import {ViewBar,ResetView} from './CubeControls'
import { useMemo, useState } from 'react'
import { Check, Hand } from 'lucide-react'
import { solved, timeline, type Cube, type Move, type Scheme } from './cube'
import { CubeView, type Camera } from './CubeView'
import { Manual } from './controls'
import { usePractice } from './practice'
import { fields, fieldNames, limit, parseProgram, type Field, type Program, type Experiment } from './labModel'
import { Readout } from './LabNotes'

export const strings=({setup,A,B}:Program)=>({setup:setup.join(' '),A:A.join(' '),B:B.join(' ')})
export function Editor({program,commit,pause,manual,whole,draft,setDraft}:{
  program:Program;commit:(next:Program)=>void;pause:()=>void;manual:(field:Field)=>void;whole:boolean
  draft:Record<Field,string>;setDraft:(next:Record<Field,string>)=>void
}) {
  const [error,setError]=useState('')
  const dirty=fields.some(k=>draft[k]!==program[k].join(' '))
  return <form className="lab-editor" onSubmit={e=>{
    e.preventDefault()
    pause()
    const result=parseProgram(draft)
    if(!result.program){setError(result.error);return}
    commit(result.program)
  }}>
    {fields.map(k=><div key={k}>
      <div className="row">
        <label htmlFor={'lab-'+k}>{fieldNames[k]}</label>
        <button type="button" className="link" disabled={dirty||!whole} onClick={()=>manual(k)}>
          <Hand/>{k==='setup'?'手动改起点':`从当前步改 ${k}`}
        </button>
      </div>
      <textarea id={'lab-'+k} rows={1} spellCheck={false} autoComplete="off" autoCapitalize="off"
        placeholder={k==='setup'?'留空从复原态开始':'留空保持起点不动'}
        value={draft[k]} onFocus={pause} onChange={e=>{setDraft({...draft,[k]:e.target.value});setError('')}}/>
    </div>)}
    {error&&<p className="feedback" role="alert">{error}原局面和路线未变。</p>}
    {dirty&&<>
      <div className="lab-apply">
        <button type="button" className="link" onClick={()=>{setDraft(strings(program));setError('')}}>放弃草稿</button>
        <button className="primary"><Check/>应用并回到起点</button>
      </div>
      <p>草稿只在此处保留。请先应用或放弃，再手动转层。</p>
    </>}
    <p>动作间加空格，如 R U R′ U2。支持 U D L R F B M E S、宽转 r 和整转 z，每栏最多 {limit} 手。</p>
  </form>
}

export function TurnEditor({id,scheme,field,program,start,step,camera,onCamera,cancel,commit,tracked}:{
  id:Experiment;scheme:Scheme;field:Field;program:Program;start:Cube;step:number
  camera:Camera;onCamera:(value:Camera)=>void;cancel:()=>void;commit:(next:Program)=>void;tracked:string[]
}) {
  const setup=field==='setup',origin=setup?solved:start
  const [prefix]=useState(()=>program[field].slice(0,setup?undefined:step))
  const [drag,setDrag]=useState(false)
  const trial=usePractice(origin,true,{start:origin,history:prefix})
  const {pending,history}=trial.attempt!
  const frames=useMemo(()=>timeline(origin,history),[origin,history])
  const full=history.length>=limit
  function turn(m:Move) {
    if(full||pending)return
    trial.turn(m)
  }
  return <div className="desk">
    <div className="viewer">
      <div className="stage">
        <div className="row stage-top">
          <b>手动编辑 · {fieldNames[field]}</b>
          <ResetView reset={()=>onCamera([-34,27])}/>
        </div>
        <div className="models">
          <CubeView camera={camera} onCamera={onCamera} scheme={scheme} cube={trial.cube}
            move={pending} progress={trial.fraction} targets={tracked}
            aids={{focus:true,labels:true,xray:false,trail:true}}
            onTurn={drag&&!pending&&!full?turn:undefined}/>
        </div>
        <ViewBar camera={camera} setCamera={onCamera}/>
        <div className="lab-caption">{drag?'拖贴纸转层，拖空白处换视角':'拖动只换视角，点下方按键转层'} · {history.length} 手</div>
      </div>
      <Manual extended busy={!!pending} history={history} drag={drag} toggleDrag={()=>setDrag(!drag)}
        turn={turn} undo={trial.undo} redo={trial.canRedo?trial.redo:undefined}
        reset={()=>trial.begin(origin)} back={cancel} backLabel="取消编辑"/>
      {full&&<p role="status" className="feedback">已满 {limit} 手，请撤销后再试。</p>}
    </div>
    <section className="panel">
      <div className="eyebrow"><Hand/>编辑草稿 · 尚未应用</div>
      <h2>{setup?'两条路线共用这个起点':`接着第 ${prefix.length} 手，试一条新路`}</h2>
      <p>{setup?'从原打乱末尾继续转。应用后两条手顺不变，都会从新局面出发。':
        `应用后将用下面的完整手顺替换路线 ${field}，原来第 ${prefix.length} 手之后的动作不会保留。另一条路线不变。`}</p>
      <p>「重试」清空本栏草稿。取消编辑可以保留原题。</p>
      <code className="lab-draft">{history.join(' ')||'空手顺'}</code>
      <button className="primary" disabled={!!pending} onClick={()=>commit({...program,[field]:history})}>
        <Check/>应用{fieldNames[field]}，回到起点
      </button>
      {!pending&&<Readout id={id} frames={frames} step={history.length} scheme={scheme}
        tracked={tracked} label={setup?'新起点':'当前局面'}/>}
    </section>
  </div>
}
