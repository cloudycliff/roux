// Right-handed coordinates. Stickers keep their solved role even when the centres move.
export type Vec = [number, number, number]
export const normals = {
  R:[1,0,0], L:[-1,0,0], U:[0,1,0], D:[0,-1,0], F:[0,0,1], B:[0,0,-1],
} satisfies Record<string,Vec>
export type Face = keyof typeof normals
export const faces = Object.keys(normals) as Face[]
export const directions = { R:'右', L:'左', U:'上', D:'底', F:'前', B:'后' }
export const colors = { 白:'#fffefa', 黄:'#ffd343', 红:'#ed4648', 橙:'#ff882b', 蓝:'#377fec', 绿:'#15b57c' }
export type Color = keyof typeof colors
export type Scheme = Record<Face,Color>
export const standard: Scheme = { R:'黄', L:'白', U:'橙', D:'红', F:'蓝', B:'绿' }
export const dot = (a:Vec,b:Vec) => a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
export const scale = (a:Vec,n:number):Vec => [a[0]*n,a[1]*n,a[2]*n]
export const plus = (a:Vec,b:Vec):Vec => [a[0]+b[0],a[1]+b[1],a[2]+b[2]]
export function cross(a:Vec,b:Vec):Vec {
  return [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]]
}
export const axisVector = (axis:number):Vec => [Number(axis===0),Number(axis===1),Number(axis===2)]
export const faceOf = (v:Vec) => faces.find(f=>dot(v,normals[f])===1)!
export const position = (id:string) => [...id].reduce<Vec>((p,f)=>plus(p,normals[f as Face]),[0,0,0])
export function orientations():Scheme[] {
  const schemes:Scheme[]=[]
  const color = (v:Vec)=>standard[faceOf(v)]
  for (const d of Object.values(normals)) for (const l of Object.values(normals)) {
    if (dot(d,l)) continue
    const f=cross(l,d)
    schemes.push({D:color(d),L:color(l),U:color(scale(d,-1)),R:color(scale(l,-1)),F:color(f),B:color(scale(f,-1))})
  }
  return schemes
}
export const schemes=orientations()
export function schemeFor(bottom:string,left:string) {
  return schemes.find(s=>s.D===bottom && s.L===left) ?? standard
}

// Coordinates are integral at boundaries. Fractional turns are display-only.
export const layers = {
  U:[1,1,-1], R:[0,1,-1], F:[2,1,-1], D:[1,-1,1], L:[0,-1,1], B:[2,-1,1],
  M:[0,0,1], E:[1,0,1], S:[2,0,-1],
} as const
export type Layer=keyof typeof layers
type MoveName=Layer|'r'|'z'
export type Move=`${MoveName}${''|"'"|'2'}`
export const layerNames=Object.keys(layers) as Layer[]
export const layerOf=(m:Move)=>m[0] as MoveName
export function rotation(m:Move) {
  const name=layerOf(m)
  // r follows R on two slices; z follows F on all three. Both are one animation.
  const [axis,slice,sign]=layers[name==='r'?'R':name==='z'?'F':name]
  const moving=(p:Vec)=>name==='z' || (name==='r'?p[axis]>=0:p[axis]===slice)
  return {axis,slice,moving,angle:sign*(m.endsWith("'")?-1:m.endsWith('2')?2:1)*Math.PI/2}
}
export function rotate(a:Vec,axis:number,angle:number):Vec {
  const b:Vec=[...a],i=(axis+1)%3,j=(axis+2)%3,c=Math.cos(angle),s=Math.sin(angle)
  b[i]=a[i]*c-a[j]*s
  b[j]=a[j]*c+a[i]*s
  return b
}
export type Piece={id:string,p:Vec,stickers:Partial<Record<Face,Vec>>}
export type Cube=Piece[]
export const solved:Cube=[]
for (let x=-1;x<=1;x++) for(let y=-1;y<=1;y++) for(let z=-1;z<=1;z++) {
  const p:Vec=[x,y,z]
  const labels=faces.filter(f=>dot(p,normals[f])===1)
  solved.push({id:labels.join(''),p,stickers:Object.fromEntries(labels.map(f=>[f,normals[f]]))})
}
export const find=(c:Cube,id:string)=>c.find(q=>q.id===id)!
export function turn(c:Cube,m:Move):Cube {
  const {axis,moving,angle}=rotation(m)
  const spin=(v:Vec)=>rotate(v,axis,angle).map(n=>Math.round(n)||0) as Vec
  return c.map(q=>!moving(q.p)?q:{
    id:q.id,p:spin(q.p),
    stickers:Object.fromEntries(Object.entries(q.stickers).map(([f,v])=>[f,spin(v)])),
  })
}
export const apply=(c:Cube,moves:Move[])=>moves.reduce(turn,c)
export function paired(c:Cube,edge:string) {
  const corner=find(c,'LDF'),e=find(c,edge)
  return Object.entries(e.stickers).every(([role,n])=>dot(n,corner.stickers[role as Face]!)===1)
}
export function complete(c:Cube,id:string) {
  return Object.entries(find(c,id).stickers).every(([f,n])=>dot(n,normals[f as Face])===1)
}
export const blockDone=(c:Cube)=>['L','LD','LF','LDF'].every(id=>complete(c,id))
export function direction(c:Cube,id:string,f:Face) {
  return directions[faceOf(find(c,id).stickers[f]!)]
}
export function timeline(start:Cube,moves:Move[]) {
  const frames=[start]
  for (const m of moves) frames.push(turn(frames[frames.length-1],m))
  return frames
}
export function at(frames:Cube[],moves:Move[],time:number) {
  // At an exact stop, keep the move and explanation that got us here.
  const i=Math.max(0,Math.min(Math.ceil(time)-1,moves.length-1))
  return {cube:frames[i],move:moves[i] as Move|undefined,progress:time-i,index:i}
}
