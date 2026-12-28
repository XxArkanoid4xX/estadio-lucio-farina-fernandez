import { CalendarDays, ChevronDown, SunMedium, Clock3 } from 'lucide-react'
import { daylight, nowInQuillota, type Clock } from './sun.ts'
import { useMemo } from 'react'
import type { Seat } from './locations.ts'

interface LightingProps {
  clock: Clock|null
  change: (value:Clock|null)=>void
  seat: Seat|null
  exposure:string
}
export function Lighting({clock,change,seat,exposure}:LightingProps) {
  const light=useMemo(()=>clock?daylight(clock):null,[clock])
  return <details className="clock glass" name="pop">
    <summary><CalendarDays size={18}/>{clock?clock.time+' · Quillota':'Luz del partido'}<ChevronDown size={16}/></summary>
    <div className="dropdown">
      <label className="check"><input type="checkbox" checked={!!clock} onChange={e=>change(e.target.checked?nowInQuillota():null)}/> Simular fecha y hora</label>
      {clock&&light ? <>
        <div className="dates">
          <label>Fecha<input type="date" min="1900-01-01" max="2100-12-31" value={clock.date} onChange={e=>{
            if(e.target.value&&e.target.validity.valid)change({...clock,date:e.target.value})
          }}/></label>
          <label>Hora local<input type="time" value={clock.time} onChange={e=>{if(e.target.value)change({...clock,time:e.target.value})}}/></label>
        </div>
        <button onClick={()=>change(nowInQuillota())} className="now"><Clock3 size={14}/> Usar hora actual</button>
        <p>Quillota · UTC{light.offset}<br/>Altura {light.altitude.toFixed(1)}° · Azimut {light.azimuth.toFixed(1)}°</p>
        <output>{seat?seat.code+' · '+exposure:'Elige una localidad para ver su exposición.'}</output>
      </>:<p>Elige el horario del partido para ver cómo inciden el sol y la sombra sobre tu localidad.</p>}
      <small><SunMedium size={15}/>Estimación a partir de la geometría 3D.</small>
    </div>
  </details>
}
