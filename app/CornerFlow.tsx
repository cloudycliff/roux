import { useEffect, useMemo, useRef, useState, type RefObject } from 'react'
import { Box, Hand, Play, RotateCcw } from 'lucide-react'
import type { Settings } from './Library'
import { Header, Manual, Transport } from './controls'
import { CubeView, home } from './CubeView'
import { PhysicalSetup } from './PhysicalSetup'
import { Comparison, Diagram, type Card } from './FullDiagram'
import { fullCases } from './fullCmll'
import { apply, solved, type Scheme } from './cube'
import { facing, pieceName, sample, six, slot } from './labModel'
import { eoState } from './lse'
import { usePlayer, type Player } from './player'
import { usePractice } from './practice'
import { describeMove } from './setup'
import { read, write } from './progress'
import { studyItems } from './study'
import {
  backgrounds, checkCorners, exercise, feelings, handsFor, laneName, lanes, newRound, other, pairOf,
  pairs, phases, recognize, resetPractice, resume, tracking,
  type Book, type Exercise, type Guess, type Hands, type Lane, type Phase, type Round,
} from './cornerFlowModel'
import './fullLibrary.css'
import './cornerFlow.css'

const key='advanced.corners.1'
const label=(item:Card)=>item.title.split(' · ')[0]
const bgNames=['甲','乙','丙']
type Lesson={
  scheme:Scheme; item:Card; q:Round; change:(patch:Partial<Round>)=>void
  hands:Hands; save:(patch:Partial<Hands>)=>void
  start:(phase:Phase,id?:string,given?:boolean)=>void
}

export function CornerFlow({scheme,change}:Settings) {
  const items=useMemo(()=>fullCases(scheme).map(c=>({...c,start:apply(solved,c.setup)})),[scheme])
  const [book,setBook]=useState<Book>(()=> {
    const saved=read<Book>(key+'.hands')
    return Object.fromEntries(items.map(c=>[c.id,handsFor(saved?.[c.id])]))
  })
  const [q,setQ]=useState(()=>resume(read<Round>(key),items)??newRound('read',pick('pi-3'),'main'))
  const pause=useRef(()=>{})
  const hands=book[q.id],item=items.find(c=>c.id===q.id)!
  const quiz=q.phase==='read'||q.answer==='new'||q.answer==='retry'
  const [sources]=useState(()=>{
    const favorites=read<string[]>('favorites')
    return {saved:Array.isArray(favorites)?favorites:[],wrong:studyItems()
      .filter(s=>s.skill==='full'&&s.mistake).map(s=>s.path.replace('full/quiz-',''))}
  })
  const saved=items.filter(c=>sources.saved.includes(c.id))
  const wrong=items.filter(c=>sources.wrong.includes(c.id)||book[c.id].mistake)
  useEffect(()=>write(key,q),[q])
  useEffect(()=>write(key+'.hands',book),[book])
  function pick(id:string) {return pairOf(id)[Math.floor(Math.random()*2)]}
  function start(phase:Phase,id=q.id,given=false) {
    if(phase==='hands'&&q.phase===phase&&q.id===id)return
    const next=phase==='hands'||given?id:pick(id)
    setQ(newRound(phase,next,book[next].first,q.angle,given))
    window.scrollTo({top:0})
  }
  const lesson:Lesson={scheme,item,q,hands,start,
    change:patch=>setQ(prev=>({...prev,...patch})),
    save:patch=>setBook(prev=>({...prev,[q.id]:{...prev[q.id],...patch}}))}
  const options=(cards:Card[])=>cards.map(c=><option key={c.id} value={c.id}>{c.title}</option>)
  return <>
    <Header scheme={scheme} change={change} title="顶角与手法" pause={()=>pause.current()} midSetup={q.mode==='setup'||q.step>0}/>
    <main className="wrap fc corner-flow">
      <a href="#advanced">← 进阶教学</a>
      <div className="cf-head fc-row">
        <h1>顶角与手法</h1>
        <div className="cf-choices" role="group" aria-label="练习阶段">
          {(Object.keys(phases) as Phase[]).map((phase,i)=><button key={phase} aria-pressed={q.phase===phase}
            onClick={()=>{if(q.phase!==phase)start(phase)}}>{i+1} · {phases[phase]}</button>)}
        </div>
      </div>
      {q.mode!=='setup'&&<div className="cf-picker fc-row">
        {quiz?<label>易混对
          <select aria-label="易混对" value={pairOf(q.id)[0]} onChange={e=>start(q.phase,e.target.value)}>
            {pairs.map(ids=><option key={ids[0]} value={ids[0]}>{ids.map(id=>label(items.find(c=>c.id===id)!)).join(' / ')}</option>)}
          </select>
        </label>:<label>练这一式
          <select aria-label="练这一式" value={q.id} onChange={e=>start(q.phase,e.target.value,true)}>
            <optgroup label="完整库">{options(items)}</optgroup>
          </select>
        </label>}
        <label>从收藏或错题选式
          <select aria-label="从收藏或错题选式" value="" onChange={e=>start('hands',e.target.value)}>
            <option disabled value="">收藏 {saved.length} · 错题 {wrong.length}</option>
            <optgroup label="公式库收藏">{options(saved)}</optgroup>
            <optgroup label="错题 · 完整库与本课">{options(wrong)}</optgroup>
          </select>
        </label>
        <a href="#full">去公式库收藏 →</a>
      </div>}
      {quiz?<Recognition {...lesson} items={items}/>:
        <Practice key={[q.phase,q.id,q.angle,q.lane,q.background,hands.first].join('.')} {...lesson} pause={pause}/>}
      <div className="cf-footer fc-row">
        <span>只在本机保留进度和手感。用熟悉的 7 + 2 也可以练。</span>
        <a href="#cards">回看入门 7 + 2 →</a>
      </div>
    </main>
  </>
}

