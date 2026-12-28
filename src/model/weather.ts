import * as T from 'three'
import { Parts } from './parts.ts'
import { daylight, type Clock } from '../sun.ts'

export function weather(scene:T.Scene, compact:boolean) {
  const sky=new T.Mesh(new T.SphereGeometry(850,48,32),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,uniforms:{dusk:{value:0},sunDirection:{value:new T.Vector3()}},
    vertexShader:`varying vec3 dir;
    void main(){dir=position;gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);}`,
    fragmentShader:`varying vec3 dir; uniform float dusk; uniform vec3 sunDirection;
    float hash(vec2 p){return fract(sin(dot(p,vec2(143.71,77.13)))*43758.5);}
    float noise(vec2 p){vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0)),f.x),mix(hash(i+vec2(0,1.)),hash(i+1.),f.x),f.y);}
    void main(){
      vec3 d=normalize(dir);
      float y=max(d.y,0.);
      vec2 uv=d.xz/(y+.07);
      float clouds=noise(uv*1.2)*.5+noise(uv*2.4)*.28+noise(uv*4.8)*.16+noise(uv*10.)*.06;
      vec3 base=mix(vec3(.89,.92,.98),vec3(.14,.46,.82),smoothstep(.0,.55,y));
      base=mix(base,vec3(1.),.76*smoothstep(.50,.82,clouds)*smoothstep(.035,.18,y));
      float alignment=max(dot(d,sunDirection),0.);
      base+=vec3(1.,.83,.59)*(.34*pow(alignment,12.)+1.8*pow(alignment,2600.));
      vec3 dark=mix(vec3(.13,.18,.29),vec3(.012,.025,.069),smoothstep(.0,.52,y));
      gl_FragColor=vec4(mix(base,dark,dusk),1.);
    }`
  }))
  const fog=new T.FogExp2('#ccdae2',.00285)
  scene.fog=fog
  const ambient=new T.HemisphereLight('#edfbff','#baae98',1.75)
  const sun=new T.DirectionalLight('#fff0ce',2.22)
  sun.castShadow=true
  sun.shadow.mapSize.setScalar(compact ? 1024:2048)
  Object.assign(sun.shadow.camera,{left:-95,right:95,top:96,bottom:-96,near:1,far:370})
  sun.shadow.normalBias=.046
  sun.shadow.bias=-.00020
  scene.add(sky,ambient,sun,sun.target)
  const towers=new Parts(), bulbs=new Parts()
  const flood:T.SpotLight[]=[]
  const structure=new T.Group()
  // The four active beams stand in for the floodlight racks on the canopy.
  for(const sign of [-1,1]) {
    for (let k=0;k<=46;k++){
      const z=k*2.26-52
      const x=sign*38.86
      const a:T.Vector3Tuple=[x,19.52,z]
      towers.rod(a,[x-sign*.3,19.8,z],.235,'#545854')
      bulbs.rod([x-sign*.31,19.79,z],[x-sign*.36,19.75,z],.21,'#ecf1f0')
      towers.box([x,19.16,z],[.118,.87,.118],'#98a0a5')
    }
    for(const end of [-1,1]){
      const light=new T.SpotLight(0xe8f2ff,0,175,.98,.88,1.57)
      light.position.set(sign*37.9,19.35,end*32)
      light.target.position.set(-sign*8,0,end*21)
      light.castShadow=sign*end>0
      light.shadow.mapSize.setScalar(compact?512:1024)
      light.shadow.normalBias=.058
      light.shadow.bias=-.00019
      light.shadow.intensity=.67
      light.shadow.camera.near=2.2
      scene.add(light,light.target)
      flood.push(light)
    }
  }
  for(let i=0;i<19;i++) {
    const t=i/18
    const x=-39+78*t
    const z=68.12-Math.max(0,Math.abs(x)-21)*.9
    towers.box([x,19.14,z],[.105,.72,.105],'#8f9a9e')
    bulbs.box([x,19.62,z],[.5,.35,.33],'#ddecee')
  }
  towers.mount(structure)
  bulbs.mount(structure,false)
  const lenses=structure.children.at(-1) as T.InstancedMesh<T.BufferGeometry,T.MeshStandardMaterial>
  lenses.material.emissive.set('#daeeff')
  scene.add(structure)
  const skyColor=new T.Color('#edfbff'), ground=new T.Color('#baae98')
  function setTime(clock:Clock|null,night:boolean) {
    const reading=clock?daylight(clock):undefined
    const power=reading?reading.power:Number(night)
    const altitude=reading?reading.altitude:night?-20:45
    const skyDark=1-T.MathUtils.smoothstep(altitude,-7,12)
    ambient.intensity=T.MathUtils.lerp(1.82,.84,skyDark)
    ambient.color.copy(skyColor).lerp(new T.Color('#adbfed'),skyDark)
    ambient.groundColor.copy(ground).lerp(new T.Color('#5e6372'),skyDark)
    const dir=reading?new T.Vector3(...reading.direction):new T.Vector3(-56,108,-34).normalize()
    sun.position.copy(dir).multiplyScalar(185)
    sun.visible=altitude>0
    sun.intensity=2.45*Math.sqrt(Math.max(0,dir.y))
    sun.color.set(altitude<14?'#ffbd87':'#fff1d6')
    sky.material.uniforms.sunDirection.value.copy(dir)
    sky.material.uniforms.dusk.value=skyDark
    fog.color.set('#c6d9ed').lerp(new T.Color('#1d2840'),skyDark)
    fog.density=.00235+skyDark*.00186
    lenses.material.emissiveIntensity=power*4.1
    for(const lamp of flood){
      lamp.visible=power>.001
      lamp.intensity=(lamp.castShadow?1450:1270)*power
    }
    return reading
  }
  return {setTime,structure}
}
