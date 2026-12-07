type Props = {
  titulo: string
  children?: React.ReactNode
  /** Variante de error de carga: borde continuo. */
  error?: boolean
  onReintentar?: () => void
}

export default function Estado({ titulo, children, error, onReintentar }: Props) {
  return (
    <div className={error ? "state err" : "state"} role={error ? "alert" : undefined}>
      <b>{titulo}</b>
      {children}
      {error && onReintentar && (
        <>
          <br />
          <button type="button" className="retry" onClick={onReintentar}>
            Reintentar
          </button>
        </>
      )}
    </div>
  )
}
