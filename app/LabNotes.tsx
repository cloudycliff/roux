import { useState } from 'react'
import { Check, Eye, Lightbulb, MousePointerClick } from 'lucide-react'
import type { Cube, Scheme } from './cube'
import { identifyCmll } from './fullCmll'
import {
  eoChange, experiments, facing, observe, pieceName, question, selectionCorrect, six, slot,
  type Experiment,
} from './labModel'

type Props={id:Experiment;scheme:Scheme}

export function EdgeComparison({a,b,scheme}:{a:Cube;b:Cube;scheme:Scheme}) {
  const {bad:first}=observe([a],0),{bad:second}=observe([b],0)
  if(!first||!second)return null
  const moved=six.filter(k=>slot(a,k)!==slot(b,k))
  const flipped=six.filter(k=>first.includes(k)!==second.includes(k))
  const names=(ids:string[])=>ids.map(k=>pieceName(k,scheme)).join('、')
  return <div className="feedback lab-difference">
    <b>两条路线的六棱终态</b>
    <p>{moved.length?`位置不同：${names(moved)}。`:'六枚棱的位置相同。'}
      {flipped.length?`好坏不同：${names(flipped)}。`:'逐枚比较，好坏相同。'}</p>
    <p>{[...'UDLRFB'].every(k=>slot(a,k)===slot(b,k))?
      '中心位置相同。':'中心位置不同，判断好坏仍用起始顶底色。'}</p>
  </div>
}

export function summary(id:Experiment,m:ReturnType<typeof observe>) {
  switch(id) {
    case 'pair':return m.block?'左前小块完成':m.pair?'已配对，尚未装好':'还没配对'
    case 'borrow':return `底棱${m.base?'在位':'在外'} · 新对${m.front?'归位':'未归位'}`
    case 'protect':return !m.left?'左桥打开':m.firstBreak===-1?'左桥一直完整':m.firstBreak?'左桥已恢复':'左桥完整'
    case 'cmll':return m.top?`顶色朝上 ${m.top.up}/4`:'双桥未齐，暂不判角'
    case 'eo':return m.eo?`全场 ${m.eo.bad.length} 坏 · 中层 ${m.eo.middle.length} 坏`:'暂不判断 EO'
    case 'lr':return m.lr===undefined?'先核对 EO':m.lr?'顶角和目标棱已归位':'顶角或目标棱未归位'
    case 'free':return m.solved?'六面已复原':m.both?'双桥完成':m.left?'左桥完成':'左桥未齐'
  }
}

export function PickTask({id,scheme,cube,selected,clear,finish}:Props&{
  cube:Cube;selected:string[];clear:()=>void;finish:()=>void
}) {
  const {prompt,hint,answer}=question(id,cube,scheme)
  const [hinted,setHinted]=useState(false)
  const [checked,setChecked]=useState<string[]>()
  const correct=selectionCorrect(answer,selected)
  return <section className="panel">
    <div className="eyebrow"><MousePointerClick/>先找一找 · {experiments[id].name}</div>
    <h2>{prompt}</h2>
    <p>轻点贴纸选中整枚块，再点取消。拖动魔方换角度，不会转层。</p>
    <div className="row lab-selection">
      <b>已选 {selected.length} 枚</b>
      <button className="link" disabled={!selected.length} onClick={clear}>清空选择</button>
    </div>
    {checked===selected&&<div role="status" className={'feedback'+(correct?' ok':'')}>
      {correct?'找对了！试着预测下一手会带走谁。':
        selected.some(k=>!answer.includes(k))?'有块选错了。再看它的另一面，核对整枚块。':'还有遗漏。换个角度，再看一遍背面和底面。'}
    </div>}
    {hinted&&<p className="feedback">{hint}</p>}
    <button className="primary" onClick={()=>checked===selected&&correct?finish():setChecked(selected)}>
      <Check/>{checked===selected&&correct?'进入同步对比':'核对选择'}
    </button>
    <div className="hint-row">
      <button className="link" aria-expanded={hinted} onClick={()=>setHinted(!hinted)}><Lightbulb/>{hinted?'收起提示':'给我提示'}</button>
      <button className="link" onClick={finish}><Eye/>直接看实验</button>
    </div>
  </section>
}

