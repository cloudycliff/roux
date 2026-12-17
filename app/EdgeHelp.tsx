import { useState } from 'react'
import type { Beat } from './course.ts'
import type { Scheme } from './cube.ts'
import { cornerColors, edgeName, eoHelp, epHelp, four, lrHelp, places, type Place } from './edgeHelp.ts'
import './edgeHelp.css'

const six=Object.keys(places) as Place[]
type Stage='eo'|'lr'|'ep'

function Pick<T extends string>({label,options,text,value,choose}:{
  label:string;options:readonly T[];text:(option:T)=>string;value:T|'';choose:(option:T|'')=>void
}){
  return <label>{label}
    <select value={value} onChange={e=>choose(e.target.value as T|'')}>
      <option value="">请选择</option>
      {options.map(p=><option key={p} value={p}>{text(p)}</option>)}
    </select>
  </label>
}

function Answer({steps,error,check}:{steps?:Beat[];error:string;check:string}){
  return <div className="eh-answer" role="status">
    {!steps?<p>{error}</p>:<>
      {steps.length?<>
        <strong>照顺序做一遍</strong> · 每组做完再检查
        <p>U：顶层前排往左。M：正面中列往下。带 ' 反过来，带 2 转半圈。</p>
        <ol>{steps.map(({title,moves,why},i)=><li key={i}>
          <code>{moves.join(' ')}</code> {title}
          <p>{why}</p>
        </li>)}</ol>
      </>:<strong>按你的选择，这一步可以跳过。</strong>}
      <p><strong>实物自查：</strong>{check}</p>
    </>}
  </div>
}

function Direction({s}:{s:Scheme}){
  const [bad,setBad]=useState<Place[]>([])
  const [axis,setAxis]=useState<'ud'|'fb'|''>('')
  return <>
    <p>先确认双桥完整，四个顶角的{s.U}色都朝上、每侧两角同色。只看朝上或朝下的棱贴，{s.U}和{s.D}都算好，其他颜色算坏。</p>
    <fieldset>
      <legend>勾出所有坏棱，六枚都好就不勾</legend>
      <div className="eh-bad">{six.map(p=><label key={p}>
        <input type="checkbox" checked={bad.includes(p)} onChange={e=>setBad(e.target.checked?[...bad,p]:bad.filter(q=>q!==p))}/>
        {places[p]}
      </label>)}</div>
    </fieldset>
    <Pick label={`共 ${bad.length} 枚坏棱。现在的顶中心是？`} options={['ud','fb'] as const}
      text={p=>p==='ud'?`${s.U}或${s.D}`:`${s.F}或${s.B}`} value={axis} choose={setAxis}/>
    {axis&&<Answer steps={eoHelp(bad,axis==='ud')}
      error="坏棱数应该是偶数。再查下前、下后朝下的贴纸，再核对双桥和顶角。"
      check={`六枚都好，顶中心是${s.U}或${s.D}。顶角可以整体错开，接下来重新找左右顶棱。`}/>}
  </>
}

function Sides({s}:{s:Scheme}){
  const [left,setLeft]=useState<Place|''>('')
  const [right,setRight]=useState<Place|''>('')
  const [front,setFront]=useState<typeof cornerColors[number]|''>('')
  return <>
    <p>先确认双桥完整，六棱都好，顶中心是{s.U}或{s.D}。四个顶角的{s.U}色都朝上、每侧两角同色。不满足就回上一步。</p>
    <p>先别转顶。按两张贴纸找棱，底下也要找。再看正面顶排最左和最右两格，不看中心。</p>
    <div className="eh-picks">
      <Pick label={`左目标 · ${s.U}${s.L}棱在哪？`} options={six} text={p=>places[p]} value={left} choose={setLeft}/>
      <Pick label={`右目标 · ${s.U}${s.R}棱在哪？`} options={six} text={p=>places[p]} value={right} choose={setRight}/>
    </div>
    <Pick label="正面顶排两角朝前的颜色" options={cornerColors} text={p=>s[p]} value={front} choose={setFront}/>
    {left&&right&&front&&<Answer steps={lrHelp(s,left,right,front)}
      error="两枚不同的棱不能在同一格。请按两种颜色重新找。"
      check={`${s.U}${s.L}在上左、${s.U}${s.R}在上右，四角侧色接上桥，六棱仍全好。中心差半圈留到下一步。`}/>}
  </>
}

function Finish({s}:{s:Scheme}){
  const [center,setCenter]=useState<'U'|'D'|'other'|''>('')
  const [order,setOrder]=useState<(typeof four[number]|'')[]>(['','','',''])
  return <>
    <p>先确认双桥、顶角和左右顶棱都归位，六棱全好。缺一项就先退回去补。</p>
    <Pick label="现在的顶中心是？" options={['U','D','other'] as const}
      text={p=>p==='other'?`${s.F}或${s.B}`:s[p]} value={center}
      choose={p=>{setCenter(p);setOrder(['','','',''])}}/>
    {center==='other'&&<p role="status">先回六棱方向调整中心轴，做完再查左右顶棱。</p>}
    {center==='D'&&<p role="status">先做 <code>M2</code>，左右之间的中层转半圈。四枚棱也会移动！做完重新选择顶中心。</p>}
    {center==='U'&&<>
      <p>前中心也应是{s.F}。现在重新读四棱，每格选那枚棱的两种颜色。别漏看背面和底面。</p>
      <div className="eh-picks">{four.map((p,i)=>
        <Pick key={p} label={places[p]} options={four} text={id=>edgeName(s,id)} value={order[i]}
          choose={id=>setOrder(order.map((v,j)=>i===j?id:v))}/>
      )}</div>
      {order.every(v=>v!=='')&&<Answer steps={epHelp(s,order)}
        error={new Set(order).size!==4?'同一枚棱选了两次。请逐枚核对两张贴纸。':'这个顺序无法单独排好。复查中心、左右顶棱和顶角是否对齐，再重读背面与底面。'}
        check="检查六个面，每面九格都同色才算完成。"/>}
    </>}
  </>
}

export function EdgeHelp({scheme:s,stage}:{scheme:Scheme;stage:Stage}){
  const [reset,setReset]=useState(0)
  const Form={eo:Direction,lr:Sides,ep:Finish}[stage]
  return <div className="edge-help">
    <div className="eh-head">
      <strong>按双桥拿稳：{s.D}底 · {s.L}左 · {s.F}前</strong>
      <button type="button" onClick={()=>setReset(reset+1)}>重新观察</button>
    </div>
    <Form key={`${s.D}${s.L}-${reset}`} s={s}/>
  </div>
}
