-- =====================================================================
-- Pasatiempos · actualización fase 3: guardar el diseño elegido en la cuenta
-- Pegá TODO este archivo en Supabase → SQL Editor → New query → Run.
-- Se puede correr más de una vez sin romper nada.
--
-- Qué hace:
--  * Suma la columna "diseno" a perfiles (vacía hasta que la persona elija un diseño).
--  * Suma la función guardar_diseno, la única forma de cambiarla (valida el formato).
--  * Nadie ve el diseño de otra persona: perfiles sigue leyéndose solo el propio.
-- =====================================================================

alter table public.perfiles add column if not exists diseno text;

alter table public.perfiles drop constraint if exists perfiles_diseno_formato;
alter table public.perfiles add constraint perfiles_diseno_formato
  check (diseno is null or diseno ~ '^[a-z0-9-]{3,30}$');

create or replace function public.guardar_diseno(p_diseno text)
returns void
language plpgsql security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
begin
  if uid is null then raise exception 'Tenés que iniciar sesión' using errcode = '28000'; end if;
  if p_diseno is null or p_diseno !~ '^[a-z0-9-]{3,30}$' then
    raise exception 'Diseño no válido' using errcode = '22023';
  end if;
  update public.perfiles set diseno = p_diseno where id = uid;
  if not found then raise exception 'Primero elegí un apodo' using errcode = '22023'; end if;
end $$;

revoke all on function public.guardar_diseno(text) from public, anon, authenticated;
grant execute on function public.guardar_diseno(text) to authenticated;
