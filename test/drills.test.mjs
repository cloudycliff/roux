import assert from 'node:assert/strict'
import test from 'node:test'
import { apply, complete, faceOf, find, paired, schemes, solved, standard, timeline, turn } from '../app/cube.ts'
import { routeOf, seq, startOf } from '../app/course.ts'
import { bothDone, leftDone } from '../app/bridges.ts'
import { eoDone, eoState, epDone, lrDone } from '../app/lse.ts'
import { drill, drillFilters, drillKinds } from '../app/drills.ts'

const corners=['LUF','RUF','RUB','LUB']
const aligned=c=>corners.every(id=>complete(c,id))
const pose=(c,ids)=>ids.map(id=>Object.values(find(c,id).stickers).map(faceOf).join('')).join('/')
const signatures={UUUU:'O',FFBB:'H',LFBL:'Pi',LUUL:'U',FUUB:'T',UFUL:'L',UFRB:'S',FRUL:'AS'}
// Physically turn the top to match a canonical card; do not read the generator's answer.
function recognize(c){
  for(let i=0;i<4;i++){
    const sig=corners.map(slot=>{
      const p=find(solved,slot).p.join()
      return faceOf(c.find(q=>q.p.join()===p).stickers.U)
    }).join('')
    if(signatures[sig])return signatures[sig]
    c=turn(c,'U')
  }
  assert.fail('无效的顶角朝向')
}

function checkCase(kind,u,c,end,filter){
  const is=actual=>{if(filter!==undefined)assert.equal(actual,filter,u.id)}
  switch(kind){
    case 'pair': {
      const edge=u.intro.includes(standard.L+standard.F+'棱')?'LF':'LD'
      is(Number(edge==='LF'))
      assert.ok(!paired(c,edge)&&paired(end,edge))
      assert.deepEqual(find(c,'LDF'),find(end,'LDF'))
      return pose(c,['LDF',edge])
    }
    case 'fb':
      is(Number(!complete(c,'LD')))
      assert.ok(!leftDone(c)&&leftDone(end))
      return pose(c,['LD','LDF','LDB','LF','LB'])
    case 'sb':
      is(Number(!complete(c,'RD')))
      assert.ok(leftDone(c)&&!bothDone(c)&&bothDone(end))
      return pose(c,['RD','RDF','RDB','RF','RB'])
    case 'cmll': {
      assert.ok(bothDone(c)&&!aligned(c)&&bothDone(end)&&aligned(end))
      const label=recognize(c),q=u.question
      assert.deepEqual(new Set(q.options),new Set(Object.values(signatures)))
      assert.deepEqual(q.answers,[q.options.indexOf(label)])
      assert.ok(q.prompt&&q.explain.includes(label))
      is(drillFilters.cmll.findIndex(pair=>pair.split(' / ').includes(label)))
      return pose(c,corners)
    }
    case 'eo': {
      const {bad,axis}=eoState(c)
      is([2,4,6,0].indexOf(bad.length))
      assert.ok(bothDone(c)&&['','U','U2',"U'"].some(m=>aligned(apply(c,seq(m)))))
      assert.ok(!eoDone(c)&&eoDone(end))
      return bad.sort().join()+axis
    }
    case 'lr':
      is(['LU','RU'].filter(id=>find(c,id).p[1]===-1).length)
      assert.ok(eoDone(c)&&lrDone(end))
      assert.ok(!['','U','U2',"U'"].some(m=>lrDone(apply(c,seq(m)))))
      return pose(c,['LU','RU','LUF'])
    case 'ep':
      is(Number(!complete(c,'U')))
      assert.ok(lrDone(c)&&!epDone(c)&&epDone(end))
      return pose(c,['UF','UB','DF','DB','U'])
  }
}

