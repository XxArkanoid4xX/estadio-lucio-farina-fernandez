import assert from 'node:assert/strict'
import test from 'node:test'
import { Scene, Raycaster, Vector3, SpotLight, DirectionalLight, Mesh } from 'three'
import { daylight } from '../src/sun.ts'
import { stands } from '../src/model/stands.ts'
import { weather } from '../src/model/weather.ts'
import { blocks, locality, perspective } from '../src/locations.ts'

test('hora civil chilena, altura del sol y giro relativo al eje de la cancha',()=>{
  const summer=daylight({date:'2026-12-21',time:'13:45'})
  const winter=daylight({date:'2026-06-21',time:'13:45'})
  const morning=daylight({date:'2026-12-21',time:'09:00'})
  const afternoon=daylight({date:'2026-12-21',time:'18:00'})
  assert.equal(summer.offset,'-03:00')
  assert.equal(winter.offset,'-04:00')
  assert.ok(summer.altitude>79 && winter.altitude<35)
  assert.ok(morning.azimuth<110&&afternoon.azimuth>250)
  assert.ok(morning.direction[0]>.6 && afternoon.direction[0]<-.6)
  assert.ok(Math.abs(Math.hypot(...summer.direction)-1)<1e-6)
  assert.equal(daylight({date:'2026-06-21',time:'23:30'}).power,1)
})
test('la membrana de los tres frentes da sombra en las filas interiores y deja el borde expuesto al sol rasante',()=>{
  const {g}=stands()
  g.updateMatrixWorld(true)
  const walls:Mesh[]=[]
  g.traverse(o=>{if(o instanceof Mesh&&o.castShadow&&!o.userData.chairs)walls.push(o)})
  function blocked(b:typeof blocks[number],row:number,dir:Vector3){
    const pos=perspective(locality(b,row,11)).eye
    return new Raycaster(new Vector3(...pos),dir.normalize(),.06,38).intersectObjects(walls,false).length>0
  }
  for (const b of blocks){
    assert.ok(blocked(b,8,new Vector3(0,1,0)),b.code)
    assert.equal(blocked(b,1,new Vector3(-b.nx,.5,-b.nz)),false,b.code)
  }
})
test('las torres y el sol proyectan sombras también en el perfil móvil',()=>{
  for(const mobile of [true,false]){
    const scene=new Scene()
    const lighting=weather(scene,mobile)
    const lamps=scene.children.filter(node=>node instanceof SpotLight)
    const sun=scene.children.find(node=>node instanceof DirectionalLight)
    assert.equal(lamps.length,4)
    assert.equal(lamps.filter(l=>l.castShadow).length,2)
    assert.ok(sun?.castShadow)
    lighting.setTime(null,true)
    assert.ok(lamps.every(l=>l.visible&&l.intensity>0&&l.position.x*l.target.position.x<0))
    assert.equal(sun.visible,false)
    lighting.setTime(null,false)
    assert.ok(sun.visible&&lamps.every(l=>!l.visible))
  }
})
