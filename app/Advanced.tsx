import { ArrowRight, type LucideIcon, ScanEye } from 'lucide-react'
import type { ComponentType } from 'react'
import type { Settings } from './Library'
import { Header } from './controls'
import { EoAhead } from './EoAhead'
import './advanced.css'

type Chapter={
  id:string;title:string;step:string;problem:string;focus:string
  Page:ComponentType<Settings>;Icon:LucideIcon
}
export const advanced:Chapter[]=[
  {id:'eo',title:'预看左右顶棱',step:'EO → LR',problem:'翻好棱以后，又得重新找块？',
    focus:'最后一手先别转。追一枚目标，再比较 M 和 M′ 各把它送到了哪里。',Page:EoAhead,Icon:ScanEye},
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
