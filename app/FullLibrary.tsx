import { useEffect, useMemo, useState } from 'react'
import { ArrowLeft, ArrowRight, Bookmark, Focus, Play, RotateCcw, ScanEye } from 'lucide-react'
import { apply, at, solved, timeline, type Cube, type Move, type Scheme } from './cube'
import { describeMove, inverseMove } from './setup'
import { fullCases, identifyCmll } from './fullCmll'
import { signatures, type Group } from './cmllAlgorithms'
import { read, write } from './progress'
import type { Settings } from './Library'
import { Header, Transport } from './controls'
import { CubeView, home, type Camera } from './CubeView'
import { usePlayer } from './player'
import { Checkpoint } from './Checkpoint'
import { Comparison, corners, Diagram, type Card } from './FullDiagram'
import { FullQuiz } from './FullQuiz'
import './fullLibrary.css'

const groupHints:Record<Group,string>={
  O:'4 枚朝上 · 数四侧同色对',H:'0 枚朝上 · 两侧有顶色对',Pi:'0 枚朝上 · 一侧有顶色对',
  U:'2 枚相邻 · 另两贴同面',T:'2 枚相邻 · 另两贴相背',L:'2 枚朝上 · 分居对角',
  S:'1 枚朝上放左前 · 右前朝前',AS:'1 枚朝上放右后 · 左前朝前',
}
const groups=Object.keys(signatures) as Group[]
const angles:Move[][]=[[],['U'],['U2'],["U'"]]

type Collection={
  items:Card[]
  favorites:string[]
  toggle:(id:string)=>void
}
function Save({item,favorites,toggle}:Pick<Collection,'favorites'|'toggle'>&{item:Card}) {
  const saved=favorites.includes(item.id)
  return <button className="fc-save" aria-pressed={saved} aria-label={`收藏 ${item.title}`}
    title={saved?'取消收藏':'收藏'} onClick={()=>toggle(item.id)}>
    <Bookmark fill={saved?'currentColor':'none'}/>
  </button>
}

function Catalog({scheme,items,favorites,toggle}:Collection&{scheme:Scheme}) {
  const [group,setGroup]=useState<Group>()
  const [only,setOnly]=useState(false)
  const filtered=items.filter(c=>(!only||favorites.includes(c.id))&&(!group||c.group===group))
  return <main className="wrap fc fc-catalog">
    <div className="fc-hero fc-row">
      <div>
        <span className="eyebrow">CMLL · 8 组 / 42 式</span>
        <h1>完整顶角公式库</h1>
        <p>双桥完成后，先数朝上的{scheme.U}色角贴，再比其余贴纸。一次判断，同时解决朝向与排列。</p>
        <a className="fc-link" href="#cards">刚学顶角？从入门 7 + 2 开始 →</a>
        <a className="fc-link" href="#advanced/corners">用收藏和错题练指法与末拍追棱 →</a>
      </div>
      <a className="primary" href="#full/quiz"><ScanEye/>随机识别训练</a>
    </div>
    <div className="fc-filters" role="group" aria-label="筛选公式">
      <button aria-pressed={!group} onClick={()=>setGroup(undefined)}>全部</button>
      {groups.map(g=><button key={g} aria-pressed={g===group} onClick={()=>setGroup(g)}>{g}</button>)}
      <button className="fc-only" aria-pressed={only} onClick={()=>setOnly(!only)}>
        <Bookmark/>只看收藏 · {favorites.length}
      </button>
    </div>
    <div className="fc-row fc-legend">
      <span>俯视图下方朝自己 · 窄条是侧贴，灰色不用看 · 对色：{scheme.L}与{scheme.R}、{scheme.F}与{scheme.B}</span>
      <span role="status">{filtered.length} 式</span>
    </div>
    {groups.map(g=>{
      const rows=filtered.filter(c=>c.group===g)
      return !!rows.length&&<section key={g} className="fc-group">
        <h2>{g} <span>{groupHints[g]}</span></h2>
        <div className="fc-cards">
          {rows.map(c=><article key={c.id}>
            <a href={'#full/'+c.id} aria-label={c.title}>
              <b>{c.title.split(' · ')[0]}</b>
              <Diagram cube={c.start} scheme={scheme}/>
              <span>{c.title.split(' · ').slice(1).join(' · ')}</span>
            </a>
            <Save item={c} favorites={favorites} toggle={toggle}/>
          </article>)}
        </div>
      </section>
    })}
    {!filtered.length&&<p className="fc-empty">这里还没有收藏。点公式卡右上角的书签，下次就能集中复习。
      <button className="link" onClick={()=>setOnly(false)}>查看未收藏的公式</button></p>}
    <p className="fc-end">还有一种不用做公式：四角顶色朝上，四侧角贴各自成对，按需转 U 对齐双桥即可。<a className="fc-link" href="#cmll/align">练习跳过 →</a></p>
  </main>
}

