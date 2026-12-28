// Standalone research checks. Run with Node 24 from the repository root.
import assert from 'node:assert/strict'
import {apply, complete, faceOf, find, solved, standard} from '../app/cube.ts'
import {fromEnd, left} from '../app/beginner.ts'
import {optionsFor, observation, bridgesByStep} from '../app/bridgeLookup.ts'
import {seq, routeOf, startOf} from '../app/course.ts'
import {cmll,suggestCard} from '../app/cmll.ts'
import {eoDone, eoState, frontSwap, lrDone} from '../app/lse.ts'
import {scramble} from '../app/catalog.ts'
import {alignment,edgeAt} from '../app/edgeFlowModel.ts'
import {slot as place} from '../app/labModel.ts'
import {lrHelp,epHelp,four} from '../app/edgeHelp.ts'

const slot=(c,id)=>observation(find(c,id)).split(':')[0]
const face=(c,id,f)=>faceOf(find(c,id).stickers[f])
const u=['U',"U'",'U2']
const expand=groups=>groups.flatMap(g=>u.map(m=>g.replace('U',m)))
const allowed={
  ld:[...u,'L',"L'",'L2','R',"R'",'R2','M',"M'",'M2'],
  lf:[...u,'R',"R'",'R2','M',"M'",'M2',...expand(["F U F'","B' U B"])],
  lb:[...u,'R',"R'",'R2','M',"M'",'M2',...expand(["B' U B"])],
  rd:[...u,'R',"R'",'R2','M',"M'",'M2'],
  rf:[...u,'M',"M'",'M2',...expand(["R U R'","R' U R"])],
  rb:[...u,'M',"M'",'M2',...expand(["R' U R"])],
}
const insert={lf:["F'","r' F"],lb:['B',"r B'"],rf:["R U' R'","r U R'"],rb:["R' U R","r' U' R"]}
// Search only the observed piece. Edge preparation is independent of orientation.
function prepare(c,id,groups,key,goal){
  const start=[find(c,id)]
  const seen=new Map([[key(start),[start,[]]]])
  for(const [piece,route] of seen.values()){
    if(goal(piece))return route
    for(const g of groups){
      const next=apply(piece,seq(g))
      if(!seen.has(key(next)))seen.set(key(next),[next,[...route,g]])
    }
  }
  throw Error('No setup for '+id+' '+key(start))
}
const protectedIds=['L','R']
const courses=new Map()
for(const [stage,ids] of Object.entries(bridgesByStep)){
  const [edge,corner]=ids
  assert.equal(optionsFor(stage).size,ids.reduce((count,id)=>count*id.length*
    solved.filter(q=>q.id.length===id.length&&!protectedIds.includes(q.id)).length,1))
  const routes=new Map()
  courses.set(stage,routes)
  const pairs=new Set(), setups=new Map()
  let skip=0,ready=0,retry=0
  for(const [input,reverse] of optionsFor(stage)){
    // Only use the old table as a generator of legal inputs, never as the answer.
    let c=apply(solved,fromEnd(reverse.flat()))
    assert.equal(ids.map(id=>observation(find(c,id))).join('/'),input)
    const moves=[]
    routes.set(input,moves)
    function run(g){
      for(const m of seq(g)){
        moves.push(m)
        c=apply(c,[m])
        if(stage[0]==='r')assert(left.every(id=>complete(c,id)))
      }
      assert(protectedIds.every(id=>complete(c,id)))
    }
    const joined=()=>[...edge].every(f=>face(c,corner,f)===face(c,edge,f))
    const topPair=()=>slot(c,edge).includes('U')&&slot(c,corner).includes('U')&&joined()
    function setup(id,groups,key,goal){
      const route=prepare(c,id,groups,key,goal)
      setups.set(key(c),route.join(' / '))
      route.forEach(run)
      assert(goal(c))
    }
    if(ids.every(id=>complete(c,id)))skip++
    else if(!corner){
      setup(edge,allowed[stage],x=>slot(x,edge),x=>slot(x,edge)==='UF')
      if(face(c,edge,'D')!=='U')run("M' U2")
      assert.equal(face(c,edge,'D'),'U')
      run(edge==='LD'?'U L2':"U' R2")
    }else{
      if(topPair())ready++
      else{
        setup(edge,allowed[stage],x=>slot(x,edge),x=>slot(x,edge)==='DF')
        const safe=allowed[stage].filter(g=>complete(apply(solved,seq(g)),'DF'))
        setup(corner,safe,x=>slot(x,corner)+':'+face(x,corner,'D'),
          x=>slot(x,corner).includes('U')&&'LR'.includes(face(x,corner,'D')))
        assert.equal(slot(c,edge),'DF')
        const lift=()=>slot(c,corner).includes('F')?"M'":'M2'
        const first=lift()
        run(first)
        if(!joined()){
          retry++
          run(first==='M2'?'M2':'M')
          run('U2')
          run(lift())
        }
      }
      assert(topPair())
      const home='U'+edge[1]
      const turn=['',...u].find(g=>slot(apply(c,seq(g)),edge)===home)
      assert.notEqual(turn,undefined)
      run(turn)
      const side=face(c,corner,'D')
      assert('LR'.includes(side))
      pairs.add(side)
      run(insert[stage][side==='L'?0:1])
    }
    assert(ids.every(id=>complete(c,id)),stage+' '+input)
  }
  console.log(stage,optionsFor(stage).size,{skip,ready,retry,insertSides:[...pairs]})
  if(process.argv.includes('--tables'))console.table(Object.fromEntries([...setups].sort()))
  protectedIds.push(...ids)
}