function Recognition({scheme,items,item,q,save,change,start}:Lesson&{items:Card[]}) {
  const done=q.answer==='right'||q.answer==='fixed'
  const cube=q.angle?exercise(item,q.angle,q.background).start:item.start
  function submit(id:string) {
    const answer=recognize(q,id)
    if(q.answer==='new')save({mistake:answer==='retry'})
    change({answer})
  }
  return <div className="cf-grid">
    <section className="cf-card cf-diagram">
      <b className="eyebrow">{q.angle?'换了顶层角度 · 先认式，再跟转追棱':'只看四角 · 不看手顺'}</b>
      <Diagram cube={cube} scheme={scheme} letters/>
      <p>下方朝自己，窄条是侧贴。顶色{scheme.U}，对色是{scheme.F}与{scheme.B}、{scheme.L}与{scheme.R}。</p>
    </section>
    <section className="cf-card">
      {done?<>
        <p role="status">{q.answer==='right'?'首答正确':'重选正确 · 仍保留这次错题'}</p>
        <h2>{item.title}</h2>
        <p>{item.cue}</p>
        <Comparison key={item.id} item={item} items={items} scheme={scheme}/>
        <button className="primary" onClick={()=>start('hands')}>给出这式的手顺，练执行 →</button>
        <button className="link" onClick={()=>start('read')}>同一对再辨一次</button>
      </>:<>
        <h2>这两式，图上是哪一式？</h2>
        <p>先找{scheme.U}贴朝哪，再比侧色。{q.angle?'想象只转顶层到标准图，别转整颗魔方。':'只看颜色关系，不背具体颜色。'}</p>
        <div className="answers">
          {items.filter(c=>pairOf(q.id).includes(c.id)).map(c=>
            <button key={c.id} value={c.id} disabled={q.answer==='retry'&&c.id!==q.id}
              onClick={()=>submit(c.id)}>{c.title}</button>)}
        </div>
        {q.answer==='retry'&&<div className="feedback" role="status">再看一眼：{item.cue} 重选仍是同一题。</div>}
      </>}
    </section>
  </div>
}

