// Local axes in metres. North goal = -Z, Pinto = +X. All codes belong to the simulation.
export type Point = [number,number,number]
type Pair = [number,number]
export const sides = [
  {key:'B',name:'Tribuna Bulnes',street:'Poniente',rows:14,sections:6},
  {key:'P',name:'Tribuna Pinto',street:'Oriente',rows:16,sections:6},
  {key:'A',name:'Galería Arauco',street:'Sur',rows:15,sections:6},
] as const
export type Side = typeof sides[number]

// Path from the northwest around the south end to the northeast. The extra
// metre vectors at a corner keep the outer edges of neighbouring bays joined.
const inner:Pair[]=[[-40,-52],[-40,53],[-22,69],[22,69],[40,53],[40,-52]]
const slopes:Pair[]=[[-1,0],[-1,.449],[-.38,1],[.38,1],[1,.449],[1,0]]
const edges = [
  {segment:0,side:sides[0],divisions:6,counts:[28,28,28,28,28,28]},
  {segment:1,side:sides[2],divisions:2,counts:[20,20]},
  {segment:2,side:sides[2],divisions:2,counts:[40,40]},
  {segment:3,side:sides[2],divisions:2,counts:[20,20]},
  {segment:4,side:sides[1],divisions:6,counts:[32,32,32,32,32,32]},
]
const labels=['Extremo norte','Norte','Centro norte','Centro sur','Sur','Extremo sur']
const endLabels=['Codo Bulnes','Diagonal poniente','Arco poniente','Arco oriente','Diagonal oriente','Codo Pinto']
export const tread=.785, rise=.425, front=2.55
export const blocks = edges.flatMap(({segment,side,divisions,counts})=>{
  const [x,z]=inner[segment], [ex,ez]=inner[segment+1]
  const width=Math.hypot(ex-x,ez-z)/divisions
  const nx=-(ez-z)/(width*divisions), nz=(ex-x)/(width*divisions)
  return counts.map((count,i)=>{
    const index=side.key==='A'?(segment-1)*2+i:side.key==='P'?5-i:i
    const label=side.key==='A'?endLabels[index]:labels[index]
    return {side,label,code:side.key+(index+1),index,count,width,nx,nz,segment,
      begin:i/divisions,finish:(i+1)/divisions}
  })
})
export type Block = typeof blocks[number]

export function surface(b:Block,t:number,depth:number,height:number):Point {
  const i=b.segment, u=b.begin+(b.finish-b.begin)*t
  const coord=(axis:0|1)=> (inner[i][axis]+slopes[i][axis]*depth)*(1-u)+(inner[i+1][axis]+slopes[i+1][axis]*depth)*u
  return [coord(0),height,coord(1)]
}

export function stepAt(b:Block,row:number){
  const depth=(row-.5)*tread
  const start=surface(b,0,depth,0),end=surface(b,1,depth,0)
  return {depth,level:front+(row-1)*rise,width:Math.hypot(end[0]-start[0],end[2]-start[2])}
}

// Openings at the bottom of the stairs keep the first rows clear of tunnels.
export function seatsIn(b:Block,row:number) {
  const aisle = row<=5 && b.index%2===0 && b.segment%2===0
  return b.count-(aisle?4:0)
}

export function locality(block:Block,row:number,seat:number) {
  const count=seatsIn(block,row)
  if(!Number.isInteger(row)||row<1||row>block.side.rows||!Number.isInteger(seat)||seat<1||seat>count)
    throw new RangeError('Ubicación fuera de la grada')
  const {depth,level,width}=stepAt(block,row)
  const usable=width-(block.count-count)*.52-1.48
  const offset=(seat-.5)/count
  const t=(.74+(block.count-count)*.52+offset*usable)/width
  const [x,y,z]=surface(block,t,depth,level)
  const code=block.code+'-F'+String(row).padStart(2,'0')+'-A'+String(seat).padStart(2,'0')
  return {block,row,number:seat,x,y,z,code}
}
export type Seat=ReturnType<typeof locality>
export function searchSeat(input:string) {
  const result=input.trim().toUpperCase().replace(/\s+/g,'').match(/^([BPA][1-6])[-.]?F(\d{1,2})[-.]?A(\d{1,2})$/)
  if (!result)return
  const b=blocks.find(b=>b.code===result[1])
  const f=Number(result[2]),a=Number(result[3])
  if(b&&f>=1&&f<=b.side.rows&&a>=1&&a<=seatsIn(b,f))return locality(b,f,a)
}

export function perspective(s:Seat) {
  const {nx,nz}=s.block
  const eye:Point=[s.x-nx*.115,s.y+1.16,s.z-nz*.115]
  const range=Math.hypot(eye[0],eye[2])
  const distance=Math.hypot(Math.max(0,Math.abs(eye[0])-34),Math.max(0,Math.abs(eye[2])-52.5))
  return {eye,distance,yaw:Math.atan2(eye[0],eye[2]),tilt:Math.atan2(.2-eye[1],range)}
}

export function blockView(b:Block,portrait:number) {
  const target=surface(b,.5,b.side.rows*tread*.53,5)
  const offset=(b.width+5)*.96*portrait
  const origin:Point=[target[0]-b.nx*offset,10+4.2*portrait,target[2]-b.nz*offset]
  return {origin,target}
}
export function addSeat(saved:Seat[],next:Seat) {
  return [...saved.filter(item=>item.code!==next.code),next].slice(-2)
}
