import { useMemo, useState } from 'react'
import { apply, at, directions, find, solved, timeline, type Face, type Move, type Scheme } from './cube.ts'
import { bridgesByStep, observation, optionsFor, type BridgeStep } from './bridgeLookup.ts'
import { fromEnd } from './beginner.ts'
import { describeMove } from './setup.ts'
import { usePlayer } from './player'
import { CubeView, type Camera } from './CubeView'

const place=(slot:string)=>Array.from('LRFBUD').filter(f=>slot.includes(f))
  .map(f=>directions[f as Face]).join('')

function Trace({scheme,targets,groups}:{scheme:Scheme;targets:string[];groups:Move[][]}){
  const moves=useMemo(()=>groups.flat(),[groups])
  const frames=useMemo(()=>timeline(apply(solved,fromEnd(moves)),moves),[moves])
  const [camera,setCamera]=useState<Camera>(()=>{
    const [x,y,z]=find(frames[0],targets[0]).p
    return [Math.atan2(x,z)*180/Math.PI,y*42]})
  const p=usePlayer(moves,600)
  const step=Math.floor(p.time)
  const next=moves[step]
  let end=0
  return <div className="bridge-trace">
    <p>先核对亮起的块。只知道这些块的位置，其余灰块不代表你的实物。拖动换角度；方向描述始终按{scheme.F}色在前的拿法。</p>
    <CubeView {...at(frames,moves,p.time)} scheme={scheme} camera={camera} onCamera={setCamera}
      targets={targets} aids={{focus:true,labels:false,xray:false,trail:true}}/>
    <div className="row">
      <button disabled={p.time===0} onClick={()=>p.step(-1)}>退一手</button>
      <button onClick={()=>p.playing?p.pause():p.play()}>{p.playing?'暂停':next?'慢放':'重播'}</button>
      <button disabled={!next} onClick={()=>p.step(1)}>下一手</button>
    </div>
    <p>{step} / {moves.length} 手 · {next?`${next}　${describeMove(next)}`:'完成，请核对实物和前面做好的块。'}</p>
    {groups.map(group=>{
      const start=end
      end+=group.length
      const stop=end
      const note=targets.map(id=>{
        const [slot,face]=observation(find(frames[stop],id)).split(':')
        return `${id.length===2?'棱':'角'}在${place(slot)}，${scheme[id[0] as Face]}朝${directions[face as Face]}`
      }).join('；')
      return <button key={start} onClick={()=>p.playTo(stop,start)} aria-current={step>=start&&step<stop?'step':undefined}>
        <code>{group.join(' ')}</code> 做完：{note}。
      </button>
    })}
  </div>
}

export function BridgeLookupView({scheme,stage}:{scheme:Scheme;stage:BridgeStep}){
  const [picks,setPicks]=useState(['',''])
  const targets=bridgesByStep[stage]
  const input=picks.slice(0,targets.length)
  const ready=input.every(value=>value.includes(':'))
  const groups=ready?optionsFor(stage).get(input.join('/')):undefined
  function choose(i:number,value:string){
    setPicks(picks.map((v,j)=>j===i?value:v))
  }
  return <div className="corner-lookup">
    {targets.map((id,i)=>{
      const [slot,face='']=input[i].split(':')
      const name=Array.from(id,f=>scheme[f as Face]).join('')+(i?'角':'棱')
      return <div key={id} className="block-pick">
        <label>{name}在哪？
          <select value={slot} onChange={e=>choose(i,e.target.value)}>
            <option value="">选位置</option>
            {solved.filter(q=>q.id.length===id.length).map(q=>
              <option key={q.id} value={q.id}>{place(q.id)}</option>)}
          </select>
        </label>
        {slot&&<label>{name}的{scheme[id[0] as Face]}贴朝哪？
          <select value={face} onChange={e=>choose(i,e.target.value?slot+':'+e.target.value:slot)}>
            <option value="">选方向</option>
            {Array.from(slot,f=><option key={f} value={f}>朝{directions[f as Face]}</option>)}
          </select>
        </label>}
      </div>
    })}
    {groups?groups.length?<Trace key={input.join('/')} scheme={scheme} targets={targets} groups={groups}/>:
      <p>这一步已经做好，直接继续。</p>:ready&&<p>这个位置应当已被之前做好的块占用。先检查前面的步骤，再核对颜色和位置。</p>}
  </div>
}
