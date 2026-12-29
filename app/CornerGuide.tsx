import {useMemo,useState} from 'react'
import {ChevronDown} from 'lucide-react'
import {apply,directions,type Face,type Scheme} from './cube'
import {cmll,fishRule,pairRule,readCorners} from './cmll'
import {Diagram} from './FullDiagram'
import {exampleFor,families,shapes,shapeOf,studyPath,type Shape} from './cornerStudy'
import {read,write} from './progress'
import './cornerGuide.css'

const title=(s:Shape)=>s==='done'?'跳过':s
function Recipe({name,scheme}:{name:Shape,scheme:Scheme}){
  const [reuse,setReuse]=useState(false)
  const steps=useMemo(()=>studyPath(name,reuse),[name,reuse])
  const swap=name==='J'||name==='Y'
  const base=swap?'J':'S'
  const info=cmll(scheme).find(c=>c.topic==='cards'&&c.id===(swap?'':'o-')+(reuse?base:name).toLowerCase())!
  function explain(i:number){
    if(reuse&&swap&&i===0)return '先从右面提角，再反开前面。左后半桥保持不动。'
    if(reuse&&i===info.beats.length-1)return swap?
      '还前面，右面半转后让顶层让位，收回右面。原来零对，现在应有一对。原来一对放左，现在应有四对。':
      '最后才用半圈。收右面让底角回桥，再数顶色朝上的角。一轮后可能只有一个朝上。'
    return info.beats[i].why
  }
  return <div className="cg-recipe">
    <div className="cg-tabs">
      <button aria-pressed={!reuse} onClick={()=>setReuse(false)}>用 {name} 公式</button>
      <button aria-pressed={reuse} onClick={()=>setReuse(true)}>复用{swap?'邻换 J':'小鱼 S'}</button>
    </div>
    <p>{reuse?swap?pairRule:fishRule+'每做一遍 S 就重新数，四个都朝上就停。':name==='AS'?
      '上图为比较两条鱼，把朝上的角放在了左前。用反小鱼公式时，要把这个角移到右后。':info.intro}</p>
    {name===base&&<p>这就是两公式法中的一套，两种走法相同。</p>}
    <div className="cg-recipe-line"><b>{reuse?base:name}</b>
      <code>{info.beats.map(b=>b.moves.join(' ')).join(' · ')}</code>
    </div>
    <p>{name==='S'||name==='AS'?'S 和 AS 是鱼形名称。':''}动作中 U 转顶层，R 转右层，F 转前层。正对该面，默认顺时针转 90°，加 ′ 反转，加 2 转半圈。{name==='L'&&!reuse&&'小写 r 同转右边两层。'}圆点只用来分组。</p>
    <details className="cg-read">
      <summary>这套公式每一段在做什么？</summary>
      {info.beats.map((b,i)=><p key={i}><strong>{b.moves.join(' ')} · {b.title}</strong><br/>{explain(i)}</p>)}
    </details>
    <b>从上图出发，每组做完再看</b>
    <ol>{steps.map(({moves,end,title},i)=>{
      const type=shapeOf(end)
      const {signature,pairs}=readCorners(end)
      let result=type+' 类 · '+shapes[type].tag
      if(swap)result=type==='done'?'四侧都有同色对':pairs[0]==='L'?'同色对已经在左面':'出现一对，接下来放左边'
      else if(signature==='UUUU')result='四个顶角都朝上'
      else if(reuse&&moves.length===1)result='左前上角的'+scheme.U+'色已朝'+directions[signature[0] as Face]+'，可以做小鱼了'
      return <li key={i}>
        <Diagram cube={end} scheme={scheme} topOnly={!swap} letters/>
        <div><strong>{i+1}. {moves.length===1?moves[0]+' · ':''}{title}</strong><p>{result}</p></div>
      </li>
    })}</ol>
    <p>{swap?'现在按桥的颜色转顶层对齐。':'定向完成。换位要重新看四个侧面，同一种朝向可能接不同的换位。'}</p>
  </div>
}