function evaluate(cube:Cube) {
  const match=identifyCmll(cube)
  if(!match)return {ok:false,message:'双桥还没回来。检查左右下两排，特别是后面的底角。'}
  if(match.id!=='skip')return {ok:false,message:'双桥完整，顶角还没排好。先检查顶色朝向，再找四侧的同色角贴对。'}
  if(match.post.length)return {ok:false,message:`四角已经成对，只差 ${match.post[0]} 接上双桥。`}
  return {ok:true,message:'顶角已定向、排对并接上双桥。六棱可以未解。'}
}

function Detail({scheme,change,item,items,favorites,toggle}:Settings&Collection&{item:Card}) {
  const key='cmll.1.'+item.id
  const [saved]=useState(()=>read<{angle:number;alt:boolean;step:number}>(key))
  const [angle,setAngle]=useState(saved&&[0,1,2,3].includes(saved.angle)?saved.angle:0)
  const [alt,setAlt]=useState(saved?.alt===true)
  const [cam,setCam]=useState<Camera>(home)
  const [focus,setFocus]=useState(false)
  const setup=useMemo(()=>[...item.setup,...angles[angle]],[item,angle])
  const start=useMemo(()=>apply(item.start,angles[angle]),[item,angle])
  // Undo exactly the chosen view offset, even for symmetric H and O cases.
  // Both demonstrations then reach the same canonical frame before the first beat.
  const {pre,beats,moves}=useMemo(()=>{
    const pre=angles[angle].map(inverseMove)
    const parts=alt?[{
      title:'备选手顺',moves:item.alternate,
      why:'和主手顺从同一题面出发，末尾已包含这道题需要的对齐。换到实物的新题时，按桥色重新判断末尾的 U。',
    }]:[...item.beats]
    if(pre.length)parts.unshift({
      title:'转回标准图',moves:pre,
      why:'这是你选择的额外角度。先把顶层转回标准起手，公式本身的起手动作仍要做。',
    })
    const moves:Move[]=[]
    const beats=parts.map(b=>{
      const from=moves.length
      moves.push(...b.moves)
      return {...b,from,to:moves.length}
    })
    return {pre,beats,moves}
  },[angle,alt,item])
  const frames=useMemo(()=>timeline(start,moves),[start,moves])
  const p=usePlayer(moves,0,saved&&Number.isInteger(saved.step)&&saved.step<=moves.length?saved.step:0)
  const step=Math.round(p.time)
  useEffect(()=>write(key,{angle,alt,step}),[key,angle,alt,step])
  const scene=at(frames,moves,p.time)
  const card=item.group==='O'?(item.id==='o-1'?'j':'y'):'o-'+item.group.toLowerCase()
  const next=items[(items.indexOf(item)+1)%items.length]
  const current=beats.find(b=>scene.index>=b.from&&scene.index<b.to)!

  useEffect(()=>{
    function keys(e:KeyboardEvent) {
      if(e.ctrlKey||e.metaKey||e.altKey||document.querySelector('dialog[open]')||
        e.target instanceof HTMLElement&&e.target.matches('input,select,button,a,summary'))return
      if(e.code==='Space'){e.preventDefault();p.playing?p.pause():p.play()}
      if(e.key==='ArrowLeft')p.step(-1)
      if(e.key==='ArrowRight')p.step(1)
    }
    window.addEventListener('keydown',keys)
    return ()=>window.removeEventListener('keydown',keys)
  },[p])

  return <>
    <Header title={item.title} scheme={scheme} change={change} pause={p.pause}/>
    <main className="wrap fc fc-detail">
      <div className="fc-row fc-nav">
        <a href="#full"><ArrowLeft/>完整公式库</a>
        <a href={'#full/'+next.id}>下一式 · {next.title.split(' · ')[0]}<ArrowRight/></a>
      </div>
      <div className="fc-layout">
        <section className="fc-read">
          <div className="fc-row"><h1>{item.title}</h1><Save item={item} favorites={favorites} toggle={toggle}/></div>
          <div className="fc-start">
            <Diagram cube={start} scheme={scheme} letters/>
            <div>
              <b>题面角度 · 只转顶层</b>
              <div className="segment" role="group" aria-label="选择题面角度">
                {angles.map((u,i)=><button key={i} aria-pressed={angle===i} onClick={()=>{p.seek(0);setAngle(i)}}>{u[0]??'标准'}</button>)}
              </div>
              <small>{pre.length?`先转 ${pre[0]} 回标准图，再读下面的线索。`:'图下是前面，窄条是侧贴。'}</small>
            </div>
          </div>
          <p>{item.cue}</p>
          <small>标准朝向 {item.signature} · 左前 → 右前 → 右后 → 左后</small>
          <small>侧色中，{scheme.L}与{scheme.R}、{scheme.F}与{scheme.B}是对色，其余不同色为邻色。</small>
          <div className="fc-row fc-practice">
            <Checkpoint scheme={scheme} setup={setup} storageKey={'full.'+item.id} pause={p.pause} evaluate={evaluate} label="从题面自己试"/>
            <a className="fc-link" href={'#full/quiz-'+item.id}>换角度练识别 →</a>
          </div>
        </section>
        <section className="viewer fc-demo">
          <div className="stage">
            <div className="stage-top row">
              <div className="segment">
                {['主手顺','备选手顺'].map((title,i)=><button key={title} aria-pressed={alt===!!i}
                  onClick={()=>{p.seek(0);setAlt(!!i)}}>{title}</button>)}
              </div>
              <button className="reset" aria-label="复位视角" onClick={()=>setCam(home)}><RotateCcw/><span>复位视角</span></button>
            </div>
            <div className="models">
              <CubeView cube={scene.cube} move={scene.move} progress={scene.progress} scheme={scheme}
                camera={cam} onCamera={setCam} targets={corners} aids={{focus,trail:true,xray:false,labels:false}}/>
            </div>
            <div className="view-row row">
              <button className="link" aria-pressed={focus} onClick={()=>setFocus(!focus)}><Focus/>{focus?'显示全色':'聚焦顶角'}</button>
              <div className="views">
                <button onClick={()=>setCam(home)}>左前</button>
                <button onClick={()=>setCam([35,30])}>右前</button>
                <button onClick={()=>setCam([0,85])}>俯视</button>
              </div>
            </div>
          </div>
          <div className="move-caption"><b>{scene.move}</b>{describeMove(scene.move!)}</div>
          <Transport p={p} moves={moves}/>
          <div className="fc-explain">
            <div className="fc-row"><b>{alt?'备选手顺':'分组慢放'} · {moves.length} 手</b><small>点一组单独播放</small></div>
            <div className="fc-beats">
              {beats.map(b=><button key={b.from} aria-current={current===b?'step':undefined} onClick={()=>p.playTo(b.to,b.from)}>
                <Play/><code>{b.moves.join(' ')}</code>
              </button>)}
            </div>
            <p><b>{current.title} · </b>{current.why}</p>
            {p.time===p.end&&<p role="status" className="feedback ok">{evaluate(frames[p.end]).message}</p>}
            {!alt&&<p className="fc-grip"><b>指法建议 · </b>{item.grip}</p>}
            {step>0&&<Checkpoint scheme={scheme} setup={[...setup,...moves.slice(0,step)]}
              storageKey={'full.'+item.id} pause={()=>p.seek(step)} evaluate={evaluate} label={`接管第 ${step} 手后的局面`}/>}
            <small>小写 r 带右边两层。模型已核对终点，指法请按自己的手感调整。</small>
          </div>
        </section>
        <div className="fc-more">
          <Comparison item={item} items={items} scheme={scheme}/>
          <a className="fc-link" href={'#lab/'+item.id}>到实验室 · 同步比较主备手顺与六棱终态 →</a>
          <a href={'#cards/'+card} className="fc-link">回看入门卡 · {item.group==='O'?card==='j'?'J 邻换':'Y 对角换':item.group+' 定向'} →</a>
          <p>实物自检：四角{scheme.U}贴朝上，四侧角贴与桥色接齐，左右下两排恢复。棱和中层中心可以留到下一步。</p>
        </div>
      </div>
    </main>
  </>
}

export function FullLibrary({scheme,change,id}:Settings&{id?:string}) {
  const items=useMemo(()=>fullCases(scheme).map(c=>({...c,start:apply(solved,c.setup)})),[scheme])
  const [favorites,setFavorites]=useState(()=>{
    const raw=read<string[]>('favorites')
    return Array.isArray(raw)?items.filter(c=>raw.includes(c.id)).map(c=>c.id):[]
  })
  function toggle(key:string) {
    const updated=favorites.includes(key)?favorites.filter(k=>k!==key):[...favorites,key]
    write('favorites',updated)
    setFavorites(updated)
  }
  const collection={items,favorites,toggle}
  const item=items.find(c=>c.id===id)
  if(item)return <Detail key={id} {...collection} scheme={scheme} change={change} item={item}/>
  const target=items.find(c=>'quiz-'+c.id===id)
  const quiz=id==='quiz'||!!target
  return <>
    <Header scheme={scheme} change={change} title={quiz?'顶角识别训练':'完整顶角公式库'} pause={()=>{}}/>
    {quiz?<FullQuiz key={id} scheme={scheme} items={items} target={target}/>:
      <Catalog {...collection} scheme={scheme}/>}
  </>
}
