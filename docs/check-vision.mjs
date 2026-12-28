// Offline evidence for the two-corner prototype. No camera access.
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {apply,solved,schemes,faces,standard,colors,dot,scale,plus,normals,faceOf} from '../app/cube.ts'
import {scramble} from '../app/catalog.ts'
import {flip,snapshot,reconstruct,sample,guide} from '../app/prototype/vision.ts'
import {fitGrid} from '../app/prototype/align.ts'
const sorted=schemes.map(s=>[s.U,s.F,s.R].map(col=>faces.find(f=>standard[f]===col)))
let count=0
for(const tri of sorted)for(let i=1;i<=10;i++){
  const c=apply(solved,scramble(++count))
  const other=flip(tri)
  for(let n=0;n<3;n++){
    const shots=[snapshot(c,tri),snapshot(c,other)]
    assert.deepEqual(reconstruct(shots),c)
    other.push(other.shift())
  }
}
console.log(count*3,'exact pairs reconstructed (24 poses × 10 scrambles × 3 rolls)')
// Render each sticker by projecting cubie coordinates from a pinhole camera,
// independently of the scanner's UV grid. The seven points are supplied like manual anchors.
function render(c,tri,seed,{dx=0,dy=0,size=1,tilt=0}={}){
  const [up,left,right]=tri.map(f=>normals[f])
  const project=p=>{
    const [u,l,r]=[up,left,right].map(a=>dot(p,a))
    const k=113/(1-(u+l+r)*.036)
    const x=(r-l)*.707,y=(r+l-2*u)*.408
    return [300+dx+size*k*(x+.045*u-tilt*y),300+dy+size*k*(y+.035*r+tilt*x)]
  }
  const corners=[[1,1,1],[1,1,-1],[1,-1,1],[-1,1,1],[1,-1,-1],[-1,1,-1],[-1,-1,1]]
  const pts=corners.map(([u,l,r])=>project(plus(scale(up,1.5*u),plus(scale(left,1.5*l),scale(right,1.5*r)))))
  const data=new Uint8ClampedArray(600*600*4)
  for(const q of c)for(const [col,normal] of Object.entries(q.stickers)){
    const f=tri.indexOf(faceOf(normal))
    if(f<0)continue
    const a=[up,left,right][(f+1)%3],b=[up,left,right][(f+2)%3]
    const base=plus(q.p,scale(normal,.5))
    const poly=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v])=>project(plus(base,plus(scale(a,.455*u),scale(b,.455*v)))))
    const rgb=colors[standard[col]].slice(1).match(/../g).map(x=>parseInt(x,16))
    for(let y=0;y<600;y++){
      const hits=[]
      for(let i=0;i<4;i++){
        const [x1,y1]=poly[i],[x2,y2]=poly[(i+1)%4]
        if((y1>y)!==(y2>y))hits.push(x1+(y-y1)*(x2-x1)/(y2-y1))
      }
      if(hits.length!==2)continue
      for(let x=Math.max(0,Math.ceil(Math.min(...hits)));x<Math.min(600,Math.max(...hits));x++){
        const gain=.72+.08*f+.08*y/600
        for(let k=0;k<3;k++)data[(y*600+x)*4+k]=rgb[k]*gain+((x*7+y*5+seed+k*3)%11-5)
      }
    }
  }
  return {data,pts:pts.map(([x,y],i)=>[x+((seed+3*i)%9-4),y+((seed+5*i)%9-4)])}
}
let rgb=0,weak=0,exact=0
for(const [i,tri] of sorted.entries()){
  const c=apply(solved,scramble(i+1000))
  const photos=[tri,flip(tri)].map((t,k)=>{
    const {data,pts}=render(c,t,i+k)
    const readings=sample(data,pts)
    weak+=readings.filter(s=>s.weak).length
    const wanted=snapshot(c,t)
    rgb+=readings.filter((s,j)=>s.color===wanted[j]).length
    return readings.map(s=>s.color)
  })
  try{assert.deepEqual(reconstruct(photos),c);exact++}catch{}
}
console.log({syntheticStickers:24*54,rgb,weak,correctCubes:exact})
assert.equal(exact,24)
let fixed=0,fitted=0
for(const [i,t] of sorted.entries()){
  const c=apply(solved,scramble(i+1000)),wanted=snapshot(c,t)
  const {data}=render(c,t,i,{dx:(i%5-2)*17,dy:(i%3-1)*15,size:.75+i%4*.055,tilt:(i%7-3)*.035})
  const correct=p=>sample(data,p).every((s,j)=>s.color===wanted[j])
  fixed+=Number(correct(guide))
  fitted+=Number(correct(fitGrid(data)))
}
console.log('All 27 colours correct in offset frames',{fixed,fitted,total:sorted.length})
assert.equal(fitted,24)
const base=[snapshot(solved,['U','F','R']),snapshot(solved,['D','L','B'])]
function invalid(pairs,regex){
  const shots=structuredClone(base)
  for(const [a,b] of pairs){
    const m=Math.floor(a/27),n=Math.floor(b/27),v=shots[m][a%27]
    shots[m][a%27]=shots[n][b%27];shots[n][b%27]=v
  }
  assert.throws(()=>reconstruct(shots),regex)
}
assert.throws(()=>reconstruct([base[0],base[0]]),/重复/)
invalid([[1,10]],/棱块方向/)
invalid([[0,9],[9,18]],/角块方向/)
invalid([[0,9]],/角块颜色/)
invalid([[10,19]],/交换关系/)
assert.throws(()=>sample(new Uint8ClampedArray(600*600*4),guide.map(()=>[0,0])),/边框/)
console.log('Rejected duplicate view, flipped edge, twisted corner, mirrored corner, parity mismatch and collapsed grid')
if(process.argv.includes('--frames')){
  const frames=[
    [14,[[297,268],[205,155],[521,297],[209,501],[408,187],[142,355],[422,504]],'橙橙橙橙橙橙橙橙?白白白白白白白白?蓝蓝蓝蓝蓝蓝?蓝?'],
    [97,[[173,407],[418,430],[25,498],[144,123],[255,505],[378,175],[20,246]],'红红红?红红红红红黄黄?黄黄?蓝黄橙蓝绿?蓝蓝蓝橙蓝蓝'],
    [70,[[308,280],[104,222],[473,226],[307,551],[274,182],[104,473],[461,451]],'白黄白黄绿绿绿橙橙橙绿橙蓝?蓝黄蓝?绿?黄橙黄?红蓝黄',3]
  ]
  for(const [t,pts,labels,part=1] of frames){
    const buf=execFileSync('ffmpeg',['-loglevel','error','-ss',String(t),'-i','reference-local/video/BV1At411n7ec_p'+part+'.mp4','-vf','crop=900:900,scale=600:600','-frames:v','1','-pix_fmt','rgba','-f','rawvideo','-'],{maxBuffer:2000000})
    const values=sample(buf,pts)
    assert.equal(labels.length,27)
    const visible=values.filter((v,i)=>labels[i]!=='?')
    console.log({seconds:t,marked:visible.length,correct:values.filter((v,i)=>v.color===labels[i]).length,
      masked:values.length-visible.length,maskedFlagged:values.filter((v,i)=>labels[i]==='?'&&v.weak).length,read:values.map(v=>v.color).join('')})
  }
}
