import * as T from 'three'
import { blocks, locality, surface, tread, rise, front, stepAt, seatsIn, type Block } from '../locations.ts'
import { Parts } from './parts.ts'

const iron='#88949c', white='#f7f7f1', cement='#b6b8b7', shade='#737e80'
const letters:Record<string,string[]> = {
  Q:['01110','10001','10001','10001','10101','10010','01101'],
  U:['10001','10001','10001','10001','10001','10001','01110'],
  I:['11111','00100','00100','00100','00100','00100','11111'],
  L:['10000','10000','10000','10000','10000','10000','11111'],
  O:['01110','10001','10001','10001','10001','10001','01110'],
  T:['11111','00100','00100','00100','00100','00100','00100'],
  A:['01110','10001','10001','11111','10001','10001','10001'],
  S:['01111','10000','10000','01110','00001','00001','11110'],
  N:['10001','11001','11001','10101','10011','10011','10001'],
  ' ':['00000','00000','00000','00000','00000','00000','00000']
}

function upholstery(b:Block,row:number,z:number) {
  const word=b.side.key==='P'?'QUILLOTA':b.side.key==='B'?'SAN LUIS':''
  const charRow=Math.floor((b.side.rows-row-1)/2)
  // Viewers on the other side see the two stands in opposing order.
  const col=Math.floor((z*(b.side.key==='P'?1:-1)+42)/1.75)
  const glyph=letters[word[Math.floor(col/6)]]
  if(glyph?.[charRow]?.[col%6]==='1')return '#20212a'
  return ['#ffc209','#ffcc11','#ffd11c','#ffc60c'][(row*13+Math.floor(z*70))&3]
}

function addBay(b:Block,base:Parts,rails:Parts,seats:Parts) {
  const {rows}=b.side
  const yaw=Math.atan2(b.nx,b.nz)
  const depth=rows*tread
  const top=front+(rows-1)*rise
  // Each block flares at mitres. Coordinates here also place the seat camera.
  for(let row=1;row<=rows;row++) {
    const {level,depth:d,width}=stepAt(b,row)
    const a=d-tread/2,back=d+tread/2
    const gap=(b.count-seatsIn(b,row))*.52
    const edge=(v:number)=> (gap ? (gap+1.36)/width : 0)+v
    const from=edge(0)
    base.quad(surface(b,from,a,level),surface(b,1,a,level),surface(b,1,back,level),surface(b,from,back,level),row%2?'#b4b3a9':'#d0cec5')
    base.quad(surface(b,from,a,level),surface(b,1,a,level),surface(b,1,a,row===1?0:level-rise),surface(b,from,a,row===1?0:level-rise),cement)
    if (gap) {
      const x=surface(b,from,back,level)
      base.quad(surface(b,from,a,level),x,[x[0],0,x[2]],surface(b,from,a,0),shade)
      rails.rod(surface(b,from,a,level+.83),surface(b,from,back,level+1.17),.035,white)
      if(row===5)base.quad(surface(b,0,back,level),x,surface(b,from,back,level+.21),surface(b,0,back,level+.21),white)
    }
    for(let step=0;step<2;step++){
      if(gap)continue
      const stair=surface(b,.72/width,a+tread*(step+.5)/2,level-(1-step)*rise/2-.06)
      base.box(stair,[1.36,.12,.4],row%2?'#c9c8c4':'#c4c2bb',yaw)
    }
    for (let n=1;n<=seatsIn(b,row);n++){
      const seat=locality(b,row,n)
      const yellow=upholstery(b,row,seat.z)
      const w=Math.min(.475,(width-gap-1.48)/seatsIn(b,row)-.018)
      seats.box([seat.x,level+.415,seat.z],[w,.082,.407],yellow,yaw,.045)
      seats.box([seat.x+b.nx*.175,level+.644,seat.z+b.nz*.175],[w,.422,.081],yellow,yaw,.12)
      if(n%2) seats.box([seat.x,level+.195,seat.z],[.097,.389,.21],'#626669',yaw)
    }
    if(row>1) {
      for(const t of [.029,.97]) {
        rails.rod(surface(b,t,a,level+.96),surface(b,t,back,level+1.38),.028,white)
        if(row%3===0)rails.rod(surface(b,t,a,level),surface(b,t,a,level+.96),.029,white)
      }
    }
  }
  // Front concourse, open bays and safety barriers.
  const end=surface(b,0,0,0)
  base.quad(surface(b,0,-2.1,1.84),surface(b,1,-2.1,1.84),surface(b,1,0,1.84),surface(b,0,0,1.84),'#d8d4ca')
  base.quad(surface(b,0,-2.1,1.84),surface(b,1,-2.1,1.84),surface(b,1,-2.1,1.6),surface(b,0,-2.1,1.6),cement)
  for(let j=0;j<4;j++){
    const t=j/4
    base.box(surface(b,t,-1.95,.81),[.23,1.62,.23],cement,yaw)
    base.box(surface(b,t,depth-.25,top/2),[.35,top,.41],cement,yaw)
    base.box(surface(b,t,depth+1.66,top/2),[.65,top+.26,.5],cement,yaw)
    if(j%2===0)base.quad(surface(b,t,depth,top),surface(b,t+.25,depth,top),surface(b,t+.25,depth,0),surface(b,t,depth,0),shade)
  }
  for(const d of [-2.03,depth+.2]){
    const h=d>0?top:1.84
    for(let i=0;i<17;i++)rails.box(surface(b,i/17,d,h+.48),[.039,.98,.039],white,yaw)
    for (const y of [.11,.91,1.03])rails.rod(surface(b,0,d,h+y),surface(b,1,d,h+y),.032,white)
  }
  const outer=depth+1.33
  base.quad(surface(b,0,depth,top),surface(b,1,depth,top),surface(b,1,outer,top),surface(b,0,outer,top),cement)
  base.quad(surface(b,0,outer,.06),surface(b,1,outer,.06),surface(b,1,outer,top),surface(b,0,outer,top),'#c1bcb1')
  for(let i=0;i<8;i++){
    const c=i%4===0?'#e1ac1f':'#edece0'
    base.box(surface(b,(i+.5)/8,outer+.38,top-.95),[b.width/8,.58,.18],c,yaw)
  }
  if(b.index===0||b.index===5){
    const t=b.index===0?0:1
    base.quad(surface(b,t,0,front),surface(b,t,depth,top),surface(b,t,depth,0),t===0?end:surface(b,1,0,0),cement)
  }
}

