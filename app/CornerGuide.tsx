import {useMemo,useState} from 'react'
import {ChevronDown} from 'lucide-react'
import {apply,directions,type Face,type Scheme} from './cube'
import {cmll,fishRule,readCorners} from './cmll'
import {Diagram} from './FullDiagram'
import {exampleFor,families,shapes,shapeOf,studyPath,type Shape} from './cornerStudy'
import {read,write} from './progress'
import './cornerGuide.css'

const title=(s:Shape)=>s==='done'?'跳过':s==='J'||s==='Y'?s+'-perm':s
function Recipe({name,scheme}:{name:Shape,scheme:Scheme}){
  const [reuse,setReuse]=useState(false)
  const steps=useMemo(()=>studyPath(name,reuse),[name,reuse])
  const swap=name==='J'||name==='Y'
  const base=swap?'J':'S'
  const info=cmll(scheme).find(c=>c.topic==='cards'&&c.id===(swap?'':'o-')+(reuse?base:name).toLowerCase())!
  const single=name===base
  function explain(i:number){
    if(reuse&&swap&&i===0)return '先动右面，把角带上来。接着把前面逆时针转一下，给它让出位置。'
    if(reuse&&i===info.beats.length-1)return swap?
      '做完第一遍，先找新出现的一对。把它转到左边，再做第二遍。这次要检查四个侧面是不是都有一对。':
      '最后才把顶层转半圈。右面转回来，两座桥就都好了。再数一数，有几个角的顶色朝上？'
    return info.beats[i].why
  }
  return <div className="cg-recipe">
    {!single&&<div className="cg-tabs">
      <button aria-pressed={!reuse} onClick={()=>setReuse(false)}>{swap?'用 Y-perm':'用 '+name+' 公式'}</button>
      <button aria-pressed={reuse} onClick={()=>setReuse(true)}>{swap?'做两次 J-perm':'只用小鱼 S'}</button>
    </div>}
    <p>{reuse?swap?'保持现在的拿法，做一遍 J-perm。找到新出现的同色对，把它转到左面，再做一遍 J-perm。':
      fishRule:
      name==='AS'?'先把顶层转半圈，让唯一朝上的那一角从左前移到右后。然后照下面做反小鱼。':info.intro}</p>
    <div className="cg-recipe-line"><b>{title(reuse?base:name)}</b>
      <code>{info.beats.map(b=>b.moves.join(' ')).join(' · ')}</code>
    </div>
    <details className="cg-read">
      <summary>U、R 和小撇号怎么读？</summary>
      <p>U 转顶层，R 转右面，F 转前面。正对要转的面看，顺时针转四分之一圈。带 ′ 就反过来转，带 2 就转半圈。{name==='L'&&!reuse&&'小写 r 要把右边两层一起转。'}圆点是分段，方便跟着念。</p>
    </details>
    <details className="cg-read">
      <summary>这套公式每一段在做什么？</summary>
      {info.beats.map((b,i)=><p key={i}><strong>{b.moves.join(' ')} · {b.title}</strong><br/>{explain(i)}</p>)}
    </details>
    <b>每做完一组，停下来对照一下</b>
    <ol>{steps.map(({moves,end,title},i)=>{
      const type=shapeOf(end)
      const {signature,pairs}=readCorners(end)
      let result=type+' 类 · '+shapes[type].tag
      if(swap)result=type==='done'?'四面都成对了':pairs[0]==='L'?'这一对已经在左面了':'在'+directions[pairs[0]]+'面找到一对了，把它转到左边'
      else if(signature==='UUUU')result='四个角的'+scheme.U+'色都朝上了'
      else if(reuse&&moves.length===1)result='左前上角的'+scheme.U+'色已朝'+directions[signature[0] as Face]+'，可以做小鱼了'
      return <li key={i}>
        <Diagram cube={end} scheme={scheme} topOnly={!swap} letters/>
        <div><strong>{i+1}. {moves.length===1?moves[0]+' · ':''}{title}</strong><p>{result}</p></div>
      </li>
    })}</ol>
    <p>{swap?'如果顶排和下面的桥还错着，只转顶层，把相同的颜色对齐。':'四个角的顶色都朝上了。下一步，绕着自己的魔方找同色对，看看哪一面顶排两头颜色相同。'}</p>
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
      <p><strong>搭好两座桥，接下来只看顶层的四个角。</strong> 先把角上的四张{scheme.U}色贴纸都翻到上面，这叫定向。我们把{scheme.U}色叫作顶色。再把角排到该去的位置，这叫换位。两步合起来就是 CMLL。</p>
      <p>把{scheme.F}面朝向自己，{scheme.D}面朝下。从上往下看，图里写着“前”的一边靠近你。外圈的小窄条是侧面的贴纸，灰格先不用管。</p>
      <h3>数一数，有几个角的{scheme.U}色朝上？</h3>
      <div className="cg-tabs" role="group" aria-label="按朝上的角数看例图">
        {families.map(g=><button key={g.count} aria-pressed={group===g} onClick={()=>select(g.examples[0])}>
          {g.count} 个<small>{g.count===4?'O · 换位':g.examples.join(' / ')}</small>
        </button>)}
      </div>
      <p><strong>再看侧面</strong>　{group.tip}</p>
      <div className="cg-figures">{group.examples.map(n=>{
        const cube=exampleFor(n)
        return <button key={n} aria-pressed={n===choice} onClick={()=>select(n)}>
          <Diagram cube={turned?apply(cube,['U']):cube} scheme={scheme} topOnly={!swap} letters/>
          <b>{title(n)}</b><small>{shapes[n].tag}</small>
        </button>
      })}</div>
      <div className="cg-compare">
        <button onClick={()=>{turn(!turned);setShow(false)}}>{turned?'回到标准图':'转一下顶层看变化'}</button>
        <small>{turned?'位置变了，类别不变。':'点一张图，看看怎么做。'}</small>
      </div>
      <p className="cg-note">{turned?'俯视顺时针转了 90°。把每张顶色贴跟着角一起看。转回标准图，再按图中方向起手。':<><b>{title(choice)} · {shapes[choice].tag}</b>　{shapes[choice].look}</>}</p>
      {!turned&&<p>{swap?'O 表示四角已定向。J-perm 交换相邻的两个角，Y-perm 交换斜对角的两个角。':
        'H、Pi、U、T、L 是形态的惯用代号。按贴纸朝向辨认，不必在顶面拼出字母。“U 类”是形态，公式里的 U 才是转顶层。'}</p>}
      {!turned&&!swap&&<details className="cg-read">
        <summary>CMLL 和这四个字母怎么读 · {readCorners(exampleFor(choice)).signature}</summary>
        <p>C 指角块（Corners），LL 是最后一层（Last Layer）。M 指中层，这一步允许它暂时打乱。</p><p>从左前开始，依次看右前、右后、左后。上 U、前 F、右 R、后 B、左 L。比如 LUUL 读作左、上、上、左，描述的是贴纸朝向。</p>
      </details>}
      {choice!=='done'&&!turned&&<button className="cg-action" aria-expanded={show}
        onClick={()=>{if(!show)onStudy?.();setShow(!show)}}>{show?'收起走法':choice==='J'?'看 J-perm 怎么做':choice==='S'?'看小鱼 S 怎么做':'比较两种走法'}</button>}
      {show&&<Recipe name={choice} scheme={scheme}/>}
      <button className="cg-end" onClick={toggle}>收起图解，自己判断</button>
    </div>}
  </section>
}
