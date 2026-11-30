-- Plano de estudo personalizado.
-- O plano e montado no app a partir dos assuntos das apostilas (material_topics)
-- e salvo aqui. Gratuito: 1 plano ativo. Plus: ate 5 planos ativos.

create table if not exists public.study_plans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  exam_date date not null,
  start_date date not null default current_date,
  hours_per_day numeric(3,1) not null check (hours_per_day > 0 and hours_per_day <= 12),
  weekdays smallint[] not null check (cardinality(weekdays) between 1 and 7),
  status text not null default 'active' check (status in ('active', 'archived')),
  created_at timestamptz not null default now(),
  constraint study_plans_dates_check check (exam_date > start_date)
);

create index if not exists study_plans_user_idx
  on public.study_plans (user_id, status, created_at desc);

create table if not exists public.study_plan_items (
  id uuid primary key default gen_random_uuid(),
  plan_id uuid not null references public.study_plans(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  day_date date not null,
  position smallint not null default 0,
  kind text not null default 'study' check (kind in ('study', 'review')),
  material_id uuid references public.materials(id) on delete set null,
  material_title text not null,
  topic text not null,
  pages text not null default '',
  minutes smallint not null check (minutes > 0),
  done boolean not null default false,
  done_at timestamptz
);

create index if not exists study_plan_items_plan_idx
  on public.study_plan_items (plan_id, day_date, position);

alter table public.study_plans enable row level security;
alter table public.study_plan_items enable row level security;

drop policy if exists "study_plans_select_own" on public.study_plans;
create policy "study_plans_select_own" on public.study_plans
  for select to authenticated using (user_id = auth.uid());

drop policy if exists "study_plans_insert_own" on public.study_plans;
create policy "study_plans_insert_own" on public.study_plans
  for insert to authenticated with check (user_id = auth.uid());

drop policy if exists "study_plans_update_own" on public.study_plans;
create policy "study_plans_update_own" on public.study_plans
  for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists "study_plans_delete_own" on public.study_plans;
create policy "study_plans_delete_own" on public.study_plans
  for delete to authenticated using (user_id = auth.uid());

drop policy if exists "study_plan_items_select_own" on public.study_plan_items;
create policy "study_plan_items_select_own" on public.study_plan_items
  for select to authenticated using (user_id = auth.uid());

drop policy if exists "study_plan_items_insert_own" on public.study_plan_items;
create policy "study_plan_items_insert_own" on public.study_plan_items
  for insert to authenticated with check (
    user_id = auth.uid()
    and exists (
      select 1 from public.study_plans p
      where p.id = plan_id and p.user_id = auth.uid()
    )
  );

drop policy if exists "study_plan_items_update_own" on public.study_plan_items;
create policy "study_plan_items_update_own" on public.study_plan_items
  for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

revoke all on public.study_plans, public.study_plan_items from anon, authenticated;
grant select, insert, delete on public.study_plans to authenticated;
grant update (status) on public.study_plans to authenticated;
grant select, insert on public.study_plan_items to authenticated;
grant update (done, done_at) on public.study_plan_items to authenticated;
grant all on public.study_plans, public.study_plan_items to service_role;

-- Quantidade de planos ativos por assinatura (validado no servidor).
create or replace function public.enforce_study_plan_quota()
returns trigger
language plpgsql
security definer
set search_path to 'public'
as $$
declare
  v_plan text;
  v_unlimited boolean := false;
  v_max integer;
  v_active integer;
begin
  select exists (
    select 1 from public.admin_unlimited_access aua
    where aua.user_id = new.user_id and aua.unlimited = true
  ) into v_unlimited;

  if v_unlimited then
    return new;
  end if;

  select plan into v_plan from public.user_plans where user_id = new.user_id;
  v_max := case when v_plan = 'plus' then 5 else 1 end;

  select count(*) into v_active
  from public.study_plans
  where user_id = new.user_id and status = 'active';

  if new.status = 'active' and v_active >= v_max then
    raise exception 'PLANO_ESTUDO_MAXIMO: %',
      case when v_plan = 'plus'
        then 'Você já tem 5 planos de estudo ativos. Arquive ou exclua um para criar outro.'
        else 'O plano gratuito permite 1 plano de estudo ativo. Arquive ou exclua o atual, ou assine o Plus para ter até 5.'
      end;
  end if;

  return new;
end;
$$;

drop trigger if exists study_plans_quota on public.study_plans;
create trigger study_plans_quota
  before insert on public.study_plans
  for each row execute function public.enforce_study_plan_quota();
