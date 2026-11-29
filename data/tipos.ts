export type { ClaveJuego, Juego } from "./juegos"
/** ok = dato estructurado; no_disponible = no está en ese juego; sin_datos_en_origen = WikiDex no lo trae;
 *  sin_estructurar = solo se guarda el texto original. */
export type Estado = "ok" | "no_disponible" | "sin_datos_en_origen" | "sin_estructurar"
export interface Fuente { titulo: string; revid: number }
