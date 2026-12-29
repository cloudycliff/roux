import {useState} from 'react'
import {directions,solved,type Cube,type Face,type Scheme} from './cube'
import {families,positionsFor,type Shape} from './cornerStudy'
import {Diagram} from './FullDiagram'
import './cornerGuide.css'

const clues={
  H:'有两对车灯',Pi:'只有一对车灯',S:'小鱼',AS:'反小鱼',
  U:'剩下两张在同一面',T:'剩下两张在相对的两面',L:'朝上的两个角斜着相对'
}
const pairMarks:Partial<Record<Face,string[]>>={L:['0L','3L'],F:['0F','1F'],R:['1R','2R'],B:['2B','3B']}

type Props={scheme:Scheme,unit:'orient'|'permute',onPick:(c:Cube)=>void}
export function CornerMatch({scheme,unit,onPick}:Props){
  const [count,choose]=useState<number>()
  const orient=unit==='orient'
  const group=families.find(g=>g.count===count)
  function options(name:Shape){
    return positionsFor(name).map(({key,cube})=>{
      const pair=name==='J'?key as Face:undefined
      const label=pair?directions[pair]+'面成对':name==='Y'?'一对也没有':'四面都成对'
      return <button key={key} data-pattern={key} onClick={()=>onPick(cube)}>
        <Diagram cube={cube} scheme={scheme} letters topOnly={orient} mark={pair&&pairMarks[pair]}/>
        {!orient&&<b>{label}</b>}
      </button>
    })
  }
  return <section className="corner-guide corner-match" aria-label="按实物选图">
    <div className="cg-body">
      <h3>{orient?'从上往下看，几个角的'+scheme.U+'色朝上？':'绕着看一圈，哪一面有一对？'}</h3>
      <p>把{scheme.F}面朝向自己，图里写着“前”的一边就靠近你。{orient?
        '只数四个角，先别管中间的十字。':'看每个侧面最上面一排。两头颜色一样就算一对，中间那格跳过。'}</p>
      {orient?<><div className="cg-tabs" role="group" aria-label="朝上的角数">
        {families.map(g=><button key={g.count} data-count={g.count} aria-pressed={count===g.count}
          onClick={()=>choose(g.count)}>{g.count} 个</button>)}
      </div>
      {group&&(group.count===4?<button className="cg-end" onClick={()=>onPick(solved)}>四个角都朝上了，去核对</button>:<>
        <p>先别转魔方。外圈的窄条是侧面的贴纸。{count===0?'同一面有两张'+scheme.U+'色贴纸，就像一对车灯。':''}对照四张{scheme.U}色贴纸的位置，点和手里一样的图。</p>
        {group.examples.map(name=><div key={name}>
          <b>{name} · {clues[name]}</b><div className="cg-figures">{options(name)}</div>
        </div>)}
      </>)}</>:<>
        <p>只找到一对，就看它在哪一面。图里圈出的是这一对，颜色可以和你的不同。</p>
        <div className="cg-figures">{options('J')}</div>
        <div className="cg-figures">{options('Y')}{options('done')}</div>
      </>}
    </div>
  </section>
}
