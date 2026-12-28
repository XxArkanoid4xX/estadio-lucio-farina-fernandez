import * as T from 'three'
import { Parts, randomSeries } from './parts.ts'
import type { Point } from '../locations.ts'

function turf() {
  const canvas = document.createElement('canvas')
  canvas.width = 1024
  canvas.height = 1536
  const ctx = canvas.getContext('2d')!
  const pixels = ctx.createImageData(canvas.width, canvas.height)
  const rand = randomSeries(103)
  for(let y=0;y<canvas.height;y++) {
    const band = Math.floor((y - 48) / 90) % 2 === 0 ? 6 : -4
    for(let x=0;x<canvas.width;x++) {
      const i=4*(x+y*canvas.width)
      const v = band + (rand()-.5)*32 + 3*Math.sin(x*.1+y*.03) + 3*Math.cos(y*.06) + 2*Math.cos(x*.4)
      pixels.data[i]=44+v
      pixels.data[i+1]=127+v
      pixels.data[i+2]=66+v*.6
      pixels.data[i+3]=255
    }
  }
  ctx.putImageData(pixels,0,0)
  ctx.strokeStyle='#fffff2'
  ctx.lineWidth=2.35
  ctx.lineJoin='round'
  ctx.translate(512,768)
  ctx.scale(14,14)
  ctx.lineWidth=.156
  ctx.strokeRect(-34,-52.5,68,105)
  function line(x1:number,y1:number,x2:number,y2:number) {
    ctx.beginPath()
    ctx.moveTo(x1,y1)
    ctx.lineTo(x2,y2)
    ctx.stroke()
  }
  function curve(x:number,y:number,r:number,a=0,b=Math.PI*2) {
    ctx.beginPath()
    ctx.arc(x,y,r,a,b)
    ctx.stroke()
  }
  line(-34,0,34,0)
  curve(0,0,9.15)
  curve(0,0,.13)
  for(let end=0;end<2;end++){
    ctx.strokeRect(-20.16,-52.5,40.32,16.5)
    ctx.strokeRect(-9.16,-52.5,18.32,5.5)
    curve(0,-41.5,.1)
    const a = Math.asin(5.5/9.15)
    curve(0,-41.5,9.15,a,Math.PI-a)
    curve(-34,-52.5,1,0,Math.PI/2)
    curve(34,-52.5,1,Math.PI/2,Math.PI)
    ctx.rotate(Math.PI)
  }
  const tex=new T.CanvasTexture(canvas)
  tex.colorSpace=T.SRGBColorSpace
  tex.anisotropy=4
  const field=new T.Mesh(new T.PlaneGeometry(1024/14,1536/14),new T.MeshStandardMaterial({map:tex,roughness:1}))
  field.rotation.x=-Math.PI/2
  field.receiveShadow=true
  return field
}

export function pitch() {
  const g=new T.Group()
  const hardware=new Parts()
  const wire:Point[]=[]
  for(const side of [-1,1]){
    const z=side*52.5, back=z+side*2.05
    for(const x of [-3.66,3.66]){
      hardware.rod([x,0,z],[x,2.44,z],.063,'#ffffff')
      hardware.rod([x,0,back],[x,2.44,back],.026,'#dedede')
      hardware.rod([x,2.44,z],[x,2.44,back],.028,'#eeeeee')
      for(let i=0;i<=16;i++)wire.push([x,i*.15,z],[x,i*.15,back])
      const corner=Math.sign(x)*34
      hardware.rod([corner,0,z],[corner,1.58,z],.026,'#f3f0ec')
      hardware.box([corner+.16,1.45,z],[.33,.25,.024],'#ffc909')
    }
    hardware.rod([-3.66,2.44,z],[3.66,2.44,z],.064,'#fffefa')
    for(let i=0;i<=50;i++){
      const x=7.32*i/50-3.66
      wire.push([x,0,back],[x,2.44,back],[x,2.44,back],[x,2.44,z])
    }
    for(let i=0;i<=16;i++)wire.push([-3.66,i*.15,back],[3.66,i*.15,back])
  }
  const net = new T.BufferGeometry()
  net.setAttribute('position',new T.Float32BufferAttribute(wire.flat(),3))
  hardware.mount(g)
  g.add(turf(),new T.LineSegments(net,new T.LineBasicMaterial({color:'#fafcf5',transparent:true,opacity:.6})))
  return g
}