type Props={scheme:Scheme,initial?:Shape,section?:string,onStudy?:()=>void,collapsed?:boolean}
export function CornerGuide({scheme,initial='U',section='intro',onStudy,collapsed=false}:Props){
  const key='cornerGuide.'+section
  const [open,setOpen]=useState(()=>!collapsed&&!read<boolean>(key))
  const [choice,choose]=useState<Shape>(initial)
  const [show,setShow]=useState(false)
  const [turned,turn]=useState(false)
  const group=families.find(g=>g.examples.some(n=>n===choice))!
  const swap=group.count===4
  function select(name:Shape){
    choose(name);turn(false);setShow(false)
  }
  function toggle(){
    if(open)write(key,true)
    setOpen(!open)
  }
  return <section className="corner-guide" aria-label="顶角入门图解">
    <button className="cg-heading" aria-expanded={open} onClick={toggle}>
      <span>先学怎么看顶角 · 形态与公式</span><ChevronDown/>
    </button>
    {open&&<div className="cg-body">
      <p><strong>CMLL 就是桥式里的顶角还原。</strong> C 指角块（Corners），LL 指最后一层（Last Layer），M 指可暂时打乱的中层。先让四角顶色朝上，叫定向。再让四角排对，叫换位。</p>
      <p>按{scheme.D}底、{scheme.L}左、{scheme.F}前拿好，从上往下看。图下方是靠你的前面，外圈窄条是侧贴。顶色是<b>{scheme.U}色</b>，忽略中心和棱。每个角只找一张{scheme.U}贴。</p>
      <h3>第一眼 · 几个角的{scheme.U}色朝上？</h3>
      <div className="cg-tabs" role="group" aria-label="按朝上的角数看例图">
        {families.map(g=><button key={g.count} aria-pressed={group===g} onClick={()=>select(g.examples[0])}>
          {g.count} 个<small>{g.count===4?'O · 换位':g.examples.join(' / ')}</small>
        </button>)}
      </div>
      <p><strong>第二眼</strong>　{group.tip}</p>
      <div className="cg-figures">{group.examples.map(n=>{
        const cube=exampleFor(n)
        return <button key={n} aria-pressed={n===choice} onClick={()=>select(n)}>
          <Diagram cube={turned?apply(cube,['U']):cube} scheme={scheme} topOnly={!swap} letters/>
          <b>{title(n)}</b><small>{shapes[n].tag}</small>
        </button>
      })}</div>
      <div className="cg-compare">
        <button onClick={()=>{turn(!turned);setShow(false)}}>{turned?'回到标准图':'转一下顶层看变化'}</button>
        <small>{turned?'位置变了，类别不变。':'点图看区别，图中是例子。'}</small>
      </div>
      <p className="cg-note">{turned?'俯视顺时针转了 90°。把每张顶色贴跟着角一起看。转回标准图，再按图中方向起手。':<><b>{title(choice)} · {shapes[choice].tag}</b>　{shapes[choice].look}</>}</p>
      {!turned&&<p>{swap?'O 表示四角已定向。J、Y 借用顶层换位公式的名字，看角怎样交换即可。':
        'H、Pi、U、T、L 是形态的惯用代号。按贴纸朝向辨认，不必在顶面拼出字母。“U 类”是形态，公式里的 U 才是转顶层。'}</p>}
      {!turned&&!swap&&<details className="cg-read">
        <summary>看懂图上的四个字母 · {readCorners(exampleFor(choice)).signature}</summary>
        <p>从左前开始，依次看右前、右后、左后。上 U、前 F、右 R、后 B、左 L。比如 LUUL 读作左、上、上、左，描述的是贴纸朝向。</p>
      </details>}
      {choice!=='done'&&!turned&&<button className="cg-action" aria-expanded={show}
        onClick={()=>{if(!show)onStudy?.();setShow(!show)}}>{show?'收起走法':'看 '+choice+' 的公式和两公式走法'}</button>}
      {show&&<Recipe name={choice} scheme={scheme}/>}
      <button className="cg-end" onClick={toggle}>收起图解，自己判断</button>
    </div>}
  </section>
}
