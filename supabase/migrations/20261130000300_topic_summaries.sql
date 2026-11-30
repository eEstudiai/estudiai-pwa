-- Resumos por assunto (gerados a partir do Plano de estudo).
-- Ficam em tabela propria para nao mexer no resumo geral da apostila
-- (material_summaries, unico por apostila e tamanho).

create table if not exists public.material_topic_summaries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  material_id uuid not null references public.materials(id) on delete cascade,
  topic text not null,
  summary_type text not null default 'medium'
    check (summary_type = any (array['short'::text, 'medium'::text, 'detailed'::text])),
  content text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, material_id, summary_type, topic)
);

alter table public.material_topic_summaries enable row level security;

drop policy if exists "topic_summaries_select_own" on public.material_topic_summaries;
create policy "topic_summaries_select_own" on public.material_topic_summaries
  for select to authenticated using (user_id = auth.uid());

drop policy if exists "topic_summaries_delete_own" on public.material_topic_summaries;
create policy "topic_summaries_delete_own" on public.material_topic_summaries
  for delete to authenticated using (user_id = auth.uid());

revoke all on public.material_topic_summaries from anon, authenticated;
grant select, delete on public.material_topic_summaries to authenticated;
grant all on public.material_topic_summaries to service_role;
