import { ArrowRight, Blocks, Hand, type LucideIcon, ScanEye, Waypoints } from 'lucide-react'
import type { ComponentType } from 'react'
import type { Settings } from './Library'
import { Header } from './controls'
import { EoAhead } from './EoAhead'
import { BlockAhead } from './BlockAhead'
import { CornerFlow } from './CornerFlow'
import { EdgeFlow } from './EdgeFlow'
import { TermTip } from './TermTip'
import './advanced.css'

type Chapter={
  id:string;title:string;step:string;problem:string;focus:string
  Page:ComponentType<Settings>;Icon:LucideIcon
}
export const advanced:Chapter[]=[
  {id:'blocks',title:'搭桥预判',step:'FB → SB → CMLL',problem:'收好一对，另一对去哪了？',
    focus:'从三块计划到整座左桥 (FB)，试着少走两手并一路保住左桥，顺手接上右桥 (SB)。',Page:BlockAhead,Icon:Blocks},
  {id:'corners',title:'顶角 42 式与手法',step:'CMLL → EO',problem:'认得图，为什么还是会卡手？',
    focus:'分开练 42 式识别和指法顺手度，标记重抓位置；并在最后一拍顺手预判留下几条坏棱。',Page:CornerFlow,Icon:Hand},
  {id:'eo',title:'翻棱预看左右顶棱',step:'EO → UL/UR',problem:'翻好六棱以后，又得重新找块？',
    focus:'EO 最后一手先别急着转：追住一条目标棱，比较 M 和 M′ 各自把它送到哪，少借一次底。',Page:EoAhead,Icon:ScanEye},
  {id:'edges',title:'进阶收尾与 EOLR',step:'UL/UR → EP · EOLR',problem:'翻好六棱时，能顺手接上左右顶棱吗？',
    focus:'先预判提棱后谁会落到底层，再对比常规分步与 EOLR 联合路线，学会按局面选省步方案。',Page:EdgeFlow,Icon:Waypoints},
]

export function Advanced({id,...settings}:Settings&{id?:string}) {
  const chapter=advanced.find(c=>c.id===id)
  if(chapter)return <chapter.Page {...settings}/>
  return <><Header {...settings} title="进阶提速" pause={()=>{}}/>
    <main className="wrap advanced">
      <div className="eyebrow">ROUX · L3 进阶提速</div>
      <h1>这一手还没转完，下一眼看哪里？</h1>
      <p>从你最容易停顿的衔接处开始：涵盖 <TermTip term="fb"/>→<TermTip term="sb"/> 搭桥预判、<TermTip term="cmll"/> 手法、<TermTip term="eo"/>→<TermTip term="lr"/> 预看与 <TermTip term="eolr"/>。先在心里预测，再转动验证。</p>
      <div className="advanced-chapters">
        {advanced.map(({id,title,step,problem,focus,Icon},i)=><a key={id} href={'#advanced/'+id}>
          <div className="row"><b>0{i+1}　{step}</b><Icon/></div>
          <h2>{problem}</h2><p>{focus}</p><span>{title} <ArrowRight/></span>
        </a>)}
      </div>
      <nav className="related"><a href="#solve/setup">回顾一次整解</a><a href="#drill">补专项</a><a href="#challenge">用新打乱试试</a></nav>
    </main></>
}
