import { Temporal } from '@js-temporal/polyfill'
import SunCalc from 'suncalc'
import type { Point } from './locations.ts'

export const site = { lat: -32.887387, lon: -71.251872, axis: 2.55, zone: 'America/Santiago' }
export type Clock = { date: string, time: string }
export function nowInQuillota(): Clock {
  const now = Temporal.Now.zonedDateTimeISO(site.zone)
  return { date: now.toPlainDate().toString(), time: now.toPlainTime().toString({smallestUnit:'minute'}) }
}

export function daylight(clock: Clock) {
  const local = Temporal.PlainDateTime.from(clock.date + 'T' + clock.time).toZonedDateTime(site.zone)
  const instant = new Date(local.epochMilliseconds)
  const sun = SunCalc.getPosition(instant, site.lat, site.lon)
  const deg = Math.PI / 180
  const azimuth = (sun.azimuth / deg + 540) % 360
  const bearing = (azimuth - site.axis) * deg
  const altitude = sun.altitude / deg
  const cos = Math.cos(sun.altitude)
  const direction: Point = [Math.sin(bearing)*cos, Math.sin(sun.altitude), -Math.cos(bearing)*cos]
  return { altitude, azimuth, direction, power: Math.max(0, Math.min(1,(2-altitude)/8)), offset:local.offset }
}
export type Light = ReturnType<typeof daylight>
