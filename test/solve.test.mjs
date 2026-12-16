import assert from 'node:assert/strict'
import test from 'node:test'
import { apply, complete, faceOf, find, position, schemes, solved, standard } from '../app/cube.ts'
import { seq } from '../app/course.ts'
import { bothDone, leftDone } from '../app/bridges.ts'
import { eoDone, eoState, epDone, lrDone } from '../app/lse.ts'
import { inverseMove } from '../app/setup.ts'
import { readSolveProgress, solveIds, solveLandmarks, solveRoute, solveVersion } from '../app/solve.ts'

const slot=(c,id)=>c.find(q=>q.p.join()===position(id).join())
const corners=['LUF','RUF','RUB','LUB']
const signature=c=>corners.map(id=>faceOf(slot(c,id).stickers.U)).join('')
const end=stage=>stage.frames.at(-1)
const scramble="U2 L2 B' U2 L2 U2 B2 R2 F' D2 R' D' R B2 U' L D2 R' B2 F"
const common=seq(`${scramble} z' F' U B D' R2 F U' R2 F U' M' U' R U2 R U R U2 R U M U' R'
  U' F R U R' U' F' U R U R' F' R U R' U' R' F R2 U' R' U2 M U' M U2 M U`)
const tails={A:"M U2 M' U2 M U' M U2 M' M2 U M U2 M' U2",B:"M' U' M U2 M' M2 U M2"}

test('整解：原文打乱与两条续解共用一条贴纸时间轴，分组可逐一回退',()=>{
  assert.deepEqual(solveIds,['setup','fb','sb','cmll','eo','lr','ep'])
  const start=apply(solved,seq('R2 M2 L2 z'))
  for(const branch of ['A','B']) {
    const {stages,frames,moves}=solveRoute(standard,branch)
    assert.deepEqual(stages.map(s=>s.id),solveIds)
    assert.deepEqual(frames[0],start)
    assert.deepEqual(moves,[...common,...seq(tails[branch])])
    assert.deepEqual(stages[0].moves,seq(scramble))
    assert.equal(stages[1].moves[0],"z'")
    assert.equal(moves.length-stages[4].begin,branch==='A'?21:14)
    let offset=0
    for(const [index,stage] of stages.entries()) {
      assert.equal(stage.begin,offset)
      if(index)assert.equal(stage.frames[0],end(stages[index-1]))
      assert.equal(stage.frames.length,stage.moves.length+1)
      for(const b of stage.beats) {
        assert.ok(b.watch && b.why && b.check && b.targets.length)
        for(const id of b.targets)assert.ok(find(solved,id),id)
        assert.equal(stage.begin+b.from,offset)
        assert.deepEqual(stage.moves.slice(b.from,b.to),b.moves)
        const first=stage.frames[b.from],last=stage.frames[b.to]
        assert.deepEqual(apply(first,b.moves),last)
        assert.deepEqual(apply(last,b.moves.slice().reverse().map(inverseMove)),first)
        offset+=b.moves.length
        assert.equal(frames[offset],last)
      }
    }
    assert.equal(offset,moves.length)
    assert.deepEqual(frames.at(-1),solved)
  }
})

test('整解：24 种持方的打乱拿法、两桥、顶角、方向、左右棱和终局',()=>{
  assert.equal(schemes.length,24)
  for(const s of schemes)for(const branch of ['A','B']) {
    const [setup,fb,sb,cmll,eo,lr,ep]=solveRoute(s,branch).stages
    const centres=c=>['U','F','L'].map(side=>s[slot(c,side).id])
    assert.deepEqual(centres(setup.frames[0]),[s.L,s.B,s.U])
    assert.deepEqual(centres(end(setup)),[s.L,s.B,s.U])
    assert.equal(solveLandmarks(end(setup),s),
      `上前棱：${s.D}朝上、${s.L}朝前。左前上角：${s.L}朝上、${s.B}朝前、${s.U}朝左。`)
    assert.ok(setup.beats[0].watch.includes(`${s.L}顶、${s.B}前、${s.U}左`))
    assert.equal(slot(end(setup),'UF').id,'LD')
    assert.equal(faceOf(slot(end(setup),'RUF').stickers.B),'R')
    assert.deepEqual(centres(fb.frames[1]),[s.D,s.B,s.L])
    assert.ok(leftDone(end(fb)))
    assert.equal(slot(end(fb),'UL').id,'RD')
    assert.ok(fb.beats.at(-1).check.includes(`${s.R+s.D}棱在上左`))
    assert.ok(sb.frames.every(leftDone))
    assert.ok(bothDone(end(sb)))
    assert.equal(signature(end(sb)),'UUBB')
    assert.equal(signature(cmll.frames[1]),'LUUL')
    assert.equal(signature(cmll.frames[7]),'UUUU')
    assert.ok(bothDone(end(cmll)) && corners.every(id=>complete(end(cmll),id)))
    assert.deepEqual(eoState(end(cmll)).bad.sort(),['UF','UL'])
    const fork=eo.frames[6]
    assert.equal(eoState(fork).middle.length,4)
    assert.equal(slot(fork,'DB').id,'RU')
    assert.ok(eo.beats[1].check.includes(`${s.U+s.R}在下后`))
    assert.ok(eoDone(end(eo)))
    assert.equal(slot(end(eo),branch==='A'?'UB':'DF').id,'RU')
    assert.equal(slot(end(eo),'UR').id,'LU')
    assert.ok(lrDone(end(lr)))
    assert.equal(eoState(end(lr)).top,branch==='A'?'U':'D')
    assert.ok(!epDone(end(lr)))
    if(branch==='A')assert.deepEqual(['UF','UB','DF','DB'].map(id=>slot(end(lr),id).id),['UB','DB','DF','UF'])
    assert.ok(epDone(end(ep)))
    assert.deepEqual(centres(end(ep)),[s.U,s.F,s.L])
  }
})

test('整解：只恢复本版本、本阶段、对应分支范围内的整步',()=>{
  const p={version:solveVersion,step:6,physical:true,grouped:true,branch:'B'}
  const read=(id,patch)=>readSolveProgress(id,JSON.stringify({...p,...patch}))
  assert.deepEqual(read('lr'),p)
  assert.equal(read('lr',{step:10,branch:'A'}).step,10)
  for(const patch of [{step:7},{step:-1},{step:.8},{version:0},{physical:1},{branch:'C'},{grouped:null}])
    assert.equal(read('lr',patch),undefined)
  assert.equal(read('ep'),undefined)
  assert.equal(read('unknown'),undefined)
  for(const input of ['null','{','{}'])assert.equal(readSolveProgress('setup',input),undefined)
})
