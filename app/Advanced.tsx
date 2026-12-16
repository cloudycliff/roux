import { ArrowRight, Blocks, Hand, type LucideIcon, ScanEye, Waypoints } from 'lucide-react'
import type { ComponentType } from 'react'
import type { Settings } from './Library'
import { Header } from './controls'
import { EoAhead } from './EoAhead'
import { BlockAhead } from './BlockAhead'
import { CornerFlow } from './CornerFlow'
import { EdgeFlow } from './EdgeFlow'
import './advanced.css'

type Chapter={
  id:string;title:string;step:string;problem:string;focus:string
  Page:ComponentType<Settings>;Icon:LucideIcon
}
export const advanced:Chapter[]=[
  {id:'eo',title:'预看左右顶棱',step:'EO → LR',problem:'翻好棱以后，又得重新找块？',
    focus:'最后一手先别转。追一枚目标，再比较 M 和 M′ 各把它送到了哪里。',Page:EoAhead,Icon:ScanEye},
  {id:'blocks',title:'搭桥预判',step:'FB → SB → CMLL',problem:'收好一对，另一对去哪了？',
    focus:'从三块计划到整座左桥。试着少走两手，看看哪条路线能一直保住左桥。',Page:BlockAhead,Icon:Blocks},
  {id:'corners',title:'顶角与手法',step:'CMLL → EO',problem:'认得图，为什么还是会卡手？',
    focus:'分开练识别和执行，标记重抓的位置。再换个角度，预测最后一拍会留下几枚坏棱。',Page:CornerFlow,Icon:Hand},
  {id:'edges',title:'进阶六棱与 EOLR',step:'LR → EP · EOLR',problem:'翻好六棱时，能一起接上两侧吗？',
    focus:'先看提棱以后谁会落到底层。再比较分步和联合路线，看看省下的手数会不会在收尾时补回来。',Page:EdgeFlow,Icon:Waypoints},
]

export function Advanced({id,...settings}:Settings&{id?:string}) {
  const chapter=advanced.find(c=>c.id===id)
  if(chapter)return <chapter.Page {...settings}/>
  return <><Header {...settings} title="进阶教学" pause={()=>{}}/>
    <main className="wrap advanced">
      <div className="eyebrow">ROUX · 进阶教学</div>
      <h1>这一手还没转完，下一眼看哪里？</h1>
      <p>从你最容易停下来的地方开始。先预测，再转动验证。有实物就从复原态跟着摆题。</p>
      <div className="advanced-chapters">
        {advanced.map(({id,title,step,problem,focus,Icon},i)=><a key={id} href={'#advanced/'+id}>
          <div className="row"><b>0{i+1}　{step}</b><Icon/></div>
          <h2>{problem}</h2><p>{focus}</p><span>{title} <ArrowRight/></span>
        </a>)}
      </div>
      <nav className="related"><a href="#solve/setup">回顾一次整解</a><a href="#drill">补专项</a><a href="#challenge">用新打乱试试</a></nav>
    </main></>
}