function Practice(props:Lesson&{pause:RefObject<()=>void>}) {
  const {scheme:s,q,item,change,hands,save,start,pause}=props
  const mixed=q.phase==='mix',locked=mixed&&!q.guess
  const ex=useMemo(()=>exercise(item,q.angle,q.background),[item,q.angle,q.background])
  const lane=q.lane,path=ex[lane]
  const moves=useMemo(()=>locked?path.moves.slice(0,path.stop):path.moves,[locked,path])
  const p=usePlayer(moves,350,q.step),setup=usePlayer(ex.setup,1100,q.setupStep)
  const trial=usePractice(ex.start,true,{start:ex.start,history:q.history})
  const {history,pending}=trial.attempt!
  const [check,setCheck]=useState(false)
  const [camera,setCamera]=useState(home)
  const [drag,setDrag]=useState(false)
  const [focus,setFocus]=useState(false)
  const web=q.mode==='web'
  const step=Math.round(p.time),setupStep=Math.round(setup.time)
  useEffect(()=>{change({step,setupStep,history})},[step,setupStep,history])
  useEffect(()=>{
    pause.current=()=>{p.pause();setup.pause()}
    return ()=>{pause.current=()=>{}}
  },[pause,p.pause,setup.pause])
  function demo() {setup.pause();change({mode:'demo'})}
  if(q.mode==='setup')return <PhysicalSetup scheme={s} lesson={{name:label(item),setup:ex.setup,targets:['RUF','UF']}}
    player={setup} onBack={demo} onReady={()=>{p.seek(0);demo()}}/>

  const scene=sample(path.frames,moves,p.time)
  const target=mixed?tracking(ex,lane):undefined
  const atEnd=!web&&!locked&&p.time===p.end
  const result=web&&check&&!pending?checkCorners(trial.cube):undefined
  const next=moves[Math.floor(p.time)]
  const swap=(next:Lane,bg=q.background)=>{
    if(next!==lane||bg!==q.background)change(resetPractice(q,next,bg))
  }
  return <>
    <div className="cf-tools fc-row">
      <div>
        <h2>{item.title}</h2>
        {mixed?<p role="status">{q.answer==='given'?'指定练习':q.answer==='right'?'首答正确':'重选正确'} · 先做 <b>{ex.pre[0]}</b> 回标准图，再做完整手顺。</p>:
          <p>本轮先{laneName[hands.first]}，再{laneName[other(hands.first)]}。每次从同一题面开始。</p>}
      </div>
      <div className="cf-choices" role="group" aria-label="切换手顺">
        {lanes.map(l=><button key={l} aria-pressed={l===lane} onClick={()=>swap(l)}>{laneName[l]}</button>)}
      </div>
      {mixed&&<div className="cf-choices" role="group" aria-label="只换六棱背景">
        {backgrounds.map((_,i)=><button key={i} aria-pressed={q.background===i} onClick={()=>swap(lane,i)}>底局{bgNames[i]}</button>)}
      </div>}
    </div>
    <div className="cf-grid">
      <section className="viewer cf-view">
        <div className="stage">
          <div className="stage-top row">
            <div className="segment">
              <button aria-pressed={!web} onClick={demo}>跟转</button>
              <button aria-pressed={web} disabled={locked} onClick={()=>{p.pause();change({mode:'web'})}}><Hand/>网页自己转</button>
            </div>
            <button className="reset" aria-label="复位视角" onClick={()=>setCamera(home)}><RotateCcw/></button>
          </div>
          <div className="models">
            <CubeView scheme={s} camera={camera} onCamera={setCamera}
              cube={web?trial.cube:scene.cube} move={web?pending:scene.move} progress={web?trial.fraction:scene.progress}
              selected={target?[target.id]:[]} targets={target?atEnd?six:[target.id]:[]}
              aids={{focus,labels:mixed,xray:false,trail:!web,eo:mixed&&atEnd}}
              onTurn={web&&drag&&!pending?m=>{setCheck(false);trial.turn(m)}:undefined}/>
          </div>
          <div className="view-row row">
            <button className="link" onClick={()=>{p.pause();if(setup.time===setup.end)setup.seek(0);change({mode:'setup'})}}>
              <Box/>{setup.time>0&&setup.time<setup.end?'续摆实物':'实物摆题'}</button>
            {mixed&&<button className="link" aria-pressed={focus} onClick={()=>setFocus(!focus)}>{focus?'显示全色':'聚焦目标'}</button>}
            <div className="views">
              <button onClick={()=>setCamera([0,85])}>看顶</button>
              <button onClick={()=>setCamera([0,-85])}>看底</button>
            </div>
          </div>
        </div>
        {web?<>
          <Manual extended history={history} busy={!!pending} drag={drag} toggleDrag={()=>setDrag(!drag)}
            turn={m=>{setCheck(false);trial.turn(m)}} undo={()=>{setCheck(false);trial.undo()}}
            redo={trial.canRedo?()=>{setCheck(false);trial.redo()}:undefined} reset={()=>{setCheck(false);trial.begin(ex.start)}}
            back={demo} backLabel="回跟转"/>
          <button className="secondary" disabled={!!pending} onClick={()=>setCheck(true)}>核对双桥和顶角</button>
          {result&&<div role="status" className={'feedback'+(result.ok?' ok':'')}>{result.message}
            {result.ok&&<p>你这一条：{eoText(eoState(trial.cube),s)}</p>}</div>}
        </>:<>
          <div className="move-caption">{next?<>{scene.move?'正在转':'下一手'} <b>{next}</b>{describeMove(next)}</>:
            locked?'停在末拍前 · 先预测，暂不转动':'手顺完成 · 核对顶角与双桥'}</div>
          <Transport p={p} moves={moves}/>
        </>}
        <div className="cf-check">
          <details><summary>从复原态摆题 · {s.D}底 {s.L}左 {s.F}前</summary>
            <code>{ex.setup.join(' ')}</code>
            <p>换手顺、底局或持方后先还原再摆。续学前先核对屏幕整步。</p>
          </details>
          <p>实物自检：左右下两排恢复，四角{s.U}贴朝上，四侧角贴分别接上桥色。此时棱和中心可以未解。</p>
        </div>
      </section>
      <section className="cf-card">
        {mixed?<Forecast {...props} ex={ex} p={p}/>:<HandsOn {...props} ex={ex} p={p}/>}
        <div className="cf-next">
          {!mixed&&<>
            <button className="secondary" onClick={()=>{
              const first=other(hands.first)
              save({first});change(resetPractice(q,first))
            }}>下一轮 · 改为{laneName[other(hands.first)]}先试</button>
            <button className="primary" onClick={()=>start('mix')}>换角度，合起来练 →</button>
            <button className="link" onClick={()=>start('mix',item.id,true)}>只练这式的末拍追棱</button>
          </>}
          {mixed&&<button className="primary" onClick={()=>start('mix')}>同一对换角度再练 →</button>}
          <a href={'#full/'+item.id}>看标准图与易混对照 →</a>
        </div>
      </section>
    </div>
  </>
}

