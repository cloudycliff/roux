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
    <Header title="入门公式卡" scheme={scheme} change={change} pause={()=>{}}/>
    <main className="wrap library">
      <h1>从顶角形态找到公式</h1>
      <CornerGuide scheme={scheme} section="library"/>
      <section className="lookup">
        <div>
          <span className="eyebrow"><BookOpen/>CMLL · 7 + 2</span>
          <h2>已会读朝向？用字母速查</h2>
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
      <a className="text-link" href="#full">进阶 · 对比 42 种完整 CMLL，练习一眼辨认 →</a>
      {['定向 · 先让顶色朝上','排列 · 同色对有几组？'].map((label,i)=><section key={label}>
        <h2>{label}</h2>
        {i===1&&<p>只有一对，把它放在左面，做 J-perm。一对都没有，可以做 Y-perm，也可以先做一遍 J-perm 变出一对，把这一对转到左面再做一遍。四面都成对了，只转顶层对齐桥就好。</p>}
        <div className="card-shelf">
          {units.filter(u=>Number(!u.id.startsWith('o-'))===i).map(u=>
            <a className="formula-link" key={u.id} href={'#'+pathOf(u)}>
              <b>{u.title}<ChevronRight/></b>
              <code>{routeOf(u).join(' ')}</code>
            </a>)}
        </div>
      </section>)}
      <a href="#cmll" className="text-link">回到顶角课，练识别与对齐 →</a>
      <section>
        <h2>最后六棱 · 按问题回查</h2>
        <p>这里的动作要配合局面使用。点进去看它为什么有效、什么时候要换方向。</p>
        <div className="card-shelf">
          <a className="formula-link" href="#eo/axis"><b>零坏，但中心轴不对<ChevronRight/></b>
            <code>{axisCard.join(' / ')}</code></a>
          <a className="formula-link" href="#lr/store"><b>借底：换前列或后列<ChevronRight/></b>
            <code>{frontSwap}　或　{backSwap}</code></a>
          <a className="formula-link" href="#ep/centres"><b>最后四棱 · 逐枚送回<ChevronRight/></b>
            <code>先调正中心，再决定交换顺序</code></a>
        </div>
      </section>
    </main>
  </>
}
