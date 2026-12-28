import { createRoot } from 'react-dom/client'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Armchair, ArrowLeft, ArrowRight, BookmarkCheck, BookmarkPlus, Box, Check, ChevronDown, CircleHelp, Flag, Fullscreen, GitCompareArrows, Map, MapPin, Minus, Moon, Mouse, Move3d, Plus, RotateCcw, Shirt, Sun, View as Focus, X, ZoomIn } from 'lucide-react'
import { addSeat, perspective, locality, seatsIn, type Seat, type Block } from './locations.ts'
import { Plan, Compare } from './Plan.tsx'
import { Lighting } from './Lighting.tsx'
import { shots, type Engine, type State, type View } from './view/types.ts'
import '@fontsource-variable/inter/wght.css'
import '@fontsource/barlow-condensed/latin-700.css'
import '@fontsource/barlow-condensed/latin-800.css'
import './style.css'

const initial: State={view:'General',revision:0,focus:null,seat:null,night:false,clock:null}
const cameras=[Box,Map,Flag,Move3d]
const cameraNames=['Vista general','Vista aérea','A nivel de cancha','Acceso exterior']
function App(){
  const canvas=useRef<HTMLCanvasElement>(null)
  const main=useRef<HTMLElement>(null)
  const engine=useRef<Engine|null>(null)
  const [state,update]=useState(initial)
  const [render,setRender]=useState<'loading'|'ready'|'error'>('loading')
  const [generation,retry]=useState(0)
  const [exposure,setExposure]=useState('')
  const [panel,panelTo]=useState<'map'|'compare'|null>(null)
  const [saved,setSaved]=useState<Seat[]>([])
  const [full,setFull]=useState(false)
  const info=useRef<HTMLDialogElement>(null)
  const {seat,view,focus,clock,night}=state
  const fromSeat=view==='Asiento'&&!!seat
  const pinned=saved.some(s=>s.code===seat?.code)
  const jump=useCallback((next:View,block:Block|null=null,place?:Seat|null)=>{
    update(s=>({...s,view:next,revision:s.revision+1,focus:block,seat:place===undefined?s.seat:place}))
    document.querySelectorAll<HTMLDetailsElement>('details[open]').forEach(el=>el.open=false)
  },[])
  const select=useCallback((block:Block|null)=>{
    panelTo('map')
    jump(block?'Tribuna':'Aérea',block,null)
  },[jump])
  function choose(s:Seat){
    jump('Tribuna',s.block,s)
  }
  function visit(s:Seat){
    panelTo(null)
    jump('Asiento',s.block,s)
  }
  function toggle(s:Seat){
    setSaved(previous=>previous.some(a=>a.code===s.code)?previous.filter(a=>a.code!==s.code):addSeat(previous,s))
  }
  function plan(){
    panelTo('map')
    jump(seat?'Tribuna':'Aérea',seat?.block??null)
  }
  function close(){
    panelTo(null)
    if(view==='Tribuna'||view==='Aérea')jump('General')
  }
  function compare(){
    panelTo('compare')
    if(innerWidth<=760 && fromSeat)jump('General')
  }
  useEffect(()=>{
    let canceled=false
    const element=canvas.current!
    import('./view/scene.ts').then(({openScene})=>{
      if(canceled)return
      engine.current=openScene(element,initial,{exposure:setExposure,failed:()=>setRender('error'),block:select})
      setRender('ready')
    }).catch(e=>{console.error(e);if(!canceled)setRender('error')})
    return ()=>{canceled=true;engine.current?.dispose();engine.current=null}
  },[generation,select])
  useEffect(()=>{if(render==='ready')engine.current?.update(state)},[state,render])
  useEffect(()=>{
    function outside(event:Event) {
      if(!(event.target instanceof Element) || !event.target.closest('details'))
        document.querySelectorAll('details[open]').forEach(elem=>elem.removeAttribute('open'))
    }
    function esc(e:KeyboardEvent){
      if(e.key!=='Escape'||info.current?.open)return
      if(document.querySelector('details[open]'))document.querySelectorAll('details[open]').forEach(elem=>elem.removeAttribute('open'))
      else if(full)setFull(false)
      else if(panel) close()
      else if(fromSeat)plan()
    }
    document.addEventListener('pointerdown',outside)
    document.addEventListener('keydown',esc)
    return ()=>{document.removeEventListener('pointerdown',outside);document.removeEventListener('keydown',esc)}
  })
  const ready=render==='ready'
  const currentShot=cameraNames[shots.indexOf(view)]||focus?.code||'Vista del asiento'
  const CameraIcon=cameras[shots.indexOf(view)]??Armchair
  const hero=!panel&&view==='General'
  const details=fromSeat&&seat
  return <div className={'app'+(full?' full':'')+(panel?' split':'')}>
    <header>
      <button className="brand" onClick={()=>{panelTo(null);jump('General')}} aria-label="Seat View · Inicio">
        <img src="/marca.svg" alt=""/> <span>SEAT<span>VIEW</span></span>
      </button>
      <nav aria-label="Navegación principal">
        <button aria-pressed={!panel&&!fromSeat} onClick={()=>{panelTo(null);jump('General')}}><Box/>Explorar 3D</button>
        <button aria-pressed={panel==='map'||!!fromSeat} onClick={plan}><Armchair/>Asientos</button>
        <button aria-pressed={panel==='compare'} onClick={compare}><GitCompareArrows/>Comparar{saved.length>0&&<i>{saved.length}</i>}</button>
      </nav>
      <div className="options">
        <div className="mode" aria-label="Iluminación">
          {([false,true]).map(dark=><button key={String(dark)} aria-label={dark?'Noche':'Día'} aria-pressed={!clock&&night===dark} onClick={()=>update(s=>({...s,night:dark,clock:null}))}>
            {dark?<Moon/>:<Sun/>}<span>{dark?'Noche':'Día'}</span></button>)}
        </div>
        <button className="help" aria-label="Ayuda e información" onClick={()=>info.current?.showModal()}><CircleHelp/></button>
      </div>
    </header>
    <div className="space">
      <main ref={main} data-view={view} data-render={render} className={hero?'overview':fromSeat?'in-seat':''}>
        <canvas key={generation} role="application" aria-label="Estadio interactivo en 3D. Gira con las flechas y usa más y menos para el zoom." ref={canvas} tabIndex={0}/>
        {render!=='ready'&&<div role="status" className="loading">
          {render==='loading'?<><span className="loader"/>Preparando el estadio…</>:<>
            <b>El visor requiere WebGL 2</b><p>Puedes consultar el plano y buscar localidades mientras recuperas el visor.</p>
            <button className="primary" onClick={()=>{setRender('loading');retry(x=>x+1)}}>Reintentar</button></>}
        </div>}
        <div className="hud">
          {fromSeat ? <button className="glass" onClick={plan}><ArrowLeft/>Volver al plano</button> :
            <details className="glass camera" name="pop">
              <summary><CameraIcon/>{currentShot}<ChevronDown size={16}/></summary>
              <div className="dropdown">{cameraNames.map((name,i)=>{
                const Icon=cameras[i]
                return <button key={name} onClick={()=>jump(shots[i])} aria-pressed={view===shots[i]}><Icon/>{name}{view===shots[i]&&<Check size={16}/>}</button>
              })}</div>
            </details>}
          <Lighting clock={clock} exposure={exposure} change={v=>update(s=>({...s,clock:v}))} seat={seat}/>
        </div>
        <div className="tools glass">
          <button aria-label="Acercar" title="Acercar" onClick={()=>engine.current?.zoom(.81)}><Plus/></button>
          <button aria-label="Alejar" title="Alejar" onClick={()=>engine.current?.zoom(1.22)}><Minus/></button>
          <button aria-label="Restablecer cámara" title="Restablecer cámara" onClick={()=>jump(view,focus)}><RotateCcw/></button>
          <button aria-label={full?'Salir de pantalla completa':'Pantalla completa'} title="Alternar pantalla completa" onClick={()=>setFull(!full)}>{full?<X/>:<Fullscreen/>}</button>
        </div>
        {hero&&<div className="hero">
          <div className="identity">
            <div className="place"><MapPin/>Quillota, Chile</div>
            <h1>Estadio Lucio Fariña <span>Fernández</span></h1>
            <div className="team"><Shirt size={19} fill="currentColor"/>San Luis de Quillota</div>
          </div>
          <button className="primary start" onClick={plan}><Armchair/> Elegir asiento <ArrowRight/></button>
        </div>}
        {!panel&&!hero&&!details&&<div className="quick"><button className="primary" onClick={plan}><Armchair/>Elegir asiento<ArrowRight/></button></div>}
        {details&&!panel&&<div className="seat-bar">
          <div className="view-label" aria-live="polite"><span>{seat.block.side.name} · {seat.block.label}</span>
            <h2>{seat.block.code} · Fila {seat.row} · Asiento {seat.number}</h2>
            <small>Vista estimada · {perspective(seat).distance.toFixed(1).replace('.',',')} m al campo · Ojos a {perspective(seat).eye[1].toFixed(2).replace('.',',')} m</small>
            {clock&&<b>{exposure}</b>}
          </div>
          <div className="seat-actions">
            <div className="adjacent">
              <button title="Asiento anterior" aria-label="Asiento anterior" disabled={seat.number===1}
                onClick={()=>visit(locality(seat.block,seat.row,seat.number-1))}><ArrowLeft size={17}/></button>
              <button title="Asiento siguiente" aria-label="Asiento siguiente" disabled={seat.number>=seatsIn(seat.block,seat.row)}
                onClick={()=>visit(locality(seat.block,seat.row,seat.number+1))}><ArrowRight size={17}/></button>
            </div>
            <button className="outline" onClick={()=>toggle(seat)} aria-pressed={pinned}>{pinned?<BookmarkCheck/>:<BookmarkPlus/>}{pinned?'Guardado':'Guardar'}</button>
            <button className="primary" onClick={plan}>Cambiar asiento <ArrowRight/></button>
          </div>
        </div>}
        {!full&&<div className="tips"><span><Mouse/>Arrastra para girar</span><span><ZoomIn/>Desplaza para acercar</span><span><Focus/>{fromSeat?'Mira alrededor desde tu asiento':'Pulsa una tribuna'}</span></div>}
      </main>
      {panel==='map'&&<Plan key={focus?.code??'map'} seat={seat} block={focus} focus={select} choose={choose} visit={visit} close={close} toggle={toggle} saved={saved} working={ready}/>}
      {panel==='compare'&&<Compare saved={saved} seat={seat} toggle={toggle} choose={visit} close={close} working={ready} add={()=>select(null)}/>}
    </div>
    <dialog ref={info} aria-label="Guía e información">
      <div className="heading"><h2>Antes del partido</h2><button aria-label="Cerrar ayuda" onClick={()=>info.current?.close()}><X/></button></div>
      <ol><li>Abre Asientos o toca una grada. Elige sector, fila y asiento. También puedes buscar un código como <b>P3-F08-A12</b>.</li>
      <li>Entra a la vista desde tu asiento. Arrastra o usa las flechas para mirar, pellizca o usa + y − para acercar y pulsa Restablecer cámara para centrar.</li>
      <li>Usa las flechas junto a Guardar para cambiar de asiento en la misma fila. Guarda dos ubicaciones para alternarlas en Comparar. En Luz del partido, activa la fecha y hora local para consultar el sol y la sombra.</li></ol>
      <h3>Estadio Lucio Fariña Fernández</h3>
      <p>El recinto de San Luis de Quillota se abre hacia el norte. La tribuna de calle Pinto queda al oriente, la de Bulnes al poniente y la galería de calle Arauco detrás del arco sur.</p>
      <p>El club indica 105 × 68 m de cancha y 7.703 espectadores de referencia. El plano simula la ubicación en las tres gradas de público general. Los nombres de sectores y sus códigos son orientativos.</p>
      <p>La geometría, los códigos, las alturas y la numeración son aproximaciones del visor. La luz es una estimación visual. La simulación carece de validez para venta o reserva.</p>
      <a href="https://www.sanluissa.cl/lucio-farina-fernandez/" target="_blank" rel="noreferrer">Ficha de San Luis</a> · <a target="_blank" rel="noreferrer" href="https://www.openstreetmap.org/way/303488335">Mapa © OpenStreetMap</a>
    </dialog>
  </div>
}

createRoot(document.getElementById('root')!).render(<App/>)