test('专项题：种子、条件、持方独立；题面无标记或路线泄漏',()=>{
  assert.deepEqual(drillKinds,['pair','fb','sb','cmll','eo','lr','ep'])
  for(const kind of drillKinds){
    assert.ok(drillFilters[kind].length>=2)
    assert.throws(()=>drill(kind,1,standard,drillFilters[kind].length),RangeError)
    for(const filter of [undefined,...drillFilters[kind].keys()]){
      const seed=4294967295,make=s=>drill(kind,seed,s,filter)
      const u=make(standard)
      assert.equal(u.id,`${kind}-${seed}${filter===undefined?'':'-'+filter}`)
      assert.equal(u.topic,'drill')
      assert.equal(u.blind,true)
      assert.deepEqual(u.targets,[])
      assert.equal(u.observe,undefined)
      assert.doesNotMatch(u.title+u.intro+(u.question?.prompt??''),/[a-z]|签名|起手|参考|邻换|对角换/i)
      assert.ok(u.title&&u.intro&&u.check&&u.hints.length>=2)
      for(const scheme of schemes){
        const colours=Object.fromEntries(Object.keys(scheme).map(role=>[standard[role],scheme[role]]))
        assert.equal(JSON.stringify(make(scheme)),JSON.stringify(u).replace(/[白黄红橙蓝绿]/g,k=>colours[k]))
      }
      assert.equal(JSON.stringify(make(standard)),JSON.stringify(u))
    }
  }
})

test('逐条件复算：合法短摆题、前置阶段、实际观察差异、参考路线、无提前过关',()=>{
  const recognized=new Set()
  for(const kind of drillKinds){
    for(const filter of [undefined,...drillFilters[kind].keys()]){
      const observations=new Set(),routes=new Set(),setups=new Set()
      for(let seed=0;seed<72;seed++){
        const u=drill(kind,seed,standard,filter),c=startOf(u),moves=routeOf(u)
        assert.ok(u.setup.length>0&&u.setup.length<=20)
        assert.ok(moves.length>0&&moves.length<=(kind==='cmll'?31:17))
        assert.deepEqual(seq(u.setup.join(' ')),u.setup)
        assert.deepEqual(seq(moves.join(' ')),moves)
        assert.ok(u.beats.every(b=>b.moves.length&&b.title&&b.why))
        assert.doesNotMatch(JSON.stringify(u),/undefined|NaN/)
        const frames=timeline(c,moves),end=frames.at(-1)
        assert.ok(frames.slice(0,-1).every(frame=>!u.assess(frame,[],false).ok),u.id)
        assert.ok(u.assess(end,moves,false).ok&&u.assess(end,moves,true).ok,u.id)
        if(kind==='sb')assert.ok(frames.every(leftDone))
        if(kind==='cmll')recognized.add(recognize(c))
        observations.add(checkCase(kind,u,c,end,filter))
        routes.add(moves.join())
        setups.add(u.setup.join())
      }
      const key=`${kind}-${filter}`
      if(filter===undefined){
        assert.ok(observations.size>=23,key)
        assert.ok(routes.size>=23,key)
      }
      if(kind==='ep')assert.equal(observations.size,filter===undefined?23:filter?12:11)
      else assert.ok(setups.size>=30&&routes.size>=8,key)
    }
  }
  assert.deepEqual(recognized,new Set(Object.values(signatures)))
})

test('只按目标状态判题；右桥严格模式另查全程，后段不放过损坏的前置结构',()=>{
  for(const kind of drillKinds){
    const u=drill(kind,42,standard),c=startOf(u),moves=routeOf(u)
    const alternative=['F',"F'",...moves]
    assert.ok(u.assess(apply(c,alternative),alternative,false).ok)
    assert.ok(!u.assess(c,moves,false).ok)
    if(kind==='sb'){
      assert.ok(u.strictLabel)
      const result=u.assess(apply(c,alternative),alternative,true)
      assert.ok(!result.ok)
      assert.match(result.message,/第 1 手 F/)
    }
    if(kind!=='pair')assert.ok(!u.assess(turn(solved,'L'),[],false).ok)
    if(['eo','lr','ep'].includes(kind)){
      const badCorners=apply(solved,seq("R U R' U R U2 R'"))
      assert.ok(!u.assess(badCorners,[],false).ok)
    }
    const free={pair:'L',fb:'R',sb:'U',cmll:'M',eo:'U M2',lr:'M2',ep:''}
    assert.ok(u.assess(apply(solved,seq(free[kind])),[],false).ok,kind)
  }
})
