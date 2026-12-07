create or replace function public.grupo_ofensiva(p_grupo integer)
returns jsonb language sql stable security definer set search_path = '' as $$
  with dias as (
    select distinct (s.finalizada_em at time zone 'America/Recife')::date as dia
      from public.gam_sessao s
      join public.participacao p
        on p.id_usuario = s.id_usuario
       and p.id_grupo = p_grupo
     where s.finalizada_em is not null
       and s.minutos_validos > 0
       and s.finalizada_em >= p.ingressou_em
       and exists (
         select 1
           from public.grupo_disciplina d
          where d.id_grupo = p_grupo
            and lower(btrim(d.nome)) = lower(btrim(s.disciplina))
       )
  ),
  hoje as (
    select (now() at time zone 'America/Recife')::date as d
  ),
  ancora as (
    select max(dia) as dia from dias
  ),
  sequencia as (
    select dia, (row_number() over (order by dia desc) - 1)::integer as dist
      from dias
  ),
  contagem as (
    select
      case
        when (select dia from ancora) is null
          or (select dia from ancora) < (select d from hoje) - 1 then 0
        else count(*) filter (where dia = (select dia from ancora) - dist)::integer
      end as dias_seguidos,
      coalesce((select dia = (select d from hoje) from ancora), false) as ativa_hoje
    from sequencia
  )
  select jsonb_build_object(
    'dias_seguidos', dias_seguidos,
    'ativa_hoje',    ativa_hoje,
    'mantida_por',   case
      when not ativa_hoje then null
      else (
        select coalesce(nullif(btrim(coalesce(e.primeiro_nome, '') || ' ' || coalesce(e.sobrenome, '')), ''), 'Estudante')
          from public.gam_sessao s
          join public.participacao p
            on p.id_usuario = s.id_usuario
           and p.id_grupo = p_grupo
          left join public.estudante e
            on e.id_usuario = s.id_usuario
         where s.finalizada_em is not null
           and s.minutos_validos > 0
           and s.finalizada_em >= p.ingressou_em
           and (s.finalizada_em at time zone 'America/Recife')::date = (select d from hoje)
           and exists (
             select 1
               from public.grupo_disciplina d
              where d.id_grupo = p_grupo
                and lower(btrim(d.nome)) = lower(btrim(s.disciplina))
           )
         order by s.finalizada_em asc
         limit 1
      )
    end
  )
  from contagem;
$$;

create or replace function public.grupos_ofensivas_usuario()
returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(
    jsonb_object_agg(p.id_grupo::text, public.grupo_ofensiva(p.id_grupo)),
    '{}'::jsonb
  )
  from public.participacao p
  where p.id_usuario = auth.uid();
$$;

revoke all on function public.grupo_ofensiva(integer), public.grupos_ofensivas_usuario() from public, anon;
grant execute on function public.grupo_ofensiva(integer), public.grupos_ofensivas_usuario() to authenticated;