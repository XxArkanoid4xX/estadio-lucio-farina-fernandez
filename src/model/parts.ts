import { BoxGeometry, BufferGeometry, DoubleSide, Float32BufferAttribute, Mesh, Color, CylinderGeometry, InstancedMesh, Matrix4, MeshStandardMaterial, Quaternion, Vector3, type Group } from 'three'
import type { Point } from '../locations.ts'

type Element = [Matrix4, string]
const up = new Vector3(0,1,0)

export class Parts {
  boxes: Element[] = []
  bars: Element[] = []

  box(pos: Point, size: Point, color: string, yaw = 0, tilt = 0) {
    const m = new Matrix4().makeRotationY(yaw).multiply(new Matrix4().makeRotationX(tilt))
    this.boxes.push([m.scale(new Vector3(...size)).setPosition(...pos),color])
  }

  rod(a: Point,b: Point, radius: number, color: string) {
    const begin = new Vector3(...a)
    const delta = new Vector3(...b).sub(begin)
    const scale = new Vector3(radius,delta.length(),radius)
    const turn = new Quaternion().setFromUnitVectors(up,delta.normalize())
    this.bars.push([new Matrix4().compose(begin.lerp(new Vector3(...b),.5), turn, scale),color])
  }

  surfaces: number[] = []
  tones: number[] = []
  quad(a: Point,b: Point,c: Point,d: Point, color: string) {
    const tone = new Color(color)
    for (const pt of [a,b,c,a,c,d]) {
      this.surfaces.push(...pt)
      this.tones.push(tone.r,tone.g,tone.b)
    }
  }
  mount(group: Group, shadows = true) {
    if(this.surfaces.length) {
      const geometry = new BufferGeometry()
      geometry.setAttribute('position',new Float32BufferAttribute(this.surfaces,3))
      geometry.setAttribute('color',new Float32BufferAttribute(this.tones,3))
      geometry.computeVertexNormals()
      const surface = new Mesh(geometry,new MeshStandardMaterial({side:DoubleSide,vertexColors:true,roughness:.82}))
      surface.castShadow=shadows
      surface.receiveShadow=true
      group.add(surface)
    }
    for (const list of [this.boxes,this.bars]) {
      if (!list.length) continue
      const geometry = list === this.boxes ? new BoxGeometry() : new CylinderGeometry(1,1,1,6)
      const mesh = new InstancedMesh(geometry, new MeshStandardMaterial({roughness:.85}), list.length)
      list.forEach(([mat,color],i) => {
        mesh.setMatrixAt(i,mat)
        mesh.setColorAt(i,new Color(color))
      })
      mesh.castShadow = shadows
      mesh.receiveShadow = true
      group.add(mesh)
    }
  }
}
export function randomSeries(seed: number) {
  let n = seed
  return () => {
    n = (Math.imul(n,1664525)+1013904223) >>> 0
    return n/4294967296
  }
}