// EO: align the centre axis, then reduce to two good edges split across layers.
const keyEO=c=>eoState(c).bad.sort().join()+eoState(c).axis
const examples=new Map([[keyEO(solved),solved]])
for(const c of examples.values())for(const m of ['M','U']){
  const n=apply(c,[m])
  if(!examples.has(keyEO(n)))examples.set(keyEO(n),n)
}
assert.equal(examples.size,64)
const slots=['UF','UB','UL','UR','DF','DB']
function solveEO(c){
  const run=g=>{c=apply(c,seq(g))}
  if(!eoState(c).axis)run('M')
  const bad=()=>eoState(c).bad
  if(bad().length===6)run("M U M'")
  for(const count of [2,4]){
    if(bad().length!==count)continue
    const watch=x=>slots.filter(p=>eoState(x).bad.includes(p)===(count===2))
    const split=x=>watch(x).filter(p=>p[0]==='D').length===1
    if(!split(c)){
      const swap=['',...u].map(g=>g+' '+frontSwap).find(g=>split(apply(c,seq(g))))
      assert(swap)
      run(swap)
    }
    assert(split(c))
    const bottomFront=watch(c).includes('DF')
    const topFront=count===4?bottomFront:!bottomFront
    const adjust=['',...u].find(g=>watch(apply(c,seq(g))).includes(topFront?'UF':'UB'))
    run(adjust)
    run(topFront?"M U M'":"M' U M")
    if(count===2){
      assert.equal(bad().length,4)
      assert.equal(bad().filter(p=>p[0]==='D').length,1)
    }
  }
  assert(eoDone(c))
  return c
}
for(const c of examples.values())solveEO(c)
console.log('EO',examples.size)

// Ideal visibility, fixed pose and perfect recognition of the four top-colour stickers.
const signatures=new Set(['UUUU'])
for(const card of cmll(standard).filter(unit=>unit.topic==='cards'&&unit.id.startsWith('o-'))){
  for(const g of ['',...u]){
    const c=apply(startOf(card),seq(g))
    signatures.add(['LUF','RUF','RUB','LUB'].map(p=>face(c,c.find(q=>q.id.length===3&&slot(c,q.id)===p).id,'U')).join(''))
  }
}
assert.equal(signatures.size,27)
for(const visible of ['U','UF','UF+right-back','UFR','UFB']){
  const groups=new Map()
  for(const s of signatures){
    const mask=[...s].map((f,i)=>visible.includes(f)||
      (visible==='UF+right-back'&&i===2&&f==='R')?f:'?').join('')
    groups.set(mask,[...(groups.get(mask)??[]),s])
  }
  const unique=[...groups.values()].filter(a=>a.length===1).length
  console.log(visible,{patterns:groups.size,unique,ambiguous:27-unique})
  if(visible==='UF+right-back')assert.equal(unique,27)
  if(process.argv.includes('--tables'))console.log([...groups.values()].filter(a=>a.length>1))
}

