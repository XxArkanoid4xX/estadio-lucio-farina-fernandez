import * as T from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { blockView, perspective, type Block } from '../locations.ts'
import { pitch } from '../model/pitch.ts'
import { stands, boundary } from '../model/stands.ts'
import { weather } from '../model/weather.ts'
import { surroundings } from '../model/neighborhood.ts'
import type { Actions, State, Engine } from './types.ts'

function orbital(state: State, aspect:number) {
  const portrait = Math.max(1,Math.min(2.25,1.39/aspect))
  const center = new T.Vector3(0,2,0)
  const b = state.focus
  if (state.view==='Tribuna' && b){
    const frame=blockView(b,portrait)
    return {target:new T.Vector3(...frame.target),from:new T.Vector3(...frame.origin)}
  }
  switch(state.view){
    case 'Aérea': return {target:center, from:new T.Vector3(-.11,166*Math.max(1,1.52/aspect),0)}
    case 'Cancha':return {target:new T.Vector3(7,3,11),from:new T.Vector3(-6,1.72,-49)}
    case 'Exterior':return {target:new T.Vector3(-48,7,-7),from:new T.Vector3(-74,8,24)}
    default:return {target:center,from:new T.Vector3(-68,65,-117).multiplyScalar(1.03+(portrait-1)*.44)}
  }
}
export function openScene(canvas:HTMLCanvasElement, state0:State, events:Actions): Engine {
  const compact=canvas.clientWidth<700||matchMedia('(pointer: coarse)').matches
  const renderer = new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'})
  renderer.setPixelRatio(Math.min(devicePixelRatio,compact?1.3:1.72))
  renderer.shadowMap.enabled=true
  renderer.shadowMap.type=T.PCFSoftShadowMap
  renderer.shadowMap.autoUpdate=false
  renderer.shadowMap.needsUpdate=true
  const scene=new T.Scene()
  const field=pitch(), steps=stands(), site=surroundings(), fence=boundary()
  const lights=weather(scene,compact)
  scene.add(field,steps.g,site,fence)
  scene.updateMatrixWorld(true)
  const physical:T.Mesh[]=[]
  for(const node of [steps.g,site,fence,lights.structure]){
    node.traverse(item=>{
      if (item instanceof T.Mesh && item.castShadow && !item.userData.chairs) physical.push(item)
    })
  }
  const marker=new T.Mesh(new T.OctahedronGeometry(.38),new T.MeshBasicMaterial({color:'#ff392e'}))
  scene.add(marker)
  const camera=new T.PerspectiveCamera(41,1,.17,1300)
  const controls=new OrbitControls(camera,canvas)
  controls.enableDamping=false
  controls.minDistance=3
  controls.maxDistance=285
  controls.maxPolarAngle=Math.PI/2-.015
  controls.enablePan=true
  controls.maxTargetRadius=98
  controls.minPolarAngle=.0001
  controls.zoomToCursor=false
  const ray=new T.Raycaster()
  let current=state0, timer=0, disposed=false, flight:(null|((stamp:number)=>boolean))=null
  let yaw=0,tilt=0
  let light=lights.setTime(current.clock,current.night)
  function exposure() {
    if (!light || !current.seat) return ''
    if(light.altitude<=0) return 'Sol bajo el horizonte'
    const {eye,yaw}=perspective(current.seat)
    const toward=new T.Vector3(...light.direction)
    const across=new T.Vector3(Math.cos(yaw),0,-Math.sin(yaw))
    let count=0
    for (const [width,rise] of [[0,0],[-.17,0],[.17,0],[.1,.17],[-.1,-.16]]){
      const origin=new T.Vector3(...eye).addScaledVector(across,width)
      origin.y+=rise
      ray.set(origin,toward)
      ray.near=.06
      ray.far=350
      if(ray.intersectObjects(physical,false).length===0)count++
    }
    if (!count) return 'Sombra del recinto'
    const lateral=toward.dot(across)
    const forward=-toward.x*Math.sin(yaw)-toward.z*Math.cos(yaw)
    const side=light.altitude>78?'desde arriba':Math.abs(forward)>Math.abs(lateral)
      ? forward>0?'de frente':'por detrás' : lateral>0?'por la derecha':'por la izquierda'
    return (count===5?'Sol directo ':'Sol parcial ')+side
  }
  function draw(time:number){
    timer=0
    if(disposed) return
    if(flight){
      if(!flight(time)) flight=null
      else invalidate()
    }
    renderer.render(scene,camera)
  }
  function invalidate(){ if(!disposed&&!timer) timer=requestAnimationFrame(draw) }
  controls.addEventListener('change',invalidate)
  function onSeat(){return current.view==='Asiento' && current.seat!==null}
  function look(){
    if(!current.seat)return
    const pose=perspective(current.seat)
    camera.position.set(...pose.eye)
    camera.rotation.set(pose.tilt+tilt,pose.yaw+yaw,0,'YXZ')
  }
  function seatedFov(aspect:number) {
    return T.MathUtils.clamp(61/Math.min(1,aspect),61,88)
  }
  function go(snap=false){
    yaw=0
    tilt=0
    const from=camera.position.clone(),rotation=camera.quaternion.clone(),startFov=camera.fov
    const seated=onSeat()
    const {target,from:pos}=orbital(current,camera.aspect)
    controls.enabled=false
    controls.target.copy(target)
    camera.fov=seated?seatedFov(camera.aspect):camera.aspect<.84?56:41
    if(seated) look()
    else { camera.position.copy(pos);camera.lookAt(target) }
    const to=camera.position.clone(),dest=camera.quaternion.clone(),finalFov=camera.fov
    const started=performance.now()
    const duration=snap||matchMedia('(prefers-reduced-motion: reduce)').matches?0:640
    const arc=seated?0:Math.min(22,from.distanceTo(to)*.22)
    flight=time=>{
      const t=duration?T.MathUtils.smootherstep(time-started,0,duration):1
      // Raise the orbital path to clear the roof when returning to overview.
      camera.position.lerpVectors(from,to,t)
      camera.position.y+=Math.sin(t*Math.PI)*arc
      camera.quaternion.slerpQuaternions(rotation,dest,t)
      camera.fov=T.MathUtils.lerp(startFov,finalFov,t)
      camera.updateProjectionMatrix()
      if(t>=1) {
        controls.enabled=!seated
        if(!seated)controls.update()
      }
      return t<1
    }
    if(!duration){flight(started);flight=null}
    invalidate()
  }
  function update(next:State) {
    const before=current
    current=next
    if(before.clock!==current.clock || before.night!==current.night){
      light=lights.setTime(current.clock,current.night)
      renderer.shadowMap.needsUpdate=true
    }
    if(before.clock!==current.clock || before.seat!==current.seat)events.exposure(exposure())
    for(const [block,plane] of steps.active)plane.visible=current.focus===block && current.view==='Tribuna'
    marker.visible=!!current.seat&&!onSeat()&&(!current.focus||current.seat.block===current.focus)
    if (current.seat)marker.position.set(current.seat.x,current.seat.y+1.24,current.seat.z)
    if(current.revision!==before.revision)go()
    invalidate()
  }
  let prevAspect=0
  const resize=new ResizeObserver(()=>{
    const w=canvas.clientWidth,h=canvas.clientHeight
    if(!w||!h)return
    renderer.setSize(w,h,false)
    const nextAspect=w/h
    if(onSeat() && prevAspect) {
      // Preserve the eye and zoom when the plan closes or the phone turns.
      const factor=camera.fov/seatedFov(prevAspect)
      camera.fov=T.MathUtils.clamp(seatedFov(nextAspect)*factor,24,100)
      if(flight) {
        flight=null
        look()
        camera.fov=seatedFov(nextAspect)
      }
    }
    camera.aspect=nextAspect
    camera.updateProjectionMatrix()
    if(!prevAspect || (!onSeat() && Math.abs(prevAspect-camera.aspect)>.25))go(true)
    prevAspect=w/h
    invalidate()
  })
  resize.observe(canvas)
  function zoom(factor:number){
    if(flight)return
    if(onSeat()){
      camera.fov=T.MathUtils.clamp(camera.fov*factor,24,100)
      camera.updateProjectionMatrix()
    } else {
      const offset=camera.position.clone().sub(controls.target)
      offset.setLength(T.MathUtils.clamp(offset.length()*factor,controls.minDistance,controls.maxDistance))
      camera.position.copy(controls.target).add(offset)
      controls.update()
    }
    invalidate()
  }
  function rotate(dx:number,dy:number){
    if(onSeat()){
      yaw=T.MathUtils.clamp(yaw-dx*.005,-1.48,1.48)
      tilt=T.MathUtils.clamp(tilt-dy*.005,-.85,.95)
      look()
    } else {
      const polar=new T.Spherical().setFromVector3(camera.position.clone().sub(controls.target))
      polar.theta-=dx*.007
      polar.phi=T.MathUtils.clamp(polar.phi-dy*.006,.01,1.55)
      camera.position.setFromSpherical(polar).add(controls.target)
      controls.update()
    }
    invalidate()
  }
  const points =new Map<number,T.Vector2>()
  let pick:T.Vector2|null=null
  function down(e:PointerEvent) {
    if(flight)return
    if(!onSeat()){
      pick=e.isPrimary&&e.button===0?new T.Vector2(e.clientX,e.clientY):null
      return
    }
    canvas.setPointerCapture(e.pointerId)
    points.set(e.pointerId,new T.Vector2(e.clientX,e.clientY))
  }
  function move(e:PointerEvent){
    const prev=points.get(e.pointerId)
    if(!prev||!onSeat()||flight)return
    const next=new T.Vector2(e.clientX,e.clientY)
    if(points.size===1) rotate(next.x-prev.x,next.y-prev.y)
    if(points.size===2){
      const other=Array.from(points.values()).find(p=>p!==prev)!
      if(next.distanceTo(other)>8)zoom(prev.distanceTo(other)/next.distanceTo(other))
    }
    points.set(e.pointerId,next)
  }
  function up(e:PointerEvent){
    points.delete(e.pointerId)
    const start=pick
    pick=null
    if(!start||onSeat()||flight||start.distanceTo(new T.Vector2(e.clientX,e.clientY))>5)return
    const rect=canvas.getBoundingClientRect()
    ray.near=.05
    ray.far=350
    ray.setFromCamera(new T.Vector2((e.clientX-rect.left)*2/rect.width-1,1-(e.clientY-rect.top)*2/rect.height),camera)
    const hit=ray.intersectObjects(steps.hits,false)[0]
    if(hit)events.block(hit.object.userData.block as Block)
  }
  function cancel(e:PointerEvent){points.delete(e.pointerId);pick=null}
  function wheel(e:WheelEvent){
    if(!onSeat())return
    e.preventDefault()
    zoom(Math.exp(T.MathUtils.clamp(e.deltaY*.0017,-.26,.26)))
  }
  function key(e:KeyboardEvent){
    const arrows: Record<string,[number,number]> = {ArrowLeft:[-15,0],ArrowRight:[15,0],ArrowUp:[0,-15],ArrowDown:[0,15]}
    if(e.key in arrows)rotate(...arrows[e.key])
    else if(e.key==='+'||e.key==='-')zoom(e.key==='+'?.85:1.18)
    else if(e.key==='Home')go()
    else return
    e.preventDefault()
  }
  function lost(e:Event){e.preventDefault();events.failed()}
  const signal=new AbortController()
  canvas.addEventListener('pointerdown',down,{signal:signal.signal})
  canvas.addEventListener('pointermove',move,{signal:signal.signal})
  canvas.addEventListener('pointerup',up,{signal:signal.signal})
  canvas.addEventListener('pointercancel',cancel,{signal:signal.signal})
  canvas.addEventListener('lostpointercapture',cancel,{signal:signal.signal})
  canvas.addEventListener('wheel',wheel,{passive:false,signal:signal.signal})
  canvas.addEventListener('keydown',key,{signal:signal.signal})
  canvas.addEventListener('webglcontextlost',lost,{signal:signal.signal})
  const initial=state0.seat
  if (initial)events.exposure(exposure())
  update(state0)
  return {update,zoom,dispose(){
    disposed=true
    cancelAnimationFrame(timer)
    resize.disconnect()
    controls.dispose()
    signal.abort()
    const resources=new Set<T.Material|T.BufferGeometry|T.Texture>()
    scene.traverse(item=>{
      if(item instanceof T.Mesh||item instanceof T.LineSegments){
        resources.add(item.geometry)
        const mats=Array.isArray(item.material)?item.material:[item.material]
        for(const mat of mats) {
          resources.add(mat)
          if(mat.map)resources.add(mat.map)
        }
        if(item instanceof T.InstancedMesh)item.dispose()
      }
      if(item instanceof T.DirectionalLight || item instanceof T.SpotLight)item.shadow.dispose()
    })
    resources.forEach(item=>item.dispose())
    renderer.dispose()
  }}
}
