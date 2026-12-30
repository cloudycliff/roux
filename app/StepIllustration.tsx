import {BridgeChange} from './BridgeDiagram'
import {bridgeStage} from './bridgeStudy'
import {EdgeChange} from './EdgeDiagram'
import {isEdge} from './edgeStudy'
import {Diagram} from './FullDiagram'
import {shapeOf,shapes} from './cornerStudy'
import type {SolveStep} from './beginner'
import type {Cube,Scheme} from './cube'
import {lessonNames} from './learning'

type Props={id:SolveStep,scheme:Scheme,before:Cube,after:Cube}
export function StepIllustration({id,scheme,before,after}:Props){
  const stage=bridgeStage(id)
  if(stage)return <BridgeChange stage={stage} scheme={scheme} before={before} after={after}/>
  if(isEdge(id))return <EdgeChange stage={id} s={scheme} before={before} after={after}/>
  const top=id==='orient',name=shapeOf(before)
  return <div className="step-corners">
    <p>{top?'只看四个角上'+scheme.U+'色的位置。':'看每面顶排两头，找同色的一对。'}{shapes[name].look}</p>
    <div className="ed-change">
      <div><small>开始时</small><Diagram cube={before} scheme={scheme} topOnly={top} letters/></div>
      <span>→</span>
      <div><small>做完核对</small><Diagram cube={after} scheme={scheme} topOnly={top} letters/></div>
    </div>
  </div>
}
export function FollowSection(props:Props&{goal:string,why:string}){
  return <section className="follow-guide" data-current={props.id}>
    <strong>{lessonNames[props.id]}</strong>
    <p>{props.goal}</p>
    <StepIllustration {...props}/>
    <p>{props.why}</p>
  </section>
}
