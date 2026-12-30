import type {SolveStep} from './beginner'
import {colors,directions,type Face,type Scheme} from './cube'
import {checkpoint} from './checkpoints'
import './checkpoint.css'

function tile(s:Scheme,f:Face){
  return {background:colors[s[f]],color:s[f]==='蓝'?'white':'#172e30'}
}

export function GoalCheck({id,scheme:s,solo=false}:{id:SolveStep,scheme:Scheme,solo?:boolean}){
  const {panels,next,miss}=checkpoint(id)
  return <section className="check-map" data-check={id} aria-label="完成条件和下一步">
    {id==='lf'?<>
      <b>看两块相接的地方</b>
      <div className="check-pairs">{[true,false].map(ok=><div key={String(ok)}>
        <small>{ok?'✓ 两面都同色':'× 两色交叉'}</small>
        <div>{(ok?'LLFF':'LFFL').split('').map((f,i)=><span key={i} style={tile(s,f as Face)}>{s[f as Face]}</span>)}</div>
      </div>)}</div>
    </>:<>
      <b>{id==='ep'?'最后再转一圈看看':'只核对标出来的格子'}</b>
      <div className="check-faces">{panels.map(({face,cells})=>
        <div key={face}><small>{face==='U'?'顶':directions[face]}面</small>
          <div>{cells.map((v,i)=>v==='either'?<span key={i} className="check-either">✓</span>:
            v==='pair'?<span key={i} className="check-same">同</span>:
            v?<span key={i} style={tile(s,v)}>{s[v]}</span>:<span key={i}/>)}</div>
        </div>
      )}</div>
      {id==='eo'&&<p>每个 ✓ 都可以是{s.U}色或{s.D}色。顶中心要看，底中心不用数。</p>}
      {id==='permute'&&<p>“同”只比较同一面的两头。四个侧面各自成对，颜色可以不同。</p>}
      {panels.some(p=>p.face==='D')&&id!=='ep'&&<small>底面图下边靠近你。灰格暂时不用管。</small>}
    </>}
    {!solo&&<><p>{next}</p>
    <details><summary>对不上，先查哪里？</summary><p>{miss}</p></details></>}
  </section>
}
