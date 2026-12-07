import { esClaveJuego, type ClaveJuego } from "./juegos"

/** Cambia el primer segmento de la ruta por el juego: `/esmeralda/x/y` pasa a `/rubi/x/y`. */
export function rutaEnJuego(pathname: string, k: ClaveJuego): string {
  const [, , ...resto] = pathname.split("/")
  return ["", k, ...resto].join("/")
}

/** Juego de la ruta, o `null` si el primer segmento no es un juego. */
export function juegoDeRuta(pathname: string): ClaveJuego | null {
  const primero = pathname.split("/")[1] ?? ""
  return esClaveJuego(primero) ? primero : null
}
