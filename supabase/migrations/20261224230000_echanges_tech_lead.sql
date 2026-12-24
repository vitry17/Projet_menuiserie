-- Échanges avec l'équipe Tech Lead par webhooks (leur ADR-003).
-- Un webhook est un message envoyé d'une application à l'autre quand quelque chose vient de se passer.

-- Ce qu'on reçoit. L'identifiant vient de l'émetteur : comme il est clé primaire,
-- un message envoyé deux fois n'est enregistré qu'une fois.
create table public.evenement_recu (
  id text primary key check (length(id) between 1 and 200),
  type text not null check (type in ('price.changed', 'stock.below_threshold', 'order.status_changed', 'delivery.late')),
  survenu_le timestamptz not null,
  contenu jsonb not null check (jsonb_typeof(contenu) = 'object'),
  recu_le timestamptz not null default now()
);
-- Les messages peuvent arriver dans le désordre : on les relit par date de l'événement, pas d'arrivée.
create index evenement_recu_type_date on public.evenement_recu (type, survenu_le);

-- Ce qu'on envoie. On écrit d'abord ici, puis la fonction envoyer-evenements s'en charge.
-- Si l'autre équipe est en panne, rien n'est perdu.
create table public.evenement_emis (
  id uuid primary key default gen_random_uuid(),
  type text not null check (type in ('tariff.updated', 'contract.signed', 'alert.created')),
  survenu_le timestamptz not null default now(),
  contenu jsonb not null check (jsonb_typeof(contenu) = 'object'),
  statut text not null default 'a_envoyer' check (statut in ('a_envoyer', 'envoye', 'abandonne')),
  tentatives integer not null default 0,
  prochain_essai_le timestamptz not null default now()
);
create index evenement_emis_a_envoyer on public.evenement_emis (prochain_essai_le) where statut = 'a_envoyer';

-- Le journal : une ligne par tentative d'envoi.
create table public.evenement_emis_essai (
  id bigint generated always as identity primary key,
  evenement_id uuid not null references public.evenement_emis (id) on delete cascade,
  essaye_le timestamptz not null default now(),
  statut_http integer,
  erreur text
);
create index evenement_emis_essai_evenement on public.evenement_emis_essai (evenement_id);

-- Personne n'y accède depuis le portail. Seules les fonctions du serveur y ont droit.
alter table public.evenement_recu enable row level security;
alter table public.evenement_emis enable row level security;
alter table public.evenement_emis_essai enable row level security;
revoke all on public.evenement_recu, public.evenement_emis, public.evenement_emis_essai from anon, authenticated;
grant select, insert on public.evenement_recu to service_role;
grant select, insert, update on public.evenement_emis to service_role;
grant select, insert on public.evenement_emis_essai to service_role;

-- Prend les prochains messages à envoyer et les réserve 2 minutes.
-- skip locked évite que deux envois lancés en même temps prennent le même message.
create function public.prendre_evenements_a_envoyer(limite integer default 20)
returns setof public.evenement_emis
language sql
set search_path = ''
as $$
  update public.evenement_emis e
  set tentatives = e.tentatives + 1, prochain_essai_le = now() + interval '2 minutes'
  where e.id in (
    select id from public.evenement_emis
    where statut = 'a_envoyer' and prochain_essai_le <= now()
    order by survenu_le
    limit least(limite, 100)
    for update skip locked
  )
  returning e.*;
$$;

-- Note le résultat d'un envoi. En cas d'échec, on attend de plus en plus longtemps :
-- 1 min, 2 min, 4 min... jusqu'à 6 h. Après 10 échecs on abandonne, soit environ 8 h 30 plus tard.
create function public.noter_essai(evenement uuid, statut_http integer, erreur text default null)
returns text
language plpgsql
set search_path = ''
as $$
declare
  reussi boolean := coalesce(noter_essai.statut_http between 200 and 299, false);
  nouveau_statut text;
begin
  insert into public.evenement_emis_essai (evenement_id, statut_http, erreur)
  values (evenement, noter_essai.statut_http, left(noter_essai.erreur, 500));

  update public.evenement_emis e
  set statut = case when reussi then 'envoye' when e.tentatives >= 10 then 'abandonne' else 'a_envoyer' end,
      prochain_essai_le = now() + least(interval '1 minute' * power(2, greatest(e.tentatives, 1) - 1), interval '6 hours')
  where e.id = evenement and e.statut = 'a_envoyer'
  returning e.statut into nouveau_statut;
  return nouveau_statut;
end;
$$;

revoke execute on function public.prendre_evenements_a_envoyer(integer) from public, anon, authenticated;
revoke execute on function public.noter_essai(uuid, integer, text) from public, anon, authenticated;
grant execute on function public.prendre_evenements_a_envoyer(integer) to service_role;
grant execute on function public.noter_essai(uuid, integer, text) to service_role;
