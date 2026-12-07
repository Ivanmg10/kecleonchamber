create table if not exists marcas (
  juego  text not null,
  tipo   text not null check (tipo in ('captura', 'vencido', 'recogido')),
  clave  text not null,
  creado timestamptz not null default now(),
  primary key (juego, tipo, clave)
);