type Panel=Lesson&{ex:Exercise;p:Player}
function HandsOn({q,item,ex,hands,save,p,change}:Panel) {
  const lane=q.lane,notes=hands[lane],path=ex[lane]
  const edit=(patch:Partial<typeof notes>)=>save({[lane]:{...notes,...patch}})
  const active=path.beats.find(b=>p.time>b.from&&p.time<=b.to)??path.beats[0]
  return <>
    <h2>按拍试拧，记下不顺的地方</h2>
    <p>点手顺单练一拍。换手指重新握住就标「重抓」，层没拨齐或下一手接不上就标「卡手」。可同时标。</p>
    <div className="cf-beats">
      {path.beats.map((beat,i)=><div key={i}>
        <button aria-current={beat===active?'step':undefined} onClick={()=>{
          change({mode:'demo'});p.playTo(beat.to,beat.from)
        }}><Play/><code>{beat.moves.join(' ')}</code></button>
        {(['regrip','stuck'] as const).map(k=>{
          const marked=notes[k].includes(i),name=k==='regrip'?'重抓':'卡手'
          return <button key={k} aria-label={`第 ${i+1} 拍${name}`} aria-pressed={marked}
            onClick={()=>edit({[k]:marked?notes[k].filter(j=>j!==i):[...notes[k],i]})}>{name}</button>
        })}
      </div>)}
    </div>
    {active.why&&q.mode==='demo'&&<p>{active.why}</p>}
    <p className="fc-grip"><b>指法建议 · 未经真人试拧验证</b><br/>{lane==='main'?item.grip:
      path.moves.some(m=>m[0]==='r')?'遇到小写 r，左手只捏左层，右手带两层转。回到 R 时留意中层不要跟着走。':
      path.moves.includes('U2')?'试用食指、中指接拨 U2，上一手先拨齐再接半转。卡住就单练半转前后各一手。':
      '先捏稳不动的层，试着在上一拍末尾给下一次拨顶留出手指。需要换握时先停在整步，再单练前后两手。'}</p>
    <label className="cf-grip">{laneName[lane]} · 我的抓握
      <input maxLength={120} placeholder="如：第二拍前右拇指移到前面" value={notes.grip} onChange={e=>edit({grip:e.target.value})}/>
    </label>
    <p>实物试拧后自评 · 网页不会替你判断手感</p>
    <div className="cf-choices">
      {feelings.map(f=><button key={f} aria-pressed={f===notes.feel}
        onClick={()=>edit({feel:notes.feel===f?'':f})}>{f}</button>)}
    </div>
    <div className="cf-notes">
      {lanes.map(l=><p key={l}><b>{laneName[l]}</b> · {hands[l].feel||'未自评'} · 重抓 {hands[l].regrip.length} 拍 · 卡手 {hands[l].stuck.length} 拍</p>)}
      <label>我的偏好
        <select value={hands.preferred} onChange={e=>save({preferred:e.target.value as Hands['preferred']})}>
          <option value="either">两种都留</option><option value="main">主手顺</option><option value="alt">备选手顺</option>
        </select>
      </label>
    </div>
    <button className="link" onClick={()=>change(resetPractice(q,other(lane)))}>从原题试{laneName[other(lane)]} →</button>
  </>
}