function canopy(b:Block,skin:Parts,frame:Parts){
  const depth=b.side.rows*tread+1.63
  const top=front+(b.side.rows-1)*rise
  const bays=b.width>15?2:1
  const height=(u:number,v:number)=> 18.9 - v*(17.9-top) + 1.55*Math.sin(Math.PI*u)*Math.pow(v,.83)+1.6*Math.sin(v*Math.PI)
  for(let bay=0;bay<bays;bay++) {
    const face=(u:number,v:number,dy=0)=>surface(b,(bay+u)/bays,-1.02+(depth+1.02)*v,height(u,v)+dy)
    // Subdivided membrane, scalloped on its outer edge and tensioned to rear anchors.
    for(let k=0;k<8;k++)for(let j=0;j<8;j++) {
      const u=k/8,v=j/8
      skin.quad(face(u,v),face(u+.125,v),face(u+.125,v+.125),face(u,v+.125),j>6?'#e9e4ce':'#fffbed')
    }
    for (const u of [0,1]) {
      for(let k=0;k<6;k++) {
        const v=k/6,w=(k+1)/6
        frame.rod(face(u,v,.06),face(u,w,.06),.102,iron)
        frame.rod(face(u,v,-.53),face(u,w,-.53),.085,iron)
        frame.rod(face(u,v,-.53),face(u,w,.06),.041,iron)
        frame.rod(face(u,v),face(u,v,-.53),.047,white)
      }
      const support=face(u,1)
      frame.box([support[0],support[1]*.5,support[2]],[.25,support[1],.25],cement)
      frame.rod(face(u,.95,-.92),face(u,.55,-.5),.09,iron)
      frame.rod(face(u,1),face(u,.82,-1.33),.078,white)
    }
    for(const h of [-.55,.04,1.06])frame.rod(face(0,0,h),face(1,0,h),.067,iron)
    for(let i=0;i<10;i++){
      const u=i/10
      frame.rod(face(u,0,-.55),face(u+.1,0,.04),.033,white)
      frame.rod(face(u,0,.02),face(u,0,1.075),.03,white)
    }
  }
}

