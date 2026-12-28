import type { Block, Seat } from '../locations.ts'
import type { Clock } from '../sun.ts'

export const shots = ['General','Aérea','Cancha','Exterior','Tribuna','Asiento'] as const
export type View = (typeof shots)[number]
export interface State {
  view: View
  seat: Seat|null
  focus: Block|null
  clock: Clock|null
  night: boolean
  revision: number
}
export type Actions = {
  block: (b: Block)=>void
  failed: ()=>void
  exposure: (message: string)=>void
}
export interface Engine {
  update: (state: State)=>void
  zoom: (factor:number)=>void
  dispose: ()=>void
}