export function Readout({id,scheme:s,frames,step,tracked,label,waiting=false}:Props&{
  frames:Cube[];step:number;tracked:string[];label:string;waiting?:boolean
}) {
  const c=frames[step],prev=frames[Math.max(0,step-1)]
  const {pair,block,base,front,back,left,both,firstBreak,top,eo,bad,lr,solved,centers}=observe(frames,step)
  const delta=!waiting&&step&&bad?eoChange(observe([prev],0).bad,bad):undefined
  const all=id==='free'
  const match=(all||id==='cmll')&&top&&identifyCmll(c)
  const targets=tracked.length?tracked:id==='eo'||id==='cmll'?[]:experiments[id].targets
  const protection=firstBreak===undefined?'起点左桥未完成，不评全程保护':
    firstBreak===-1?step?'至今每一手都保住了左桥':'起点左桥完整':
    `第 ${firstBreak} 手首次打开左桥${left?'，现已恢复':'，尚未恢复'}`
  return <div className="lab-readout">
    <div className="row"><b>{label}{waiting?' · 等待':''}</b><span>{solved?'六面已复原':`中心 · 上${s[centers.U]} / 前${s[centers.F]} / 左${s[centers.L]}`}</span></div>
    {(id==='pair'||all)&&<p>左前角与左底棱：{pair?'已配对':'未配对'} · 左前小块{block?'完成':'未完成'}</p>}
    {(id==='borrow'||id==='protect'||all)&&<>
      <p>右底棱{base?'在位':'在外'} · 右前{front?'已好':'未好'} · 右后{back?'已好':'未好'}</p>
      <p>{protection}</p>
    </>}
    <p>左桥{left?'完整':'未齐'} · 双桥{both?'完整':'未齐'}
      {top&&` · 顶角 ${top.up}/4 朝上`}
      {top?.pairs!==undefined&&` · ${top.pairs} 侧成对`}
      {top?.pairs===4&&(top.aligned?'，已对齐':'，待对齐')}
    </p>
    {match&&match.id!=='skip'&&<p>顶角起手：{match.pre.length?`先转 ${match.pre[0]}，再用`:'直接用'}
      <a className="text-link" href={'#full/'+match.id}>{match.id.toUpperCase()} →</a>
      {!!match.post.length&&`，主手顺后再转 ${match.post[0]} 对齐`}</p>}
    {(all||id==='cmll'||id==='eo'||id==='lr')&&(
      eo?<>
        <p>全场 {eo.bad.length} 坏 · 中层 {eo.middle.length} 坏 · 中心{eo.axis?'在':'不在'}{s.U}{s.D}轴</p>
        {delta&&<p>这一手：{delta.fixed||delta.flipped?`${delta.fixed} 枚变好，${delta.flipped} 枚变坏`:'没有棱改变好坏'}</p>}
        {eo.bad.length>0&&<p>坏棱位置：{eo.bad.join('、')}</p>}
        {lr!==undefined&&<p>左右顶棱与顶角{lr?'已归位':'尚未全部归位'}</p>}
      </>:<p>{both?'顶角还没成四对':'双桥未齐'}，暂不判断 EO。</p>
    )}
    {targets.map(k=><div className="lab-piece" key={k}>
      <b>{pieceName(k,s)}</b>
      <code>{!waiting&&step>0&&slot(prev,k)!==slot(c,k)?slot(prev,k)+' → ':''}{slot(c,k)}</code>
      <span>{facing(c,k,s)}</span>
    </div>)}
  </div>
}
