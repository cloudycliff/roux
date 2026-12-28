import {faces, normals, dot, cross, plus, scale, faceOf, solved, find, colors, standard, type Cube, type Face, type Vec, type Color} from '../cube.ts'

export type Point=[number,number]
export type RGB=[number,number,number]
export type Sample={rgb:RGB,color:Color,weak:boolean}
export const palette=Object.keys(colors) as Color[]
export const opposite=(f:Face)=>faceOf(scale(normals[f],-1))
export const role=(col:Color)=>faces.find(f=>standard[f]===col)!
export const guide:Point[]=[[300,290],[60,163],[540,163],[300,574],[300,42],[60,430],[540,430]]
// Origin at the common corner. Local directions go left, right and down.
const quads=[[0,1,4,2],[0,1,5,3],[0,2,6,3]]
export const centers=(shot:Color[])=>[4,13,22].map(k=>role(shot[k]))
export const flip=([a,b,c]:Face[])=>[opposite(a),opposite(c),opposite(b)]
export function grid(p:Point[],f:number,x:number,y:number):Point{
  const [a,b,c,d]=quads[f].map(i=>p[i])
  const dx=b[0]-c[0],dy=b[1]-c[1],ex=d[0]-c[0],ey=d[1]-c[1]
  const sx=a[0]-b[0]+c[0]-d[0],sy=a[1]-b[1]+c[1]-d[1]
  const det=dx*ey-ex*dy,g=(sx*ey-sy*ex)/det,h=(dx*sy-dy*sx)/det
  const k=(i:number)=>(a[i]+x*((1+g)*b[i]-a[i])+y*((1+h)*d[i]-a[i]))/(1+g*x+h*y)
  return [k(0),k(1)]
}
export function tiles(p:Point[],i:number,inset=0){
  const f=Math.floor(i/9),x=i%3,y=Math.floor(i%9/3)
  return [[0,0],[1,0],[1,1],[0,1]].map(([u,v])=>grid(p,f,(x+inset+u*(1-2*inset))/3,(y+inset+v*(1-2*inset))/3))
}
const hsv=([r,g,b]:RGB)=>{
  const hi=Math.max(r,g,b),lo=Math.min(r,g,b),d=hi-lo
  return [d?((hi===r?(g-b)/d:hi===g?2+(b-r)/d:4+(r-g)/d)*60+360)%360:0,d/(hi||1),hi]
}
export function classify(rgb:RGB):Color{
  const [h,s]=hsv(rgb)
  return s<.23||(h>178&&h<300&&s<.44)?'白':h<15||h>325?'红':h<43?'橙':h<98?'黄':h<178?'绿':'蓝'
}
export function sample(data:Uint8ClampedArray,p:Point[]):Sample[]{
  for(const corners of quads){
    const signs=corners.map((k,i)=>{
      const a=p[k],b=p[corners[(i+1)%4]],c=p[corners[(i+2)%4]]
      return (b[0]-a[0])*(c[1]-b[1])-(b[1]-a[1])*(c[0]-b[0])
    })
    if(!signs.every(s=>Math.abs(s)>1500&&s*signs[0]>0))throw Error('边框交叉或太窄，请把圆点拖到各个角。')
  }
  return Array.from({length:27},(_,i)=>{
    const f=Math.floor(i/9),col=i%3,row=Math.floor(i%9/3)
    const pixels:RGB[]=[]
    for(let a=-2;a<=2;a++)for(let b=-2;b<=2;b++){
      const [x,y]=grid(p,f,(col+.5+a*.07)/3,(row+.5+b*.07)/3)
      if(!(x>=0&&x<600&&y>=0&&y<600))throw Error('网格超出画面，请重新对齐。')
      const k=(Math.floor(y)*600+Math.floor(x))*4
      pixels.push([data[k],data[k+1],data[k+2]])
    }
    const rgb=[0,1,2].map(k=>pixels.map(q=>q[k]).sort((a,b)=>a-b)[12]) as RGB
    const color=classify(rgb),[h,s,v]=hsv(rgb)
    const whiteBoundary=h>178&&h<300 ? .44 : .23
    const weak=v<85||(color==='白'&&v<175)||Math.abs(s-whiteBoundary)<.045||(s>.26&&[15,43,98,178,325].some(t=>Math.abs(t-h)<2.5))||
      pixels.filter(px=>classify(px)===color).length<19
    return {color,rgb,weak}
  })
}
const key=(pos:Vec)=>faces.filter(f=>dot(normals[f],pos)===1).join('')
function geometry([top,l,r]:Face[]){
  const t=normals[top],a=normals[l],b=normals[r]
  if(dot(cross(t,a),b)!==1)throw Error('三个中心的方向不匹配，请核对颜色和镜像。')
  return Array.from({length:27},(_,i)=>{
    const [axis,u,v]=[[t,b,a],[a,b,t],[b,a,t]][Math.floor(i/9)]
    return {id:key(plus(axis,plus(scale(u,1-i%3),scale(v,1-Math.floor(i%9/3))))),side:faceOf(axis)}
  })
}
export function snapshot(c:Cube,triple:Face[]){
  return geometry(triple).map(({id,side})=>{
    const q=c.find(q=>key(q.p)===id)!
    return standard[faces.find(f=>q.stickers[f]&&faceOf(q.stickers[f]!)===side)!]
  })
}
function order(id:string){
  const arr=[...id] as Face[]
  const rank=(f:Face)=>'UD'.includes(f)?0:'FB'.includes(f)?1:2
  arr.sort((a,b)=>rank(a)-rank(b))
  if(arr.length===3&&dot(cross(normals[arr[0]],normals[arr[1]]),normals[arr[2]])<0)
    [arr[1],arr[2]]=[arr[2],arr[1]]
  return arr
}
export function reconstruct(shots:Color[][]):Cube{
  if(shots.length!==2||shots.some(s=>s.length!==27))throw Error('需要两张三面图。')
  if(new Set(shots.flatMap(centers)).size!==6)throw Error('中心色重复，请确认翻到了对角。')
  const stickers=new Map<string,Partial<Record<Face,Vec>>>()
  for(const shot of shots)geometry(centers(shot)).forEach(({id,side},i)=>{
    const group=stickers.get(id)??{}
    const f=role(shot[i])
    if(group[f])throw Error('同一块有重复颜色，请检查相邻两贴。')
    group[f]=normals[side]
    stickers.set(id,group)
  })
  const counts=palette.map(col=>shots.flat().filter(q=>q===col).length)
  if(counts.some(n=>n!==9))throw Error('每色应为 9 格，请核对 '+counts.map((n,i)=>n!==9?palette[i]+n:'').filter(Boolean).join('、'))
  const pieces:Cube=[]
  let parity=0
  for(const size of [2,3]){
    const ids=solved.filter(q=>q.id.length===size).map(q=>q.id),perm:number[]=[]
    let turns=0
    for(const pos of ids){
      const st=stickers.get(pos)!
      const id=faces.filter(f=>st[f]).join('')
      if(!ids.includes(id)||perm.includes(ids.indexOf(id)))throw Error('存在不可能或重复的色块，请核对两张图。')
      const home=order(id),dest=order(pos)
      const shift=dest.indexOf(faceOf(st[home[0]]!))
      if(home.some((f,i)=>dest[(shift+i)%size]!==faceOf(st[f]!)))throw Error('角块颜色顺序错误，请核对镜像或误读。')
      turns+=shift
      const k=ids.indexOf(id)
      parity+=perm.filter(n=>n>k).length
      perm.push(k)
      pieces.push({id,p:find(solved,pos).p,stickers:st})
    }
    if(turns%size)throw Error(size===2?'棱块方向不成立，请核对棱贴。':'角块方向不成立，请核对角贴。')
  }
  if(parity%2)throw Error('角、棱交换关系不符，请确认两张图之间没有转层。')
  return solved.map(q=>q.id.length<2?q:find(pieces,q.id))
}
