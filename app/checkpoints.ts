import {left,right,type SolveStep} from './beginner.ts'
import {faces,type Face} from './cube.ts'

export const landmarks=['lb','rb','permute','ep'] as const
export const independentGoals=['lb','rb','permute','eo','lr','ep'] as const

// Side panels are viewed head on. Top and bottom use the same "near at bottom"
// projection as the bridge and edge diagrams.
const axes:Record<Face,string>={F:'LRUD',B:'RLUD',L:'BFUD',R:'FBUD',U:'LRBF',D:'LRBF'}
export function faceSlots(face:Face){
  const [l,r,u,d]=axes[face]
  return Array.from({length:9},(_,i)=>{
    const here=face+[l,'',r][i%3]+[u,'',d][Math.floor(i/3)]
    return faces.filter(f=>here.includes(f)).join('')
  })
}
const checks:Record<SolveStep,{panels:string,ids?:string[],next:string,miss:string}>={
  ld:{panels:'LD',ids:['L','LD'],next:'底棱固定了。接下来找和它共用左面、底面颜色的前角。',miss:'如果底下的颜色不对，看看这条棱是不是翻反了。'},
  lf:{panels:'',next:'两种颜色都对齐了。入槽时，把这两块当成一整块。',miss:'两块只是挨在一起？再检查另一面。若两色交叉，回到藏棱那一步。'},
  insert:{panels:'LFD',ids:left.slice(0,4),next:'保住左前这四格，换到后面找另一对。',miss:'检查前面和底下的短边。两块配好了却放错位置，就重新看入槽。'},
  lb:{panels:'LFBD',ids:left,next:'左桥下面两排以后要保住。接下来先找右底棱。',miss:'左面全同色还不够。前后两端颜色对调了，就要核对两对是不是装反了。'},
  rd:{panels:'LRD',ids:[...left,'R','RD'],next:'右底棱有了。下一对入槽时可以暂时借走它，最后要跟着右层回来。',miss:'先看左桥，再核对右中心正下方那条棱的两个颜色。'},
  rf:{panels:'RFD',ids:[...left,...right.slice(0,4)],next:'轮到右后了。记住右前这四格，做完一组再检查它们。',miss:'右底棱还没回来？检查借开的右层是不是少转了最后一下。'},
  rb:{panels:'LRFBD',ids:[...left,...right],next:'双桥完整了，接下来只看顶层四个角。中间那一列可以暂时不同色。',miss:'先沿两边的底排看一圈。哪一端颜色不对，就回到那一对检查入槽。'},
  orient:{panels:'U',next:'顶角都朝上了。接下来绕四个侧面看最上排，两头同色就算一对。',miss:'别数中心和棱。只要还有一张顶色角贴在侧面，就继续定向。'},
  permute:{panels:'UFRBL',next:'每一面顶排两头都同色，就可以看六棱方向。整层一起错开不影响翻棱。',miss:'侧面只找到一对，或一对也没有，都还要换角。中间那格不用比。'},
  eo:{panels:'UD',next:'方向对了，位置可以还不对。接下来找属于左面和右面的两条顶棱。',miss:'若只有顶中心不符合，也要回到六棱方向先调中心。'},
  lr:{panels:'LRF',ids:[...left,...right,'LU','RU','LUF','RUF','LUB','RUB'],next:'左右两面都拼齐了。现在看顶中心，再排中间一列的四条棱。',miss:'两条棱都夹在同色角之间却接不上桥？先检查顶层有没有整体错开。'},
  ep:{panels:'UDFBRL',next:'六个面各自九格同色，整颗魔方就还原了。',miss:'背面和底面最容易漏看。若只差中间一列，先重新核对顶中心。'}
}
export function checkpoint(id:SolveStep){
  const {panels,ids,...copy}=checks[id]
  return {...copy,panels:[...panels].map(f=>{
    const face=f as Face
    const cells=faceSlots(face).map((slot,i)=>{
      if(id==='eo')return (face==='U'?[1,3,4,5,7]:[1,7]).includes(i)?'either':null
      if(id==='orient'||id==='permute'){
        if(face==='U')return slot.length===3?face:null
        return i===0||i===2?'pair':null
      }
      return !ids||ids.includes(slot)?face:null
    })
    return {face,cells}
  })}
}