const eoText=(eo:ReturnType<typeof eoState>,s:Scheme)=>
  `${eo.bad.length} 坏${eo.bad.length?'（'+eo.bad.join('、')+'）':''}，顶中心${s[eo.top]}，${eo.axis?'在':'不在'}${s.U}${s.D}轴。`

function Forecast({q,item,scheme:s,ex,p,change}:Panel) {
  const path=ex[q.lane],t=tracking(ex,q.lane)
  const [guess,setGuess]=useState<Partial<Guess>>(q.guess??{})
  const here=p.time===path.stop&&!p.playing
  const last=path.beats.at(-1)!
  const good=(v:boolean)=>v?'好棱':'坏棱',axis=(v:boolean)=>v?'在轴':'不在轴'
  function choices<K extends keyof Guess>(key:K,values:Guess[K][],text:(v:Guess[K])=>string) {
    return <div className="cf-choices">{values.map(v=><button key={String(v)} aria-pressed={guess[key]===v}
      onClick={()=>setGuess({...guess,[key]:v})}>{text(v)}</button>)}</div>
  }
  return <>
    <h2>末拍前，盯住{pieceName(t.id,s)}</h2>
    <p>{item.cue}</p>
    <p className="cf-path"><b>回正</b> <code>{ex.pre[0]}</code>　<b>{laneName[q.lane]}</b> <code>{path.beats.map(b=>b.moves.join(' ')).join(' / ')}</code></p>
    {!q.guess?<>
      <p>跟转自动停在第 {path.stop} 手。末拍 <code>{last.moves.join(' ')}</code> 先在脑里转：这枚棱的{s.U}或{s.D}贴最后朝上或朝下就是好棱，朝侧面就是坏棱。中心单独判，顶中心是{s.U}或{s.D}都算在轴。</p>
      {!here?<button className="primary" onClick={()=>{p.setLoop(false);p.seek(path.stop)}}>直接看末拍前的局面</button>:
        <div className="cf-predict">
          <p>现在在 <b>{slot(t.before,t.id)}</b>，{facing(t.before,t.id,s)}。推演到双桥回来，再看顶面四棱、底面前后两棱。</p>
          <b>① 末拍后，这枚棱是？</b>{choices('good',[true,false],good)}
          <b>② 六棱一共几坏？</b>{choices('count',[0,2,4,6],n=>n+' 坏')}
          <b>③ 顶中心在{s.U}{s.D}轴吗？</b>{choices('axis',[true,false],axis)}
          <button className="primary" disabled={guess.good===undefined||guess.count===undefined||guess.axis===undefined}
            onClick={()=>change({guess:guess as Guess})}>核对预测，解锁末拍</button>
        </div>}
      <small>实物先说出判断再选。提交后可转完末拍，也可从题面在网页自己转。</small>
    </>:<>
      <div role="status" className="cf-result">
        <b>{q.guess.good===t.good&&q.guess.axis===t.axis&&q.guess.count===t.count?'三项都对':'再对照一下：'+[
          q.guess.good!==t.good&&'目标棱方向',q.guess.count!==t.count&&'坏棱总数',q.guess.axis!==t.axis&&'中心轴',
        ].filter(Boolean).join('、')}</b>
        <p>你的预测：{good(q.guess.good)} · {q.guess.count} 坏 · {axis(q.guess.axis)}</p>
        <b>实际：{good(t.good)} · {t.count} 坏 · {axis(t.axis)}</b>
        <p>{pieceName(t.id,s)}：{path.frames.slice(path.stop).map(c=>slot(c,t.id)).join(' → ')}。最终{facing(path.end,t.id,s)}。</p>
      </div>
      <button className="secondary" onClick={()=>{change({mode:'demo'});p.playTo(path.moves.length,path.stop)}}><Play/>播放末拍，核对实物</button>
      <h2>同一题面，换手顺会怎样？</h2>
      {lanes.map(l=>{
        const {eo,end}=ex[l],where=slot(end,t.id)
        return <p key={l}><b>{laneName[l]}</b>：{pieceName(t.id,s)}到 {where}，{good(!eo.bad.includes(where))}。{eoText(eo,s)}</p>
      })}
      <p>两路都还原双桥和四角。顶面四枚、底面前后两枚，向上或向下的贴纸是{s.U}或{s.D}才算好。顶中心另看，{s.D}在顶也算在轴。</p>
      <p className="cf-example">例如 Pi 3 底局乙，主手顺留下 M2：六棱全好，顶中心是{s.D}，还没整方复原。备选改变了棱的路径，留下四坏。CMLL 只保证角和桥，所以换底局也要重读六棱。</p>
      <a href="#lab/pi-3">在实验室比较 Pi 3 的标准题 →</a>
      <button className="secondary" onClick={()=>change(resetPractice(q,q.lane,(q.background+1)%backgrounds.length))}>保持顶角，换一个六棱底局</button>
    </>}
  </>
}
