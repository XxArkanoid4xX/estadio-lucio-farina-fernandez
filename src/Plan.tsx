import { useState } from 'react'
import { ArrowRight, Check, ChevronLeft, Search, X, Eye, BookmarkPlus, BookmarkCheck, ChevronDown } from 'lucide-react'
import { blocks, sides, seatsIn, locality, searchSeat, perspective, type Seat, type Block } from './locations.ts'

interface PlanProps {
  block: Block|null
  seat: Seat|null
  focus: (b:Block|null) => void
  choose: (s:Seat) => void
  visit: (s:Seat) => void
  close: ()=>void
  toggle: (s:Seat)=>void
  saved: Seat[]
  working: boolean
}
export function Plan({block,seat,focus,choose,visit,close,toggle,saved,working}:PlanProps) {
  const [q,setQ]=useState('')
  const [error,setError]=useState(false)
  const [row,setRow]=useState<number|null>(null)
  const match=seat?.block===block?seat:null
  const selected=row??match?.row
  const pinned=saved.some(s=>s.code===match?.code)
  function changeBlock(next: Block|null) {
    setRow(null)
    setError(false)
    setQ('')
    focus(next)
  }

  function search(e: React.FormEvent) {
    e.preventDefault()
    const result=searchSeat(q)
    setError(!result)
    if(!result)return
    setQ(result.code)
    setRow(result.row)
    choose(result)
  }
  return <section aria-label="Plano de asientos" className="panel plan">
    <div className="heading"><h2>Elige tu asiento</h2><button aria-label="Cerrar plano" onClick={close}><X/></button></div>
    <form role="search" onSubmit={search}>
      <Search size={17}/>
      <input autoComplete="off" aria-label="Código de localidad" placeholder="Buscar por código · P3-F08-A12" value={q}
        onChange={e=>{setQ(e.target.value);setError(false)}} maxLength={36}/>
      <button title="Buscar asiento" aria-label="Buscar asiento"><ArrowRight size={18}/></button>
    </form>
    {error&&<p role="alert">Revisa el sector, la fila y el asiento. Prueba con P3-F08-A12.</p>}
    <div className="diagram">
      {[sides[1],sides[0],sides[2]].map(side=>
        <div className={'stand '+side.key} key={side.key}>
          <button aria-pressed={block?.side===side} onClick={()=>changeBlock(blocks.find(b=>b.side===side && b.index===2)!)}>
            {side.name} <span>· {side.street}</span>
          </button>
          <div>{blocks.filter(b=>b.side===side).sort((a,b)=>a.index-b.index).map(b=><button key={b.code}
            aria-label={side.name+' · '+b.label+' '+b.code} aria-pressed={b===block} onClick={()=>changeBlock(b)}>
            {b.code}{b===block&&match&&<span className="loc-dot" style={{left:block.side.key==='A'?'50%':(block.side.key==='P'?1-match.number/(seatsIn(block,match.row)+1):match.number/(seatsIn(block,match.row)+1))*100+'%',bottom:0}}/>}
          </button>)}</div>
        </div>)}
      <div className="field" aria-label="Cancha · Poniente a la izquierda"><span/><i/><span/></div>
    </div>
    {block ? <>
      <button className="prev" onClick={()=>changeBlock(null)}><ChevronLeft size={17}/> Todas las tribunas</button>
      <div className="inputs">
        <label>Sector<select aria-label="Sector" value={block.code} onChange={e=>changeBlock(blocks.find(b=>b.code===e.target.value)!)}>
          {sides.map(side=><optgroup key={side.key} label={side.name}>{blocks.filter(b=>b.side===side).sort((a,b)=>a.index-b.index).map(b=>
            <option key={b.code} value={b.code}>{b.code} · {b.label}</option>)}</optgroup>)}
        </select><ChevronDown size={16}/></label>
        <label>Fila<select aria-label="Fila" value={selected??''} onChange={e=>{setRow(Number(e.target.value));setQ('');setError(false);if(match)focus(block)}}>
          <option disabled value="">Elegir</option>
          {Array.from({length:block.side.rows},(_,i)=><option value={i+1} key={i}>{i+1}</option>)}
        </select><ChevronDown size={16}/></label>
      </div>
      {selected&&<div className="numbers">
        <b>Asiento</b>
        <div>{Array.from({length:seatsIn(block,selected)},(_,i)=>{
          const spot=locality(block,selected,i+1)
          return <button key={spot.code} title={spot.code} aria-label={'Asiento '+(i+1)} aria-pressed={spot.code===match?.code}
            onClick={()=>{choose(spot);setQ(spot.code);setError(false)}}>{i+1}</button>
        })}</div>
      </div>}
      {match&&selected===match.row&&<div className="picked">
        <div className="chosen"><strong>{match.code}</strong><span>Ojos a {perspective(match).eye[1].toFixed(2).replace('.',',')} m sobre el campo</span></div>
        <div className="row-actions">
          <button className="primary" disabled={!working} onClick={()=>visit(match)}><Eye/>Ver desde mi asiento</button>
          <button className="outline" aria-pressed={pinned} title={pinned?'Quitar de comparación':'Guardar para comparar'}
            aria-label={pinned?'Quitar de comparación':'Guardar para comparar'} onClick={()=>toggle(match)}>{pinned?<BookmarkCheck/>:<BookmarkPlus/>}</button>
        </div>
      </div>}
    </> : <div className="instructions">
      <h3>Selecciona una tribuna en el plano</h3>
      <p>Elige un sector, la fila y el número para ver la cancha desde tu ubicación.</p>
      <div><Check size={16}/> El fondo norte queda abierto</div>
    </div>}
    <small>Localidades y numeración referenciales. La simulación considera los obstáculos del modelo.</small>
  </section>
}

export function Compare({saved,seat,toggle,choose,close,add,working}:Pick<PlanProps,'seat'|'saved'|'toggle'|'close'|'working'> & {choose:(s:Seat)=>void,add:()=>void}) {
  return <section aria-label="Comparador de asientos" className="panel compare">
    <div className="heading"><h2>Compara vistas</h2><button onClick={close} aria-label="Cerrar comparador"><X/></button></div>
    <p>Guarda dos localidades y alterna entre ellas para comparar el ángulo y la distancia a la cancha.</p>
    {saved.map((s,i)=><div className="comparison" key={s.code}>
      <button className="remove" aria-label={'Quitar '+s.code} onClick={()=>toggle(s)}><X size={18}/></button>
      <h3>{i?'B':'A'} · {s.block.side.name}</h3>
      <b>{s.code}</b>
      <p>{perspective(s).distance.toFixed(1).replace('.',',')} m al campo · Altura {perspective(s).eye[1].toFixed(2).replace('.',',')} m</p>
      <button className="outline" aria-pressed={seat?.code===s.code} disabled={!working} onClick={()=>choose(s)}><Eye size={18}/>Ver perspectiva {s.code}</button>
    </div>)}
    <button className="primary" onClick={add}>{saved.length===2?'Cambiar ubicación':'Elegir otra ubicación'}<ArrowRight/></button>
    <small>Al guardar una tercera localidad se reemplaza la más antigua.</small>
  </section>
}
