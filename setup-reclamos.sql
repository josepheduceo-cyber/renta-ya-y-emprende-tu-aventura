-- Libro de Reclamaciones virtual: pega esto en Supabase > SQL Editor > Run
create sequence if not exists public.reclamos_seq;

create table if not exists public.reclamos (
  id bigint primary key,
  codigo text unique not null,
  creado timestamptz not null default now(),
  tipo text, nombre text, documento text, domicilio text, telefono text, correo text,
  apoderado text, servicio text, monto text, detalle text, pedido text,
  estado text not null default 'pendiente', respuesta text, respondido timestamptz
);
-- Sin políticas: nadie puede leer ni escribir desde la web; solo tú desde el panel de Supabase.
alter table public.reclamos enable row level security;

create or replace function public.registrar_reclamo(p jsonb)
returns text language plpgsql security definer set search_path = public as $$
declare n bigint; c text;
begin
  if coalesce(p->>'nombre','') = '' or coalesce(p->>'detalle','') = '' or length(p::text) > 8000 then
    raise exception 'datos incompletos';
  end if;
  n := nextval('reclamos_seq');
  c := 'RY-' || to_char(now() at time zone 'America/Lima','YYYY') || '-' || lpad(n::text, 6, '0');
  insert into reclamos (id, codigo, tipo, nombre, documento, domicilio, telefono, correo, apoderado, servicio, monto, detalle, pedido)
  values (n, c, p->>'tipo', p->>'nombre', p->>'documento', p->>'domicilio', p->>'telefono', p->>'correo',
          p->>'apoderado', p->>'servicio', p->>'monto', p->>'detalle', p->>'pedido');
  return c;
end $$;
grant execute on function public.registrar_reclamo(jsonb) to anon;
