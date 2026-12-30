import {useMemo,useState} from 'react'
import {at,timeline,type Cube} from './cube'
import {bridgeCube,bridgePath,classifyBridge} from './bridgeStudy'
import {bridgesByStep} from './bridgeLookup'
import {BridgeChange,Locate,type BlockProps} from './BridgeDiagram'
import {CubeView,home,type Camera} from './CubeView'
import {ResetView,Transport,ViewBar} from './CubeControls'
import {usePlayer} from './player'
import {describeMove} from './setup'

function Trace({stage,scheme,cube}:BlockProps&{cube:Cube}){
  const steps=useMemo(()=>bridgePath(stage,cube,scheme),[stage,cube,scheme])
  const targets=bridgesByStep[stage]
  const moves=useMemo(()=>steps.flatMap(b=>b.moves),[steps])
  const frames=useMemo(()=>timeline(cube,moves),[cube,moves])
  const [camera,setCamera]=useState<Camera>(home)
  const p=usePlayer(moves,560)
  let n=0
  const sections=steps.map(b=>{const from=n;n+=b.moves.length;return {...b,from,to:n}})
  const step=sections.find(b=>p.time<=b.to)!
  const move=moves[Math.floor(p.time)]
  return <div className="bridge-trace">
    <p><strong>{classifyBridge(stage,cube,scheme)}</strong></p>
    {step&&<>
      <p>只对照描边的块。其余颜色可以和实物不同。</p>
      <CubeView {...at(frames,moves,p.time)} scheme={scheme} camera={camera} onCamera={setCamera} targets={targets} selected={targets}
        aids={{focus:true,labels:false,xray:false,trail:true}}/>
      <ViewBar camera={camera} setCamera={setCamera}><ResetView reset={()=>setCamera(home)}/></ViewBar>
      <Transport p={p} moves={moves} showMoves playSegment={()=>{
        const next=sections.find(b=>p.time<b.to)??sections[0]
        p.playTo(next.to,p.time===p.end?0:p.time)
      }}>{move?describeMove(move):'完成，请核对实物和之前拼好的块。'}</Transport>
      {sections.map((b,i)=><button key={i} aria-current={step===b?'step':undefined} onClick={()=>p.playTo(b.to,b.from)}>
        {i+1}. {b.title}<code>{b.moves.join(' ')}</code></button>)}
      <p>{step.why}</p><p>{step.body}</p>
      <BridgeChange stage={stage} scheme={scheme} before={step.cube} after={step.end}/>
    </>}
  </div>
}
export function BridgeMatch({stage,scheme}:BlockProps){
  const [picks,set]=useState<string[]>([])
  const ids=bridgesByStep[stage],key=picks.join('/')
  const cube=useMemo(()=>picks.length===ids.length?bridgeCube(stage,key):undefined,[stage,key,ids,picks])
  return <section className="bd-match">
    {picks.length>0&&<div className="bd-tabs">
      <button onClick={()=>set([])}>重新选棱</button>
      {picks.length===2&&<button onClick={()=>set(picks.slice(0,1))}>重新选角</button>}
    </div>}
    {cube?<Trace cube={cube} stage={stage} scheme={scheme}/>:<Locate key={key} stage={stage} scheme={scheme} first={picks[0]} onChoose={v=>set([...picks,v])}/>}
  </section>
}
