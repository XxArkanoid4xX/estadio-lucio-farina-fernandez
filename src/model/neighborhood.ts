import * as T from 'three'
import { Parts, randomSeries } from './parts.ts'

function valley(rand:()=>number) {
  const group=new T.Group()
  for(let j=0;j<3;j++) {
    const grid=new T.PlaneGeometry(1,1,288,13)
    const pos=grid.attributes.position
    const color:number[]=[]
    for(let i=0;i<pos.count;i++){
      const t=(i%289)/288*Math.PI*2
      const h=Math.floor(i/289)/13
      const r=310+j*125+180*h
      const peak=37+j*22+18*Math.cos(5*t+j)+9*Math.sin(13*t-j)+4*Math.cos(38*t)+rand()*5
      pos.setXYZ(i,r*Math.cos(t),-4+h*peak+Math.sin(h*11+t*16)*3,r*Math.sin(t))
      const c=new T.Color(['#a79c72','#8c9586','#848ca0'][j])
        .lerp(new T.Color('#697350'),(1-h)*.88).multiplyScalar(.74+rand()*.32+.15*Math.cos(56*t+h))
      color.push(c.r,c.g,c.b)
    }
    grid.setAttribute('color',new T.Float32BufferAttribute(color,3))
    grid.computeVertexNormals()
    group.add(new T.Mesh(grid,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,flatShading:true})))
  }
  return group
}
export function surroundings() {
  const rand=randomSeries(108)
  const group=valley(rand)
  const town=new Parts(), street=new Parts(), walls=new Parts()
  const ground=new T.Mesh(new T.PlaneGeometry(910,910),new T.MeshStandardMaterial({color:'#b6a586'}))
  ground.rotation.x=-Math.PI/2
  ground.position.y=-.26
  ground.receiveShadow=true
  group.add(ground)
  // Urban frame in local stadium coordinates. The town grid recedes toward the valley.
  const line=(a:[number,number],b:[number,number],width:number,tone:string,level:number)=>{
    const x=b[0]-a[0], z=b[1]-a[1]
    street.box([(a[0]+b[0])/2,level-.0575,(a[1]+b[1])/2],[width,.115,Math.hypot(x,z)],tone,Math.atan2(x,z))
  }
  const asphalt='#696768', sidewalk='#c5b69f'
  street.box([0,-.152,-3],[124,.18,194],'#cac1ad')

  street.box([0,-.103,6],[74,.085,117],'#517358')
  street.box([0,-.073,-64],[78,.044,18],'#a8b1aa')
  for(const [x1,z1,x2,z2] of [[-66,-200,-66,184],[-66,63,-23,108],[-23,108,170,108],[89,-95,32,82],[32,82,6,142],[-200,-111,230,-111],[107,-190,107,220],[-179,-190,-179,210],[-201,150,205,150]]){
    line([x1,z1],[x2,z2],12.1,sidewalk,-.09)
    line([x1,z1],[x2,z2],8.4,asphalt,-.04)
  }
  for(let i=-19;i<=19;i++)street.box([-66,.002,i*7],[.11,.011,2.7],'#ddd3ad')
  for (let k=0;k<10;k++) {
    street.box([-70.1+k*.9,.002,-48],[.44,.012,2.8],'#e4e1cb')
    street.box([-1+k*.9,.002,108],[.48,.018,3.05],'#e4e1cb')
  }
  const swatches=['#c39978','#d6d1c3','#d3c1a0','#e2b388','#babcb6','#dcbba0','#beb9ad']
  const tin=['#966652','#946f65','#cac2b3','#72818a','#9e8e82','#a77560','#a6b3b7']
  const pick=(colors:string[])=>colors[Math.floor(rand()*colors.length)]
  function house(x:number,z:number){
    const w=7.1+rand()*4,d=7.4+rand()*3.6
    const h=rand()<.3?5.8:3.2
    const color=pick(tin)
    town.box([x,h/2-.09,z],[w,h,d],pick(swatches))
    for(const sg of [-1,1]){
      town.box([x,h+.29,z+d*.25*sg],[w+.4,.15,d*.52+.34],color,0,sg*.21)
      for(let k=-1;k<=1;k++) {
        town.box([x+sg*(w/2+.03),1.63,z+k*2.62],[.08,1.41,1.46],'#596875')
        town.box([x+k*2.69,h-1.58,z+sg*(d/2+.03)],[1.19,1.25,.08],'#616865')
      }
    }
  }
  for(let i=-14;i<=14;i++) for(let j=-14;j<=14;j++){
    const x=i*13,z=j*13
    if (Math.abs(z-108)<12||Math.abs(z+111)<11|| Math.abs(x+66)<11||Math.abs(x-107)<12||Math.abs(x+179)<10||Math.abs(z-150)<10)continue
    if (Math.abs(x)<61&&z>-110&&z<116)continue
    if (x>35&&x<125 && z<113 && z>-105 && x<74-z*.31)continue
    if (x<-61&&x>-125 && z>-59&&z<25)continue
    if (x<0&&x>-62&&z>-174&&z<-109)continue
    if(rand()<.957)house(x+rand()*2,z+rand()*2)
  }
  // Bulnes frontage and open space by the adjacent buildings.
  for(const z of [-37,3]){
    town.box([-101,3.05,z],[31,6.1,27],'#ded8c2')
    town.box([-101,6.24,z],[32,.4,28],'#bfbcb3')
    for(let k=-3;k<=3;k++)town.box([-85.4,3.6,z+k*3.2],[.18,3.4,2.7],'#758388')
  }
  street.box([-30,-.074,-145],[47,.07,30],'#a17654')
  const greens=['#445d32','#4f662a','#638643','#6e8044','#405b31','#87834b']
  const crowns:T.Matrix4[]=[], shades:T.Color[]=[]
  function tree(x:number,z:number,size:number) {
    const h=size*(4+rand()*4.8)
    town.box([x,h/2,z],[.38,h,.38],'#67513b')
    const leaf=new T.Color(pick(greens))
    for(let i=0;i<3;i++){
      const r=size*(2+rand())
      const t=new T.Matrix4().makeRotationY(i*2).scale(new T.Vector3(r,r*1.22,r))
      crowns.push(t.setPosition(x+Math.cos(i*2)*1.76,h+.3*i,z+Math.sin(i*2)*1.67))
      shades.push(leaf.clone().multiplyScalar(.82+rand()*.48))
    }
  }
  function palm(x:number,z:number) {
    const h=6+rand()*3
    walls.rod([x,0,z],[x+.52,h,z],.26,'#856042')
    for(let n=0;n<17;n++) {
      const t=n*2.399
      const tip=2.9+rand()*1.58, color=pick(greens)
      const v=(r:number,side:number):[number,number,number]=>[
        x+.52+r*Math.cos(t)+side*Math.sin(t), h+(1+n*.12)*Math.sin(Math.PI*r/(tip*1.58))-r*.53,
        z+r*Math.sin(t)-side*Math.cos(t)]
      walls.quad(v(0,0),v(tip*.55,-.49),v(tip,0),v(tip*.55,.46),color)
    }
  }
  // Northeast corner, open forecourt at Arauco, pedestrian edge of Pinto.
  for(let i=0;i<5;i++)palm(52+i*3.1,-46+i*3.5)
  for(const x of [-11,1,13])for(const z of [89,95])palm(x,z)
  for(let j=-7;j<=7;j++){
    const z=j*7.7
    if(j%3!==0)tree(-74,z,.96+rand()*.54)
    if(j<5 && j!==-5)tree(70-z*.30,z,.67+rand()*.54)
    if(Math.abs(j)>4)tree(-59,z,.44+rand()*.3)
    for(const sign of [-1,1]){
      if(j%3===0){
        const x=sign<0?-60:70-z*.31
        town.rod([x,0,z],[x,7.3,z],.083,'#717980')
        town.box([x,7.4,z],[.96,.14,.36],'#e5e6e3')
      }
      if(rand()<.33)continue
      const x=sign<0?-69:80-z*.32
      town.box([x,.44,z],[1.84,.98,4.34],pick(['#d4caba','#a64432','#465156','#76818c','#e0dfd9']),sign<0?0:-.31)
      town.box([x,1.1,z],[1.67,.58,2.81],'#5b6469',sign<0?0:-.31)
      town.box([x,1.445,z],[1.67,.113,2.07],'#ced2d1',sign<0?0:-.31)
    }
  }
  for(let i=-5;i<=5;i++)tree(i*6.7,-103+rand()*2,.9)
  for(let i=0;i<265;i++) {
    const x=(rand()-.5)*460,z=(rand()-.5)*475
    if(Math.abs(x)>87||Math.abs(z)>120)tree(x,z,.8+rand()*.6)
  }
  for (let j=-5;j<5;j++) {
    const x=j*7.5
    town.box([x,.01,-72],[.099,.018,7.5],'#f1f0ea')
    if(j%4){
      town.box([x+2.5,.5,-72],[1.8,.98,4.05],pick(['#c4bbb7','#696765','#4e536c']))
      town.box([x+2.5,1.07,-72],[1.6,.7,2.55],'#667985')
    }
  }
  const trees=new T.InstancedMesh(new T.DodecahedronGeometry(1,1),new T.MeshStandardMaterial({roughness:.95,flatShading:true}),crowns.length)
  crowns.forEach((m,i)=>{trees.setMatrixAt(i,m);trees.setColorAt(i,shades[i])})
  trees.castShadow=true
  trees.receiveShadow=true
  walls.mount(group)
  town.mount(group)
  street.mount(group,false)
  group.add(trees)
  return group
}
