import { notFound } from "next/navigation"

// Cualquier ruta sin página cae aquí: así la 404 conserva el juego y la barra.
export default function SinPagina() {
  notFound()
}
