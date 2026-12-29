import {colors,type Cube,type Face,type Scheme} from './cube'
import {cornerColors,places,type Place} from './edgeHelp'
import {slots,type EdgeStage} from './edgeStudy'
import {eoState} from './lse'
import {epOrder,lrRead,type End} from './prototype/flow'
import './edgeHelp.css'

type Front=typeof cornerColors[number]
export function Paint({s,faces}:{s:Scheme,faces:string}){
  return <span className="ed-paint">{[...faces].map((face,i)=>{
    const name=s[face as Face]
    return <i key={i} style={{background:colors[name],color:name==='蓝'?'white':'#172f32'}}>{name}</i>
  })}</span>
}

// The bottom is a projection, never a mirrored view. Both grids face the learner.
export function EdgeMap({s,bad,targets,front,order,center,pick}:{
  s:Scheme,bad?:readonly string[],targets?:Place[],front?:Front,order?:End[],center?:'U'|'D',pick?:(p:Place)=>void
}){
  const rear=front&&cornerColors[(cornerColors.indexOf(front)+2)%4]
  return <span className={'ed-map'+(order?' ed-four':'')+(pick?' ed-touch':'')}>
    <span className="ed-head" style={{gridArea:'a'}}>顶面</span>
    <span className="ed-head" style={{gridArea:'b'}}>底面</span>
    <span className="ed-dir" style={{gridArea:'rear'}}>后</span>
    <span className="ed-dir" style={{gridArea:'near'}}>前</span>
    {center&&<>
      <span className="ed-center" style={{gridArea:'mid'}}><Paint s={s} faces={center}/></span>
      <span className="ed-center" style={{gridArea:'base'}}><Paint s={s} faces={center==='U'?'D':'U'}/></span>
    </>}
    {!order&&<>
      {(['bl','br','fl','fr'] as const).map(k=>{
        const side=k[0]==='f'?front:rear
        return <span key={k} className="ed-corner" style={{gridArea:k}}>{side&&<Paint s={s} faces={side}/>}</span>
      })}
      <span className="ed-center" style={{gridArea:'mid'}}/>
      <span className="ed-center" style={{gridArea:'base'}}/>
    </>}
    {slots.map(pos=>{
      const i=targets?.indexOf(pos)
      const faces=order?.[({UF:0,UB:1,DF:2,DB:3,UL:-1,UR:-1})[pos]]??(i===0?'UL':i===1?'UR':undefined)
      if(order&&!faces)return null
      const mark=bad?(bad.includes(pos)?'bad':'good'):''
      const label=places[pos]+(bad?mark==='bad'?'坏棱':'好棱':faces?[...faces].map(f=>s[f as Face]).join(''):'')
      const item=bad?mark==='bad'?'×':'✓':faces?<Paint s={s} faces={faces}/>:pick?places[pos]:''
      const props={className:'ed-slot '+mark,style:{gridArea:pos},'aria-label':label}
      return pick?<button type="button" key={pos} {...props} data-place={pos} aria-pressed={!!faces} onClick={()=>pick(pos)}>{item}</button>:
        <span key={pos} role="img" {...props}>{item}</span>
    })}
  </span>
}

export function EdgeDiagram({stage,cube,s}:{stage:EdgeStage,cube:Cube,s:Scheme}){
  if(stage==='eo')return <EdgeMap s={s} bad={eoState(cube).bad}/>
  if(stage==='ep')return <EdgeMap s={s} order={epOrder(cube)} center={eoState(cube).top==='U'?'U':'D'}/>
  const {a,b,color}=lrRead(cube)
  return <EdgeMap s={s} targets={[a,b]} front={color}/>
}
export function EdgeChange({stage,s,before,after}:{stage:EdgeStage,s:Scheme,before:Cube,after:Cube}){
  return <div className="ed-change">
    <div><small>转之前</small><EdgeDiagram stage={stage} cube={before} s={s}/></div>
    <span aria-hidden="true">→</span>
    <div><small>转完核对</small><EdgeDiagram stage={stage} cube={after} s={s}/></div>
  </div>
}
