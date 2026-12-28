import { chromium, devices } from 'playwright'
import { mkdir } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import assert from 'node:assert/strict'

const target=process.env.QUILLOTA_URL || 'http://127.0.0.1:4302/'
const folder=process.env.QUILLOTA_EVIDENCE || 'evidence'
await mkdir(folder,{recursive:true})
const browser=await chromium.launch({executablePath:process.env.QUILLOTA_CHROMIUM,args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--use-angle=swiftshader']})
const problems=[]
async function run(label,options) {
  const page=await browser.newPage({...options, reducedMotion:'reduce'})
  page.setDefaultTimeout(50000)
  page.on('pageerror',e=>problems.push(e.message))
  page.on('console',e=>{if(e.type()==='error')problems.push(e.text())})
  page.on('response',r=>{if(r.status()>=400)problems.push(r.status()+' '+r.url())})
  const click=name=>page.getByRole('button',{name,exact:true}).click()
  await page.addInitScript(()=>{
    const gl = WebGL2RenderingContext.prototype
    const locations = new WeakSet()
    const get = gl.getUniformLocation
    gl.getUniformLocation = function(program,key) {
      const location = get.call(this,program,key)
      if (location && key==='cameraPosition')locations.add(location)
      return location
    }
    const upload = gl.uniform3f
    gl.uniform3f = function(location,x,y,z) {
      if (locations.has(location))window.matchEye = [x,y,z]
      return upload.call(this,location,x,y,z)
    }
  })
  const stage=page.locator('main')
  const canvas=page.locator('canvas')
  const settle=async()=>{await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))))}
  const code=page.getByLabel('Código de localidad')
  const shot=async name=>{
    await settle()
    const pixels=await canvas.screenshot({style:'.hud,.tools,.seat-bar,.tips,.quick,.hero{visibility:hidden!important} main::after{display:none!important}',path:folder+'/'+label+'-'+name+'.png'})
    return createHash('sha256').update(pixels).digest('hex')
  }
  async function find(value) {
    await code.fill(value)
    await click('Buscar asiento')
  }
  async function view(code){
    await click('Ver desde mi asiento')
    await page.locator('main[data-view="Asiento"]').waitFor()
    await page.getByRole('heading',{name:code,exact:true}).waitFor()
    assert.equal(await page.locator('.seat-bar').isVisible(),true)
    await settle()
  }
  async function width(){
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth))
  }
  try{
    assert.equal((await page.goto(target,{waitUntil:'domcontentloaded',timeout:70000})).status(),200)
    await page.waitForFunction(()=>document.querySelector('main')?.dataset.render==='ready',null,{timeout:60000})
    await page.evaluate(()=>document.fonts.ready)
    assert.ok(await canvas.evaluate(c=>c.getContext('webgl2') && c.width>290 && c.height>180))
    await width()
    const general=await shot('inicio')
    if(label==='desktop'){
      await page.screenshot({path:folder+'/portada.png'})
      const rect=await canvas.boundingBox()
      await page.mouse.move(rect.x+rect.width*.43,rect.y+rect.height*.5)
      await page.mouse.down()
      await page.mouse.move(rect.x+rect.width*.56,rect.y+rect.height*.42,{steps:5})
      await page.mouse.up()
      assert.notEqual(general,await shot('giro'))
      await click('Restablecer cámara')
      await click('Pantalla completa')
      assert.equal(await page.locator('header').isVisible(),false)
      await click('Salir de pantalla completa')
      for(const [active,next] of [['Vista general','Acceso exterior'],['Acceso exterior','A nivel de cancha'],['A nivel de cancha','Vista aérea']]){
        await page.locator('.camera summary').getByText(active).click()
        await click(next)
        assert.notEqual(general,await shot(next))
      }
      await click('Explorar 3D')
    }
    await click('Elegir asiento')
    await width()
    await shot('plano')
    await click('Tribuna Bulnes · Poniente')
    await page.getByRole('combobox',{name:'Sector'}).selectOption('B1')
    await page.getByRole('combobox',{name:'Fila'}).selectOption('1')
    await click('Asiento 6')
    await view('B1 · Fila 1 · Asiento 6')
    const low=await shot('primera')
    const eye=()=>page.evaluate(()=>window.matchEye)
    const lowEye=await eye()
    assert.ok(Math.abs(lowEye[1]-3.71)<1e-5 && lowEye[0]<-39)
    console.log(label,'B1',lowEye)
    await click('Acercar')
    assert.notEqual(await shot('zoom'),low)
    await click('Restablecer cámara')
    assert.equal(await shot('centro'),low)
    assert.ok((await eye()).every((v,i)=>Math.abs(v-lowEye[i])<1e-9))
    if(label!=='desktop'){
      const box=await canvas.boundingBox()
      const gesture=await page.context().newCDPSession(page)
      const touch=(type,x)=>gesture.send('Input.dispatchTouchEvent',{type,touchPoints:x?[{x,y:box.y+box.height*.5}]:[]})
      await touch('touchStart',130)
      for(let x=145;x<=220;x+=15)await touch('touchMove',x)
      await touch('touchEnd')
      assert.notEqual(await shot('mirar'),low)
    }
    await click('Asiento siguiente')
    await settle()
    const nextEye=await eye()
    assert.ok(nextEye[2]>lowEye[2]+.49)
    await click('Asiento anterior')
    await settle()
    assert.ok((await eye()).every((v,i)=>Math.abs(v-lowEye[i])<1e-8))
    await click('Guardar')
    await click('Volver al plano')
    assert.equal(await page.getByRole('combobox',{name:'Fila'}).inputValue(),'1')
    await find('b3 f99 a10')
    await page.getByRole('alert').waitFor()
    await find('b3 f8 a12')
    await view('B3 · Fila 8 · Asiento 12')
    const high=await shot('techada')
    assert.notEqual(high,low)
    const highEye=await eye()
    assert.ok(highEye[1]>lowEye[1]+2 && highEye[0]<lowEye[0]-4)
    console.log(label,'B3',highEye)
    await click('Guardar')
    await click('Noche')
    const night=await shot('noche')
    assert.notEqual(high,night)
    await click('Día')
    await page.locator('.clock summary').click()
    await page.getByRole('checkbox').check()
    await page.locator('input[type=date]').fill('2026-12-21')
    await page.locator('input[type=time]').fill('13:30')
    const result=page.locator('output')
    console.log('Simulación',await result.textContent())
    await result.getByText(/B3-F08-A12.*Sombra/).waitFor()
    const noon=await shot('sombra')
    await page.screenshot({path:folder+'/'+label+'-luz.png'})
    await page.locator('input[type=time]').fill('23:40')
    await result.getByText(/horizonte/).waitFor()
    assert.notEqual(await shot('horario'),noon)
    await page.locator('input[type=time]').fill('13:30')
    await page.locator('input[type=date]').fill('2026-06-21')
    await page.getByText(/UTC-04:00/).waitFor()
    assert.notEqual(await shot('invierno'),noon)
    await page.locator('input[type=date]').fill('2026-12-21')
    await page.locator('.clock summary').click()
    await page.getByRole('button',{name:/Comparar/}).click()
    await click('Ver perspectiva B1-F01-A06')
    await page.getByRole('heading',{name:'B1 · Fila 1 · Asiento 6'}).waitFor()
    await click('Cambiar asiento')
    await click('Tribuna Pinto · Sur P5')
    await page.getByRole('combobox',{name:'Fila'}).selectOption('1')
    await click('Asiento 17')
    await view('P5 · Fila 1 · Asiento 17')
    await page.locator('.clock summary').click()
    await page.locator('input[type=time]').fill('17:15')
    console.log('Pinto',await result.textContent())
    await result.getByText(/P5-F01-A17.*Sol directo/).waitFor()
    await width()
    await page.locator('.clock summary').click()
    const other=await shot('opuesta')
    assert.notEqual(other,low)
    const galleryEye=await eye()
    assert.ok(galleryEye[0]>37&&galleryEye[2]>10)
    console.log(label,'P5',galleryEye)
    assert.notEqual(other,high)
    await click('Volver al plano')
    await click('Todas las tribunas')
    await click('Galería Arauco · Arco poniente A3')
    await page.getByRole('combobox',{name:'Fila'}).selectOption('15')
    await click('Asiento 32')
    await view('A3 · Fila 15 · Asiento 32')
    const behind=await eye()
    assert.ok(behind[2]>79&&behind[1]>9&&Math.abs(behind[0])<21)
    console.log(label,'A3',behind)
    const south=await shot('arauco')
    assert.notEqual(south,other)
    await click('Volver al plano')
    await click('Todas las tribunas')
    await page.getByRole('button',{name:'Tribuna Bulnes · Extremo norte B1'}).waitFor()
    await click('Cerrar plano')
    assert.equal(await stage.getAttribute('data-view'),'General')
    await click('Ayuda e información')
    await click('Cerrar ayuda')
    await width()
    assert.deepEqual(problems,[])
    console.log(label,'OK: WebGL, plano, búsqueda, cámara y zoom, comparación, cubierta, fecha, noche y cambio de tribuna')
  }catch(e){
    console.log((await page.locator('body').innerText()).slice(0,780))
    await page.screenshot({path:folder+'/'+label+'-error.png'})
    throw e
  }finally{await page.close()}
}
try {
  await run('desktop',{viewport:{width:1440,height:880}})
  await run('tablet',{viewport:{width:900,height:1060},hasTouch:true,deviceScaleFactor:1})
  await run('mobile',{...devices['iPhone 13'],deviceScaleFactor:1})
}finally {await browser.close()}
