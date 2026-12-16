// Offline meet-in-the-middle search. Run with `node scripts/search-cmll.mjs`
// for all 42, then `node scripts/search-cmll.mjs RUL` or `... RUFr` for
// additional left-hand / wide-turn candidates. Ranking is a heuristic only.
// If two paths move the same bridge stickers to the same places, following
// one and undoing the other fixes both bridges. Ignore the six free edges.
import { solved, turn, faceOf } from '../app/cube.ts'
import { inverseMove } from '../app/setup.ts'

const corners=['LUF','RUF','RUB','LUB']
const bridges=['LDF','LDB','RDF','RDB','LD','RD','LB','RB','LF','RF','L','R']
const stickers=solved.flatMap(q=>Object.keys(q.stickers).map(f=>[q.id,f]))
const labels=c=>c.flatMap(q=>Object.values(q.stickers).map(n=>`${q.p}:${faceOf(n)}`))
const homes=labels(solved)
const tops=corners.map(id=>stickers.findIndex(([piece,f])=>piece===id && f==='U'))
const first=bridges.map(id=>stickers.findIndex(([piece])=>piece===id))
const signatures={O:'UUUU',H:'FFBB',Pi:'LFBL',U:'LUUL',T:'FUUB',L:'UFUL',S:'UFRB',AS:'FRUL'}
const faces=process.argv[2]??'RUF'
if(!['RUF','RUL','RUFr'].includes(faces))throw Error('Choose RUF, RUL or RUFr')
const alphabet=[...faces].flatMap(f=>[f,`${f}'`,`${f}2`])
const steps=Object.fromEntries(alphabet.map(m=>[m,labels(turn(solved,m)).map(s=>homes.indexOf(s))]))
const active=first.filter(i=>alphabet.some(m=>steps[m][i]!==i))
const best=new Map()

function offer(a,b){
  const pos=tops.map(i=>b.perm.indexOf(a.perm[i]))
  const moves=b.path.concat(a.path.slice().reverse().map(inverseMove))
  for(const pre of ['','U','U2',"U'"]){
    const adjusted=pre?pos.map(i=>steps[pre][i]):pos
    const ids=corners.map(id=>adjusted.findIndex(i=>stickers[i][0]===id))
    const signature=ids.map(i=>stickers[adjusted[i]][1]).join('')
    const group=Object.keys(signatures).find(g=>signatures[g]===signature)
    if(!group)continue
    const code=ids.map(i=>(i-ids[0]+4)%4).join('')
    if(group==='H' && ['0312','0231'].includes(code))continue
    if(group==='O' && !['0213','0321'].includes(code))continue
    const path=pre?[inverseMove(pre),...moves]:moves
    const key=`${group} ${code}`
    const score=path.length+0.5*Number(!!pre)+path.reduce((sum,m)=>
      sum+(m[0]==='F'?0.45:m[0]==='U'||m[0]==='R'?0:0.35)+(m.endsWith('2')?(m==='U2'?0.12:0.6):0),0)
    const set=best.get(key)??[]
    const text=path.join(' ')
    if(set.some(item=>item.path===text))continue
    set.push({score,path:text})
    best.set(key,set.sort((a,b)=>a.score-b.score).slice(0,5))
  }
}

const buckets=new Map()
function walk(path,perm){
  if(path.length){
    // One sticker with position and direction fixes a physical cubie's pose.
    const key=String.fromCharCode(...active.map(i=>perm[i]))
    const bucket=buckets.get(key)??[]
    const row={path,perm}
    for(const other of bucket){
      // For odd lengths take only the split with the longer first half.
      if(other.path.at(-1)[0].toUpperCase()===path.at(-1)[0].toUpperCase())continue
      const diff=path.length-other.path.length
      if(diff===0 || diff===1)offer(row,other)
      if(diff===0 || diff===-1)offer(other,row)
    }
    bucket.push(row)
    buckets.set(key,bucket)
  }
  if(path.length===6)return
  // Outer U turns are recovered when normalising the signature.
  for(const m of alphabet){
    if(m[0].toUpperCase()===(path.at(-1)?.[0]??'U').toUpperCase())continue
    walk([...path,m],perm.map(i=>steps[m][i]))
  }
}
walk([],Uint8Array.from(stickers.keys()))
for(const key of [...best.keys()].sort())console.log(key,best.get(key).map(v=>v.path).join(' | '))
console.log(`${best.size} / 42`)