// Manual path: choose one silhouette, rotate U to match it, inspect just
// the front sticker of the upper-right corner on the front face.
const silhouettes=[
  ['zero',s=>!s.includes('U')&&s[0]==='L'&&s[3]==='L','LFBL','LRRL'],
  ['one',s=>/^U[^U]{3}$/.test(s),'UFRB','URBL'],
  ['adjacent',s=>/^U[^U]{2}U$/.test(s),'UFBU','URRU'],
  ['diagonal',s=>/^U[^U]U[^U]$/.test(s),'UFUL','URUB'],
]
const orientation=c=>['LUF','RUF','RUB','LUB'].map(p=>
  faceOf(c.find(q=>q.id.length===3&&slot(c,q.id)===p).stickers.U)).join('')
const manualCounts={done:1}
const cards=cmll(standard).filter(unit=>unit.topic==='cards')
const use=id=>routeOf(cards.find(card=>card.id===id))
function manualOrient(c){
  if(orientation(c)==='UUUU')return {cube:c,group:'done'}
  const matches=[]
  for(const turn of ['',...u]){
    const placed=apply(c,seq(turn))
    const s=orientation(placed)
    for(const [group,match,yes,no] of silhouettes){
      if(!match(s))continue
      const inferred=s[1]==='F'?yes:no
      assert.equal(inferred,s)
      const {id,adjust}=suggestCard(inferred)
      const cube=apply(placed,[...seq(adjust),...use(id)])
      assert.equal(orientation(cube),'UUUU')
      matches.push({cube,group})
    }
  }
  assert.equal(new Set(matches.map(m=>m.group)).size,1)
  return matches[0]
}
for(const s of signatures){
  if(s==='UUUU')continue
  const {id,adjust}=suggestCard(s)
  const c=apply(solved,fromEnd([...seq(adjust),...use(id)]))
  assert.equal(orientation(c),s)
  const {group}=manualOrient(c)
  manualCounts[group]=(manualCounts[group]??0)+1
}
console.log('Manual corner recognition',manualCounts)

// Reobserve after every stage on complete cubes, without recovering the scramble.
const top=c=>['LUF','RUF','RUB','LUB'].map(p=>c.find(q=>q.id.length===3&&slot(c,q.id)===p))
const sticker=(q,side)=>Object.keys(q.stickers).find(f=>faceOf(q.stickers[f])===side)
for(let seed=1;seed<=240;seed++){
  let c=apply(solved,scramble(seed))
  for(const [stage,routes] of courses){
    const input=bridgesByStep[stage].map(id=>observation(find(c,id))).join('/')
    c=apply(c,routes.get(input))
  }
  c=manualOrient(c).cube
  const positions=top(c)
  const pairs=['F','R','B','L'].filter((side,i)=>
    sticker(positions[i],side)===sticker(positions[(i+1)%4],side))
  if(!pairs.length)c=apply(c,use('y'))
  if(pairs.length===1){
    const adjust={L:'',F:'U',B:"U'",R:'U2'}[pairs[0]]
    c=apply(c,[...seq(adjust),...use('j')])
  }
  c=solveEO(apply(c,alignment(c)))
  const lr=lrHelp(standard,place(c,'LU'),place(c,'RU'),sticker(top(c)[0],'F'))
  c=apply(c,lr.flatMap(b=>b.moves))
  assert(lrDone(c))
  if(!complete(c,'U'))c=apply(c,['M2'])
  const ep=epHelp(standard,four.map(p=>edgeAt(c,p)))
  assert.deepEqual(apply(c,ep.flatMap(b=>b.moves)),solved)
}
console.log('Full solves: 240 / 240')
