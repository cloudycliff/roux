import assert from 'node:assert/strict'
import test from 'node:test'
import { bothDone, leftDone } from '../app/bridges.ts'
import { apply, complete, dot, faceOf, find, position, schemes, solved, standard, timeline } from '../app/cube.ts'
import { seq } from '../app/course.ts'
import { examples } from '../app/examplesData.ts'
import { eoDone, eoState, epDone, lrDone } from '../app/lse.ts'
import { inverseMove } from '../app/setup.ts'
import { solveIds, solveLandmarks, solveRoute } from '../app/solve.ts'

const corners=['LUF','RUF','RUB','LUB']
const at=(cube,id)=>cube.find(q=>q.p.join()===position(id).join())
const signature=c=>corners.map(id=>faceOf(at(c,id).stickers.U)).join('')
const cmllDone=c=>bothDone(c)&&corners.every(id=>complete(c,id))
const goals={fb:leftDone,sb:bothDone,cmll:cmllDone,eo:eoDone,lr:lrDone,ep:epDone}
const inverse=moves=>moves.slice().reverse().map(inverseMove)

function checkFrame(c) {
  assert.equal(new Set(c.map(q=>q.p.join())).size,27)
  const stickers=c.flatMap(q=>Object.values(q.stickers).map(n=>{
    assert.equal(dot(q.p,n),1)
    return `${q.p}:${n}`
  }))
  assert.equal(stickers.length,54)
  assert.equal(new Set(stickers).size,54)
}

test('新整解：路由、打乱和解法彼此独立，不复用原整解；换持方不改动作或停点',()=>{
  const list=examples(standard)
  assert.ok(list.length>=2)
  assert.equal(new Set(list.map(e=>e.id)).size,list.length)
  assert.equal(new Set(list.map(e=>e.title)).size,list.length)
  const old=['A','B'].map(branch=>solveRoute(standard,branch))
  const scrambles=new Set(old.map(r=>r.stages[0].moves.join(' ')))
  const solutions=new Set(old.map(r=>r.moves.slice(r.stages[0].moves.length).join(' ')))
  const states=new Set(old.map(r=>JSON.stringify(r.stages[0].frames.at(-1))))
  for(const e of list) {
    assert.match(e.id,/^[a-z0-9-]+$/)
    assert.ok(e.title&&e.intro)
    const setup=e.stages[0].moves,solution=e.moves.slice(setup.length)
    const start=apply(solved,setup)
    assert.ok(setup.every(m=>/^[UDRLFB]['2]?$/.test(m)))
    assert.deepEqual(apply(solved,inverse(solution)),start)
    for(const [set,key] of [[scrambles,setup.join(' ')],[solutions,solution.join(' ')],[states,JSON.stringify(start)]]) {
      assert.ok(!set.has(key))
      set.add(key)
    }
  }
  const routes=items=>items.map(e=>[e.id,e.title,e.moves,e.stages.map(s=>[s.id,s.begin,s.end,s.groups])])
  assert.equal(schemes.length,24)
  for(const s of schemes)assert.deepEqual(routes(examples(s)),routes(list))
})

test('新整解：24 种持方从复原态逐手合法，每段都实际完成新目标，终局六面和中心全对',()=>{
  for(const s of schemes)for(const e of examples(s)) {
    const frames=timeline(solved,e.moves)
    assert.deepEqual(e.stages.map(st=>st.id),solveIds)
    frames.forEach(checkFrame)
    let cursor=0
    for(const stage of e.stages) {
      const {id,begin,end,groups,moves}=stage
      assert.equal(begin,cursor)
      assert.ok(stage.observe&&stage.decision&&stage.alternative&&stage.check)
      assert.ok(stage.targets.length&&stage.targets.every(id=>find(solved,id)))
      assert.deepEqual(e.moves.slice(begin,end),moves)
      assert.ok(moves.length>0)
      for(const g of groups) {
        assert.equal(g.from,cursor)
        assert.ok(g.to>g.from)
        assert.deepEqual(e.moves.slice(g.from,g.to),g.moves)
        assert.deepEqual(apply(frames[g.to],inverse(g.moves)),frames[g.from])
        cursor=g.to
      }
      assert.equal(end,cursor)
      if(id==='setup') {
        assert.ok(stage.observe.includes(`${s.D}底、${s.L}左、${s.F}前`))
        assert.equal(stage.check.replaceAll('；','。').replaceAll('：',''),solveLandmarks(frames[end],s).replaceAll('：',''))
        assert.ok(['U','D','F','B','L','R'].every(f=>complete(frames[end],f)))
      } else {
        assert.ok(!frames.slice(begin,end).some(goals[id]),`${e.id} ${id} 不应提前完成`)
        assert.ok(goals[id](frames[end]),`${e.id} ${id}`)
      }
      if(id==='sb')assert.ok(frames.slice(begin,end+1).every(leftDone))
      if(id==='eo') {
        assert.ok(eoState(frames[begin]).bad.length>0)
        assert.ok(frames.slice(begin).every(bothDone))
        assert.ok(e.moves.slice(begin).every(m=>/^[UM]/.test(m)))
      }
    }
    assert.equal(cursor,e.moves.length)
    assert.deepEqual(frames.at(-1),solved)
  }
})

test('新整解：复核 S / T 识别、四坏与六坏、借底选择及替代路线的代价',()=>{
  for(const s of schemes) {
    const [a,b]=examples(s)
    const first=timeline(solved,a.moves),second=timeline(solved,b.moves)
    const [,fb,sb,card,eo,lr]=a.stages
    const [,fb2,sb2,card2,eo2,lr2]=b.stages
    assert.deepEqual(apply(first[fb.groups[1].to],seq("F B'")),first[fb.end])
    assert.equal(signature(first[sb.end]),'LFRU')
    assert.equal(signature(first[card.begin+1]),'UFRB')
    assert.deepEqual(eoState(first[card.end]).bad.sort(),['DF','UF','UL','UR'])
    assert.deepEqual(['DF','DB'].map(id=>at(first[eo.end],id).id),['LU','RU'])
    const other=apply(first[eo.end-1],['M'])
    assert.ok(eoDone(other))
    assert.ok(['LU','RU'].every(id=>find(other,id).p[1]===1))
    assert.equal(at(first[lr.end],'UB').id,'DF')
    assert.equal(at(second[fb2.begin],'LDF').id,'LDB')
    const short=timeline(second[sb2.begin],seq("B U' B'"))
    assert.ok(!leftDone(short[1])&&bothDone(short.at(-1)))
    assert.notEqual(eoState(short.at(-1)).top,eoState(second[sb2.end]).top)
    assert.equal(signature(second[sb2.end]),'LRUU')
    assert.equal(signature(second[card2.begin+1]),'FUUB')
    assert.equal(eoState(second[card2.end]).bad.length,6)
    assert.deepEqual(eo2.groups.map(g=>eoState(second[g.to]).bad.length),[2,2,4,4,0])
    assert.deepEqual(['UL','DF'].map(id=>at(second[eo2.end],id).id),['LU','RU'])
    assert.equal(eoState(second[lr2.end]).top,'D')
    assert.deepEqual(['UF','UB','DF','DB'].map(id=>at(second[lr2.end+1],id).id),['UB','UF','DB','DF'])
  }
})
