import assert from 'node:assert/strict'
import test from 'node:test'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createServer } from 'vite'
import {
  apply, complete, faceOf, find, layerNames, layers, position, rotation, solved, standard, timeline, turn,
} from '../app/cube.ts'
import { seq } from '../app/course.ts'
import { describeMove, inverseMove } from '../app/setup.ts'

const run=(cube,text)=>apply(cube,seq(text))
const atPosition=(cube,id)=>cube.find(q=>q.p.join()===position(id).join())
const corners=['LUF','RUF','RUB','LUB']
const signature=cube=>corners.map(id=>faceOf(atPosition(cube,id).stickers.U)).join('')
const bridge=side=>['','D','F','B','DF','DB'].map(s=>side+s)
const check=(cube,ids)=>ids.forEach(id=>assert.ok(complete(cube,id),id))

test('宽右和整方各占一手，可倒放，不扩展手动九层',()=>{
  assert.deepEqual(layerNames,['U','R','F','D','L','B','M','E','S'])
  assert.deepEqual(Object.keys(layers),layerNames)
  const start=run(solved,"L F M' U")
  const equivalents={r:"R M'", "r'":"R' M", r2:'R2 M2', z:"F S B'", "z'":"F' S' B", z2:'F2 S2 B2'}
  for(const [move,text] of Object.entries(equivalents)) {
    const frames=timeline(start,seq(move))
    assert.equal(frames.length,2)
    assert.deepEqual(frames[1],run(start,text))
    assert.deepEqual(turn(frames[1],inverseMove(move)),start)
    const {moving}=rotation(move)
    assert.equal(start.filter(q=>moving(q.p)).length,move[0]==='r'?18:27)
  }
  assert.deepEqual(seq("r r' r2 z z' z2").map(inverseMove),seq("r' r r2 z' z z2"))
  assert.match(describeMove('r'),/右两层.*往上/)
  assert.match(describeMove("r'"),/右两层.*往下/)
  assert.match(describeMove('z'),/整颗魔方顺时针/)
  assert.match(describeMove("z'"),/整颗魔方逆时针/)
  for(const move of ['r2','z2'])assert.match(describeMove(move),/半圈/)
})

test('15：L 类卡倒摆为 UFUL，双桥完整，正放复原',()=>{
  const moves=seq("F' r U R' U' r' F R")
  const start=apply(solved,[...moves].reverse().map(inverseMove))
  check(start,[...bridge('L'),...bridge('R')])
  assert.equal(signature(start),'UFUL')
  assert.deepEqual(apply(start,moves),solved)
})

test('16：白顶绿前打乱，整方换持后接双桥、CMLL 和三种收尾',()=>{
  // 保留默认角色。先整方绕 X 半转，再 z，白到顶、绿到前。
  const whiteUp=run(solved,'R2 M2 L2 z')
  assert.equal(standard[atPosition(whiteUp,'U').id],'白')
  assert.equal(standard[atPosition(whiteUp,'F').id],'绿')
  const scrambled=run(whiteUp,"U2 L2 B' U2 L2 U2 B2 R2 F' D2 R' D' R B2 U' L D2 R' B2 F")
  const left=run(scrambled,"z' F' U B D' R2 F U' R2 F")
  check(left,bridge('L'))
  assert.equal(atPosition(left,'U').id,'D')
  assert.equal(atPosition(left,'F').id,'B')
  assert.equal(atPosition(left,'LU').id,'RD')
  const both=run(left,"U' M' U' R U2 R U R U2 R U M U' R'")
  check(both,[...bridge('L'),...bridge('R')])
  assert.equal(signature(both),'UUBB')
  assert.equal(signature(turn(both,"U'")),'LUUL')
  const cmll=run(both,"U' F R U R' U' F' U R U R' F' R U R' U' R' F R2 U' R' U2")
  check(cmll,corners)
  const fork=run(cmll,"M U' M U2 M U")
  assert.equal(atPosition(fork,'DB').id,'RU')
  assert.deepEqual(run(fork,"M U2 M' U2 M U' M U2 M' M2 U M U2 M' U2"),solved)
  assert.deepEqual(run(fork,"M' U' M U2 M' M2 U M2"),solved)
  assert.deepEqual(run(cmll,"M U M U' M' M U M U2 M U2 M' U M U' M' U2 M U2 M2 U' M2 U2 M U2 M"),solved)
})

test('静态 SVG：半帧各层同步，关闭引线仍可显示目标贴纸字',async t=>{
  const vite=await createServer({configFile:false,esbuild:{jsx:'automatic'},optimizeDeps:{noDiscovery:true},
    server:{middlewareMode:true,watch:null,hmr:false,ws:false}})
  t.after(()=>vite.close())
  const {CubeView,home}=await vite.ssrLoadModule('/app/CubeView.tsx')
  const render=props=>renderToStaticMarkup(createElement(CubeView,{
    cube:solved,scheme:standard,camera:home,targets:[],aids:{labels:true},progress:.5,...props,
  }))
  const stickers=move=>[...render({move}).matchAll(/<path d="([^"]+)" [^>]*data-piece="(\w+)"/g)]
  for(const [move,axis,slices] of [['r',0,[undefined,"M'",'R']],["z'",2,['B',"S'","F'"]]]) {
    const paths=stickers(move)
    assert.ok(paths.length>0)
    slices.forEach((single,i)=>{
      const onSlice=items=>items.filter(([, ,id])=>find(solved,id).p[axis]===i-1).map(([,d])=>d).sort()
      assert.deepEqual(onSlice(paths),onSlice(stickers(single)))
    })
  }
  const targets=['L','LUF','LF']
  assert.match(render({targets}),/角块.*棱块/)
  assert.doesNotMatch(render({targets:['L']}),/角块|棱块/)
  const plain=render({targets,callouts:false})
  assert.doesNotMatch(plain,/角块|棱块/)
  assert.match(plain,/>白<\/text>/)
})
