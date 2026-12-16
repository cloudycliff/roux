import assert from 'node:assert/strict'
import test from 'node:test'
import { find, layerNames, schemes, solved, standard, turn } from '../app/cube.ts'
import { initial, lessons } from '../app/lesson.ts'
import { describeMove, inverseMove, setupChecks, setupFrames } from '../app/setup.ts'

test('24 种持方逐手摆题、逐手退回，最后一帧恰为题面',()=>{
  assert.equal(schemes.length,24)
  for(const scheme of schemes) for(const l of lessons(scheme)) {
    const frames=setupFrames(l)
    assert.equal(frames.length,l.setup.length+1)
    assert.deepEqual(frames[0],solved)
    l.setup.forEach((move,i)=>{
      assert.deepEqual(frames[i+1],turn(frames[i],move))
      assert.deepEqual(turn(frames[i+1],inverseMove(move)),frames[i])
    })
    assert.deepEqual(frames.at(-1),initial(l))
  }
})

test('甲乙核对只显示当前贴纸：同一角、同一棱位，棱的两色朝向互换',()=>{
  for(const scheme of schemes) {
    const {L,D,F}=scheme
    const scenes=lessons(scheme)
    const corner={id:'LDF',name:L+D+F+'角',position:'左前上',description:`${L}朝前，${D}朝上，${F}朝左`}
    const edge={id:'LD',name:L+D+'棱',position:'下前'}
    const checks=name=>setupChecks(scenes.find(l=>l.name===name),scheme)
    assert.deepEqual(checks('局面甲'),[corner,{...edge,description:`${L}朝底，${D}朝前`}])
    assert.deepEqual(checks('局面乙'),[corner,{...edge,description:`${L}朝前，${D}朝底`}])
  }
})

test('换目标棱和摆题动作后重新计算核对，不依赖镜头或解法',()=>{
  const l=lessons(standard).find(l=>l.name==='留下底棱')
  assert.deepEqual(setupChecks(l,standard),[
    {id:'LDF',name:'白红蓝角',position:'右前下',description:'白朝底，红朝右，蓝朝前'},
    {id:'LF',name:'白蓝棱',position:'下前',description:'白朝底，蓝朝前'},
  ])
  const start={...l,setup:[],camera:[130,40]}
  assert.deepEqual(setupFrames(start),[solved])
  assert.deepEqual(setupChecks(start,standard),[
    {id:'LDF',name:'白红蓝角',position:'左前下',description:'白朝左，红朝底，蓝朝前'},
    {id:'LF',name:'白蓝棱',position:'左前',description:'白朝左，蓝朝前'},
  ])
})

test('九层正转、逆转及半转均可撤销，半转的逆手仍为自身',()=>{
  for(const layer of layerNames) {
    assert.equal(inverseMove(layer),layer+"'")
    assert.equal(inverseMove(layer+"'"),layer)
    assert.equal(inverseMove(layer+'2'),layer+'2')
    for(const move of [layer,layer+"'",layer+'2']) {
      assert.deepEqual(turn(turn(solved,move),inverseMove(move)),solved)
    }
  }
})

test('保持原持方，跟转提示与前列、前排或顶排中点的实际移动一致',()=>{
  const probes={
    U:['顶层','前排','UF'], D:['底层','前排','DF'], E:['水平中层','前排','F'],
    R:['右层','前列','RF'], L:['左层','前列','LF'], M:['左右之间的中层','前列','F'],
    F:['前层','顶排','UF'], B:['后层','顶排','UB'], S:['前后之间的中层','顶排','U'],
  }
  for(const layer of layerNames) {
    const [label,row,id]=probes[layer]
    for(const move of [layer,layer+"'"]) {
      const [x,y]=find(turn(solved,move),id).p
      const toward=row==='前列'?(y>0?'上':'下'):(x>0?'右':'左')
      assert.equal(describeMove(move),`${label}${row}往${toward}转 90°`,move)
    }
    assert.equal(describeMove(layer+'2'),`${label}转半圈（180°）`)
  }
})
