import test from 'node:test'
import assert from 'node:assert/strict'
import {apply,complete,faceOf,find,solved,standard,schemes,faces} from '../app/cube.ts'
import {observation,optionsFor} from '../app/bridgeLookup.ts'
import {example,locationMoves,plan,targets} from '../app/prototype/bridgePlan.ts'
import {flip,snapshot,reconstruct,reviewPair,classify,guide} from '../app/prototype/vision.ts'
import {fitGrid} from '../app/prototype/align.ts'
import {colors} from '../app/cube.ts'
import {fromEnd,left} from '../app/beginner.ts'
import {scramble} from '../app/catalog.ts'
import {seq} from '../app/course.ts'

function anchor(c){
  if(complete(c,'LD'))return c
  const key=observation(find(c,'LD')).split(':')[0]
  c=apply(c,seq(locationMoves[key]))
  const pos=observation(find(c,'LD'))
  assert.ok(['UF:F','UF:U'].includes(pos))
  if(pos==='UF:U')c=apply(c,seq("M' U2"))
  c=apply(c,seq('U L2'))
  assert.ok(complete(c,'LD'))
  return c
}

test('实物课：点选底棱 24 种状态都能归位',()=>{
  for(const groups of optionsFor('ld').values())anchor(apply(solved,fromEnd(groups.flat())))
})
for(const side of ['lf','lb'])test('实物课：'+side+' 所有角棱位置、错配与保护',()=>{
  let retries=0
  assert.equal(example(side,['LD:L']),undefined)
  assert.equal(optionsFor(side).size,side==='lf'?528:420)
  for(const key of optionsFor(side).keys()){
    const inputs=key.split('/')
    const start=example(side,inputs)
    assert.equal(observation(find(example(side,[inputs[0]]),targets(side)[0])),inputs[0])
    assert.deepEqual(targets(side).map(id=>observation(find(start,id))),inputs)
    const steps=plan(side,start)
    assert.ok(steps.length<=7)
    assert.ok(steps.every(s=>s.why && s.aim))
    assert.ok(steps.filter(s=>s.phase===1).length<=2)
    let c=start
    for(const beat of steps){
      if(beat.cues)assert.equal(beat.cues.length,beat.moves.length)
      const [edge,corner]=targets(side)
      if(beat.phase===1){
        assert.equal(observation(find(beat.end,edge)).split(':')[0],'DF')
        if(beat.focus.length===2){
          const red=faceOf(find(beat.end,corner).stickers.D)
          assert.ok(['L','R'].includes(red))
          assert.ok(beat.title.endsWith(red==='L'?'左':'右'))
        }else assert.match(beat.title,/藏棱/)
      }
      if(beat.question){
        const near=find(beat.cube,corner).p[2]===1
        const up=(cube,id,f)=>Object.entries(find(cube,id).stickers).find(([,v])=>faceOf(v)===f)[0]
        const predicted=up(beat.cube,edge,near?'F':'D')
        assert.match(beat.why,near?/朝前的颜色/:/朝下的颜色/)
        assert.equal(up(beat.end,edge,'U'),predicted)
        assert.equal(beat.question,predicted===up(beat.end,corner,'U')?'match':'cross')
      }
      if(beat.question==='cross'){
        retries++
        const retry=steps[steps.indexOf(beat)+1]
        assert.deepEqual(retry.moves,beat.moves[0]==='M2'?['M2','U2',"M'"]:['M','U2','M2'])
      }
      assert.strictEqual(c,beat.cube)
      c=beat.end
      for(const id of side==='lf'?['LD']:['LD','LF','LDF'])assert.ok(complete(c,id))
    }
    assert.equal(steps.at(-1).phase,4)
    assert.ok(targets(side).every(id=>complete(c,id)))
  }
  assert.equal(retries,side==='lf'?264:210)
  assert.equal(plan(side,solved).length,1)
})
test('双角读色校验保留手改色，只建议可验证的修正',()=>{
  const cube=apply(solved,scramble(53)),view=['U','F','R']
  const shots=[view,flip(view)].map(t=>snapshot(cube,t).map(color=>({
    color,rgb:colors[color].slice(1).match(/../g).map(v=>parseInt(v,16)),weak:false
  })))
  assert.deepEqual(reviewPair(shots),{cube,changes:[]})
  const j=shots.findIndex(s=>s.some((v,i)=>i%9!==4&&v.color==='橙'))
  const i=shots[j].findIndex((v,k)=>k%9!==4&&v.color==='橙')
  const v=shots[j][i]
  v.rgb=[255,60,0];v.color=classify(v.rgb)
  assert.equal(v.color,'红')
  assert.deepEqual(reviewPair(shots),{cube,changes:[{j,i,from:'红',to:'橙'}]})
  assert.equal(v.color,'红')
  v.locked=true
  assert.throws(()=>reviewPair(shots))
  assert.throws(()=>reviewPair([shots[0],shots[0]]),/中心色重复/)
  assert.deepEqual(fitGrid(new Uint8ClampedArray(600*600*4)),guide)
})
test('双角识别 → 底棱 → 左前 → 左后：同一颗魔方连续走到底',()=>{
  for(let seed=0;seed<120;seed++){
    const c=apply(solved,scramble(seed+1))
    const s=schemes[seed%24]
    const t=[s.U,s.F,s.R].map(col=>faces.find(f=>standard[f]===col))
    const imported=reconstruct([snapshot(c,t),snapshot(c,flip(t))])
    assert.deepEqual(c,imported)
    const after=plan('lf',anchor(imported)).at(-1).end
    const end=plan('lb',after).at(-1).end
    assert.ok(left.every(id=>complete(end,id)))
  }
})
