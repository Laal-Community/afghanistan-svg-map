import { PROJECTION } from "./geometry.js";

const RAD = Math.PI / 180;
const { lat1, lat2, lat0, lon0, minX, maxY, scale, pad } = PROJECTION;

const n =
  Math.log(Math.cos(lat1 * RAD) / Math.cos(lat2 * RAD)) /
  Math.log(Math.tan(Math.PI / 4 + (lat2 * RAD) / 2) / Math.tan(Math.PI / 4 + (lat1 * RAD) / 2));
const F = (Math.cos(lat1 * RAD) * Math.pow(Math.tan(Math.PI / 4 + (lat1 * RAD) / 2), n)) / n;
const rho0 = F / Math.pow(Math.tan(Math.PI / 4 + (lat0 * RAD) / 2), n);

/** A point in the map's SVG viewBox space. */
export interface Point {
  x: number;
  y: number;
}

/**
 * Converts a WGS84 longitude / latitude (degrees) into the map's SVG
 * coordinate space, using the same Lambert Conformal Conic projection the
 * province shapes were drawn with. Use it to place your own markers.
 *
 * @example
 * projectLonLat(69.1658, 34.5328); // Kabul → { x: 615.4, y: 346.7 }
 */
export const projectLonLat = (lon: number, lat: number): Point => {
  const rho = F / Math.pow(Math.tan(Math.PI / 4 + (lat * RAD) / 2), n);
  const t = n * (lon - lon0) * RAD;
  const x = rho * Math.sin(t);
  const y = rho0 - rho * Math.cos(t);
  return {
    x: Math.round(((x - minX) * scale + pad) * 10) / 10,
    y: Math.round(((maxY - y) * scale + pad) * 10) / 10,
  };
};
