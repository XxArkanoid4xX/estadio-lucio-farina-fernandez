# Estadio Bicentenario Lucio Fariña Fernández · Quillota

Explorador 3D de la casa de San Luis de Quillota. Permite ver la cancha desde una posición sentada, comparar dos ubicaciones y estimar la luz de un partido en hora chilena. Aplicación independiente y sin venta de entradas.

## Uso

- Abre el plano y elige Bulnes (poniente), Pinto (oriente) o Arauco (sur). Elige bloque, fila y asiento, o busca directamente el código de la simulación.
- Prueba B3-F08-A12, P5-F01-A17 y A3-F15-A32. Guarda dos ubicaciones para alternar entre ellas. El zoom modifica el campo visual y el giro conserva el punto de observación.
- Selecciona fecha y hora para simular el sol y la intersección del rayo con el recinto. La vista nocturna permite revisar la iluminación artificial.

## Reconstrucción y precisión

Los tres lados del graderío forman una U con dos codos en el sur y el marcador al norte. Se representa la cancha de 105 × 68 m con superficie sintética, membranas tensadas, cerchas, butacas, bancos, barandas y accesos. Los volúmenes del entorno, el paisaje, las letras de color, los materiales y el equipamiento son interpretaciones visuales.

El [club](https://www.sanluissa.cl/lucio-farina-fernandez/) ha publicado una referencia de 7.703 espectadores con categorías especiales y de prensa. La cifra es histórica. El aforo habilitado varía según el evento. El [plano de abonados](https://sanluissa.cl/sl2011/mundo_abonados.php) y los [antecedentes de accesos](https://sanluissa.cl/sl2011/not0009.php) sirven para interpretar la orientación de las graderías. No se dispone de un inventario actual georreferenciado de butacas.

La simulación genera **7.684 ubicaciones referenciales** en 18 bloques (B1–B6, P1–P6 y A1–A6). La numeración es interna. Filas, separaciones, alturas, divisiones, obstáculos, transparencias y sombras son aproximados. Una localidad del simulador no acredita disponibilidad, visibilidad garantizada ni correspondencia con un boleto.

## Arquitectura

React, TypeScript, Three.js y Vite. Sin servicios externos en tiempo de ejecución.

- `src/locations.ts` define tramos, escaleras, filas y plazas. Cada posición usa la profundidad de la grada (0,785 m por fila), una contrahuella de 0,425 m y el ancho interpolado del tramo. La cámara mira al campo desde 1,16 m sobre la pisada y 11,5 cm hacia delante. Las coordenadas del modelo y del visor parten de la misma función.
- `src/model/` genera la geometría local, las instancias de asientos, el entorno y las luminarias. `src/view/` administra el motor WebGL y los controles.
- `src/sun.ts` usa Temporal con America/Santiago y SunCalc. Centro aproximado −32,887387, −71,251872. El eje hacia la portería norte apunta unos 2,55° al este del norte geográfico. Se evalúa la obstrucción geométrica desde la localidad, sin datos meteorológicos ni fotometría certificada.
- `src/main.tsx`, `src/Plan.tsx` y `src/Lighting.tsx` coordinan selección, comparación, plano y reloj.

## Fuentes adicionales

- [Municipalidad de Quillota, expediente de mantención de la cancha](https://www.quillota.cl/web/transparencia/wp-content/uploads/decretos/2015/05/3096%20Apruebase%20exp.%20tecnico%20Servicio%20de%20Mantenci%C3%B3n%20y%20reparaci%C3%B3n%20Cancha%20principal%20Estadio%20Lucio%20Fari%C3%B1a%20%28secplan%29.pdf#page=15) y [licitación de 2023](https://www.quillota.cl/transparencia/decretos/2023/Febrero/DA%202102%20LICITACION-aoc_firmado_firmado.pdf#page=49).
- [CIDELSA, cubiertas deportivas](https://tensoestructuras.cidelsa.com/wp-content/uploads/2022/04/CIDELSA-sport-facilities.pdf#page=26) y [fotografía interior en Commons](https://commons.wikimedia.org/wiki/File:Estadio_Lucio_Fari%C3%B1a_Fern%C3%A1ndez.jpg).
- [Cancha](https://www.openstreetmap.org/way/303488335) y [perímetro](https://www.openstreetmap.org/way/132921561) © [colaboradores de OpenStreetMap](https://www.openstreetmap.org/copyright), ODbL. [Vista aérea de referencia, Esri World Imagery](https://www.arcgis.com/home/item.html?id=10df2279f9684e4a9f6a7f08febac2a9). Las imágenes de referencia no se distribuyen con el visor.

## Desarrollo y verificación

Con Node 24 y npm, ejecutar en PowerShell:

```powershell
npm ci
npm run dev
```

Para probar el paquete de producción:

```powershell
npm run lint
npm run typecheck
npm test
npm run build
npm run preview -- --host 127.0.0.1 --port 4302
```

En otra consola, desde la misma carpeta:

```powershell
npx playwright install chromium
npm run test:browser
```

Playwright usa Chromium con WebGL en escritorio, tablet y teléfono emulados. Para comprobar el dominio desplegado se puede definir QUILLOTA_URL. QUILLOTA_CHROMIUM permite elegir el ejecutable y QUILLOTA_EVIDENCE cambia la carpeta local de capturas. Vercel compila con npm run build y publica dist desde main.
