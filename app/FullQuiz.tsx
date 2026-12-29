import {CornerGuide} from './CornerGuide'
import {shapeLabel} from './cornerStudy'
import { useState } from 'react'
import { ArrowLeft, ArrowRight, Shuffle } from 'lucide-react'
import { apply, solved, type Move, type Scheme } from './cube'
import { signatures, type Group } from './cmllAlgorithms'
import { identifyCmll } from './fullCmll'
import { Diagram, type Card } from './FullDiagram'
import { grade } from './study'

const auf:Move[][]=[[],['U'],['U2'],["U'"]]
function pick<T>(choices:T[]):T {
  return choices[Math.floor(Math.random()*choices.length)]
}

function question(items:Card[],target?:Card,last?:{id:string;angle:number;pre:Move[];post:Move[]}) {
  const item=target??pick(items.filter(c=>c.id!==last?.id))
  const angle=pick([0,1,2,3].filter(i=>i!==(last?.angle??(target?0:undefined))))
  // Turning U before the inverse setup varies absolute side colours as well.
  // The user must compare relationships, not match a memorized colour.
  const choices=auf.map(offset=>{
    const cube=apply(solved,[...offset,...item.setup,...auf[angle]])
    return {...identifyCmll(cube)!,cube,angle}
  })
  // H and O can look identical after a different U turn and colour offset.
  // For targeted review, exclude the previous diagram (initially the card).
  return pick(choices.filter(c=>!target||c.pre[0]!==last?.pre[0]||c.post[0]!==last?.post[0]))
}

export function FullQuiz({scheme,items,target}:{scheme:Scheme;items:Card[];target?:Card}) {
  const [q,setQ]=useState(()=>question(items,target))
  const [group,setGroup]=useState<Group>()
  const [wrong,setWrong]=useState<Card['id'][]>([])
  const [result,setResult]=useState<'correct'|'reveal'>()
  const [score,setScore]=useState({right:0,total:0})
  const correctCase=items.find(c=>c.id===q.id)!
  const previous=items.find(c=>c.id===wrong.at(-1))
  const first=!wrong.length
  function submit(choice:Card) {
    if(result||wrong.includes(choice.id))return
    const correct=choice.id===correctCase.id
    if(first) {
      grade('full/quiz-'+correctCase.id,'full',correct?'alone':'wrong')
      setScore({right:score.right+Number(correct),total:score.total+1})
    }
    if(correct)setResult('correct')
    else setWrong([...wrong,choice.id])
  }
  function next() {
    setQ(question(items,target,q))
    setGroup(undefined)
    setWrong([])
    setResult(undefined)
    window.scrollTo({top:0})
  }
  return <main className="wrap fc fc-quiz">
    <div className="fc-row fc-nav">
      <a href="#full"><ArrowLeft/>完整公式库</a>
      <span>本轮首答正确 {score.right} / {score.total}</span>
    </div>
    {!result&&<CornerGuide scheme={scheme} section="fullQuiz"/>}
    <div className="fc-quiz-grid">
      <section className="fc-question">
        <span className="eyebrow"><Shuffle/>CMLL · {target?'单项复习':'随机识别'}</span>
        <h1>这一眼，该用哪一式？</h1>
        <Diagram cube={q.cube} scheme={scheme} letters/>
        <p>下方朝自己，窄条是侧贴。顶色为{scheme.U}，侧面对色是{scheme.F}与{scheme.B}、{scheme.L}与{scheme.R}。</p>
      </section>
      <section className="fc-pick">
        {!result?<>
          <h2>先选角的朝向</h2>
          <p>可以随时换组。想象转动顶层，找到与题面相符的标准图。</p>
          <div className="fc-groups" role="group" aria-label="选择大类">
            {(Object.keys(signatures) as Group[]).map(g=>
              <button key={g} aria-pressed={group===g} onClick={()=>setGroup(g)}>{g}<small>{shapeLabel(g)}</small></button>)}
          </div>
          {previous&&<div className="feedback" role="status">
            <b>不是 {previous.title}</b>
            <p>{previous.group===correctCase.group?'大类对了。再比侧贴和顶贴的同色、邻色与对色。':
              `换一组试试。重新数朝上的${scheme.U}贴，再看侧面朝向。`}已记首答，重选不改成绩。</p>
            <button onClick={()=>setResult('reveal')}>查看答案与起手</button>
          </div>}
          <h2>再比侧贴的颜色关系</h2>
          <p>点图即提交，只记第一次。具体颜色可能不同，要比的是颜色关系。</p>
          {group&&<div className="fc-options">
            {items.filter(c=>c.group===group).map(c=>
              <button key={c.id} aria-label={c.title} disabled={wrong.includes(c.id)} onClick={()=>submit(c)}>
                <Diagram cube={c.start} scheme={scheme}/>
                <span>{c.title}</span>
              </button>)}
          </div>}
        </>:<>
          <div role="status" className="fc-result">
            <span className="eyebrow">{first?'首答正确':result==='correct'?'重选正确 · 保留首答记录':'对照答案 · 保留首答记录'}</span>
            <h2>{correctCase.title}</h2>
            <div className="fc-start">
              <Diagram cube={apply(q.cube,q.pre)} scheme={scheme} letters/>
              <div>
                <b>{q.pre.length?`先转 ${q.pre[0]} 到图示起手`:'无需预转，直接起手'}</b>
                <p>{correctCase.cue}</p>
              </div>
            </div>
            <p>主手顺</p>
            <code>{correctCase.moves.join(' ')}</code>
            <p>{q.post.length?`做完再转 ${q.post[0]} 对齐双桥。`:'做完就接上双桥，不需再转顶层。'}</p>
          </div>
          <div className="fc-row">
            <a className="fc-link" href={'#full/'+correctCase.id}>看标准图、易混对照和演示 →</a>
            {target&&<a className="fc-link" href="#full/quiz">随机混练 →</a>}
          </div>
          <button className="primary" onClick={next}>{target?'换角度再练':'下一题'}<ArrowRight/></button>
        </>}
      </section>
    </div>
  </main>
}