export function stands(){
  const g=new T.Group(), base=new Parts(), rails=new Parts(), seats=new Parts()
  const membrane=new Parts(), frame=new Parts()
  const active=new Map<Block,T.Mesh>(), hits:T.Mesh[]=[]
  for(const b of blocks) {
    addBay(b,base,rails,seats)
    canopy(b,membrane,frame)
    const upper=stepAt(b,b.side.rows)
    const plane=new T.Mesh(new T.PlaneGeometry(b.width,Math.hypot(upper.depth,upper.level-front)+.5),
      new T.MeshBasicMaterial({color:'#ff8236',side:T.DoubleSide,transparent:true,depthWrite:false,opacity:.45}))
    plane.position.set(...surface(b,.5,upper.depth/2+.16,(upper.level+front)/2+.99))
    plane.rotation.order='YXZ'
    plane.rotation.y=Math.atan2(-b.nx,-b.nz)
    plane.rotation.x=-Math.atan2(upper.depth,upper.level-front)
    plane.userData.block=b
    plane.visible=false
    g.add(plane)
    active.set(b,plane)
    hits.push(plane)
  }
  base.mount(g)
  rails.mount(g)
  seats.mount(g)
  // Several thousand individual shells share geometry. Their shadows appear on
  // the stairs but they do not participate in the slower overhead coverage test.
  for(const obj of g.children) if(obj instanceof T.InstancedMesh && obj.count>10000)obj.userData.chairs=true
  frame.mount(g)
  membrane.mount(g)
  return {g,active,hits}
}

function board(text:string, width:number, height:number,color:string,fg:string){
  const canvas=document.createElement('canvas')
  canvas.width=1024
  canvas.height=192
  const c=canvas.getContext('2d')!
  c.fillStyle=color
  c.fillRect(0,0,1024,192)
  c.font='bold 112px Arial'
  c.fillStyle=fg
  c.textAlign='center'
  c.textBaseline='middle'
  c.fillText(text,512,102,956)
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace
  return new T.Mesh(new T.PlaneGeometry(width,height),new T.MeshStandardMaterial({map,side:T.DoubleSide}))
}

export function boundary(){
  const site=new T.Group(), p=new Parts()
  // Open northern end: service buildings, exit onto the forecourt and LED screen.
  for(const sign of [-1,1]){
    p.box([sign*24,2.21,-65],[21,4.42,9],'#b8b5ab')
    p.box([sign*24,4.45,-65],[21.8,.32,9.8],'#d9d8d3')
    for(let k=-3;k<=3;k++)p.box([sign*24+2.7*k,2.06,-60.43],[1.96,2.86,.21],'#414944')
    p.box([sign*39,.72,-59],[2.4,1.48,12],'#929697')
    p.box([sign*38,1.9,-59],[.09,1.15,12],white)
    p.box([sign*37.7,1.68,-59],[.079,.13,12],iron)
    // Segmented field edge and ad panels, keeping the centre sight line clear.
    for(let k=-9;k<=9;k++){
      const z=k*5.54
      p.box([sign*37.13,.45,z],[.10,.91,5.45],k%3===0?'#26313b':k%3===1?'#f5f5ea':'#ebb30a')
    }
    for(let k=-5;k<=5;k++)p.box([k*5.25,.41,sign*57.3],[5.18,.83,.11],k%3?'#1b2226':'#f9bf00')
    // Two translucent team shelters on Bulnes.
    const z=sign*10
    p.box([-37.8,.14,z],[1.56,.28,8.26],cement)
    p.box([-37.75,.69,z],[.42,.12,7.9],'#eab920')
    for(let i=0;i<=6;i++)p.box([-38.42,1.06,z+(i-3)*1.17],[.12,.83,1.02],'#353636')
    p.box([-37.77,2.09,z],[1.72,.116,8.35],'#eeeeda')
    p.box([-38.57,1.11,z],[.15,2.15,8.35],'#8c989e')
    for(const k of [-1,0,1])p.rod([-36.99,.05,z+k*4],[-36.99,2.04,z+k*4],.028,white)
  }
  p.box([0,1.94,-65.2],[24,3.88,8.4],'#d6d1c5')
  for(const x of [-5.6,5.6])p.box([x,6.9,-64.2],[.4,6,.4],shade)
  p.box([0,9.4,-64.2],[12.6,5.55,.55],'#161817')
  const screen=board('QUILLOTA',12,5.03,'#141619','#ffd000')
  screen.position.set(0,9.4,-63.87)
  site.add(screen)
  // Press windows behind the central bays of Bulnes.
  for(const sign of [-1,1]) {
    const z=sign*12.4
    p.box([-53.3,9.65,z],[3.7,3.52,8.2],'#d9d9ce')
    p.box([-51.4,9.99,z],[.14,2.23,7.46],'#475762')
    p.box([-53.5,11.47,z],[4.43,.2,8.62],'#91928b')
  }
  p.mount(site)
  return site
}
