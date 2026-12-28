import test from 'node:test'
import assert from 'node:assert/strict'
import { Vector3, Euler } from 'three'
import {blocks, locality, searchSeat, perspective, stepAt, addSeat, seatsIn, sides, surface, tread, rise} from '../src/locations.ts'

test('cada código corresponde a una cámara única que apunta al centro desde su grada',()=>{
  const codes=new Set<string>(),eyes=new Set<string>()
  for (const b of blocks) for(let f=1;f<=b.side.rows;f++) {
    for(let n=1;n<=seatsIn(b,f);n++) {
      const seat=locality(b,f,n)
      const {eye,yaw,tilt,distance}=perspective(seat)
      assert.deepEqual(searchSeat(seat.code),seat)
      assert.ok(!codes.has(seat.code))
      assert.ok(!eyes.has(eye.join()))
      codes.add(seat.code)
      eyes.add(eye.join())
      assert.ok(Math.abs(eye[1]-stepAt(b,f).level-1.16)<.0001)
      const forward=new Vector3(0,0,-1).applyEuler(new Euler(tilt,yaw,0,'YXZ'))
      const target=new Vector3(0,.2,0).sub(new Vector3(...eye)).normalize()
      assert.ok(target.angleTo(forward)<1e-6)
      assert.ok(distance>4)
      if(n>1) {
        const neighbour=locality(b,f,n-1)
        assert.ok(Math.hypot(neighbour.x-seat.x,neighbour.z-seat.z)>.47)
      }
    }
  }
  assert.equal(codes.size,7684)
})
test('las esquinas permanecen conectadas entre Arauco y las tribunas laterales',()=>{
  assert.equal(sides.length,3)
  assert.equal(blocks.length,18)
  assert.ok(blocks.every(b=>b.side.key!=='A'||b.nz>0))
  for(let i=1;i<blocks.length;i++)for(const d of [0,6,15]){
    const a=surface(blocks[i-1],1,d,0),b=surface(blocks[i],0,d,0)
    assert.ok(Math.hypot(a[0]-b[0],a[2]-b[2])<1e-8)
  }
})
test('la altura aumenta por fila y el rumbo cambia al cruzar de banda',()=>{
  for(const b of blocks){
    const first=perspective(locality(b,1,6)),second=perspective(locality(b,2,6))
    assert.ok(Math.abs(second.eye[1]-first.eye[1]-rise)<1e-6)
    assert.ok(Math.hypot(second.eye[0]-first.eye[0],second.eye[2]-first.eye[2])>=tread-1e-6)
    assert.notEqual(first.yaw,perspective(locality(b,1,10)).yaw)
    assert.ok(second.distance>first.distance)
  }
  assert.ok(perspective(searchSeat('B2-F09-A16')!).yaw<0)
  assert.ok(perspective(searchSeat('P2-F09-A16')!).yaw>0)
  assert.ok(Math.abs(perspective(searchSeat('A3-F15-A36')!).yaw)<.15)
})
test('la búsqueda valida filas, sectores y las aberturas de acceso junto a las escaleras',()=>{
  assert.equal(searchSeat('p3 f8 a12')?.code,'P3-F08-A12')
  for(const value of ['P3-F01-A30','A2-F01-A21','P7-F08-A12','B2-F15-A01','N1-F01-A01','P1-F00-A00','A1-F05-A00','data'])assert.equal(searchSeat(value),undefined)
  assert.equal(searchSeat('P3-F06-A30')?.number,30)
  assert.throws(()=>locality(blocks[0],3,2.5))
})
test('el comparador conserva dos perspectivas distintas y reemplaza la más antigua',()=>{
  const [a,b,c]=['A3-F02-A13','P1-F04-A14','B5-F01-A03'].map(code=>searchSeat(code)!)
  assert.deepEqual(addSeat([a],a),[a])
  assert.deepEqual(addSeat([a,b],c),[b,c])
})
