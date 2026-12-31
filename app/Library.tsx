import {CornerGuide} from './CornerGuide'
import { useState } from 'react'
import { BookOpen, ChevronRight } from 'lucide-react'
import { signatureHelp, suggestCard } from './cmll'
import { axisCard, backSwap, frontSwap } from './lse'
import { routeOf, type Unit } from './course'
import { pathOf } from './progress'
import { Header } from './controls'
import type { Scheme } from './cube'

export type Settings={scheme:Scheme;change:(s:Scheme)=>void}

export function Cards({scheme,change,units}:Settings&{units:Unit[]}) {
  const [input,setInput]=useState('')
  const text=input.trim().toUpperCase()
  const match=suggestCard(text)
  return <>
    <Header title="公式速查" scheme={scheme} change={change} pause={()=>{}}/>
    <main className="wrap library">
      <h1>按顶角图形直接找公式</h1>
      <p>不用死背编码：先数顶面朝上的 <b>{scheme.U}</b> 色顶角有几个，对照下面的图形直接点进卡片慢放。</p>
      <CornerGuide scheme={scheme} section="library"/>
      {['第一步 · 顶角定向（让 4 个顶角都朝上）','第二步 · 顶角换位（让四面同色对对齐）'].map((label,i)=><section key={label}>
        <h2>{label}</h2>
        {i===1&&<p>四个侧面里只有一对同色角，就把它放左手边做<b>邻角换 (J-perm)</b>；一对也没有，可以做<b>对角换 (Y-perm)</b>（或先做一遍 J-perm 变出一对，转到左手边再做一遍）。四面都成对后，只转顶层 (U) 对齐双桥即可。</p>}
        <div className="card-shelf">
          {units.filter(u=>Number(!u.id.startsWith('o-'))===i).map(u=>
            <a className="formula-link" key={u.id} href={'#'+pathOf(u)}>
              <b>{u.title}<ChevronRight/></b>
              <code>{routeOf(u).join(' ')}</code>
            </a>)}
        </div>
      </section>)}
      <details className="lookup-details">
        <summary><BookOpen/> 进阶辅助：已熟悉四字母朝向码（如 LRUU）？展开按字母速查</summary>
        <section className="lookup">
          <div>
            <span className="eyebrow"><BookOpen/>CMLL · 7 + 2 编码查卡</span>
            <h2>按四个角的朝向字母速查</h2>
            <p>顶色是{scheme.U}。{signatureHelp}</p>
          </div>
          <div>
            <label htmlFor="signature">按顺序输入四个字母</label>
            <input id="signature" maxLength={4} autoComplete="off" placeholder="例如 LRUU"
              value={input} onChange={e=>setInput(e.target.value.toUpperCase())}/>
            <div role="status">{text==='UUUU'?'跳过定向，检查侧面同色对。':
              match?<a href={'#cards/'+match.id}>{match.adjust?`先转 ${match.adjust}，`:'保持当前拿法，'}查看 {units.find(c=>c.id===match.id)?.title} →</a>:
              text.length===4?'这组朝向不成立，请检查顺序和顶色。':'预转提示只用于你手中的局面。'}</div>
          </div>
        </section>
      </details>
      <div className="row" style={{gap:'18px',flexWrap:'wrap'}}>
        <a className="text-link" href="#full">进阶 · 完整 42 式 CMLL 公式库与识别训练 →</a>
        <a href="#cmll" className="text-link">回到原理课 · 顶角规律 →</a>
      </div>
      <section>
        <h2>最后六棱 (LSE) · 按场景速查</h2>
        <p>六棱阶段全程只用顶层 (U) 和中层 (M)。点进去看每组动作的原理与适用时机。</p>
        <div className="card-shelf">
          <a className="formula-link" href="#eo/axis"><b>EO · 六棱都好，但顶中心不对<ChevronRight/></b>
            <code>{axisCard.join(' / ')}</code></a>
          <a className="formula-link" href="#lr/store"><b>UL/UR · 借底藏棱（前列 / 后列交换）<ChevronRight/></b>
            <code>{frontSwap}　或　{backSwap}</code></a>
          <a className="formula-link" href="#ep/centres"><b>EP · 最后四棱逐枚送回<ChevronRight/></b>
            <code>先用 M2 对齐顶中心，再按正上方/斜上方送棱</code></a>
        </div>
      </section>
    </main>
  </>
}
