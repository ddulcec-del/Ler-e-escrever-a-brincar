-- Professores: cada pessoa da Área da Professora tem a sua conta.
--
-- A palavra-passe continua no Supabase Auth (auth.users). Esta tabela diz
-- quem dessas contas é professor e com que papel:
--   * teacher — pode fazer tudo (a professora titular, ex.: Dulce);
--   * auditor — vê a Área da Professora toda, mas não altera nada.
--
-- Contas do Auth que não estão nesta tabela deixam de ter acesso à área
-- reservada: ficam só com o que a página pública já permite.

-- ---------------------------------------------------------------- tabela

create table if not exists public.professors (
  id            uuid primary key references auth.users(id) on delete cascade,
  username      text not null unique,
  display_name  text not null,
  role          text not null default 'teacher' check (role in ('teacher', 'auditor')),
  created_at    timestamptz not null default now()
);

-- ------------------------------------------------------------- funções
-- "security definer" para as regras de acesso poderem consultar a tabela
-- sem esbarrarem nas regras dela própria.

create or replace function public.is_professor()
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (select 1 from public.professors where id = auth.uid());
$$;

create or replace function public.is_teacher()
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.professors where id = auth.uid() and role = 'teacher'
  );
$$;

revoke execute on function public.is_professor(), public.is_teacher() from public, anon;
grant execute on function public.is_professor(), public.is_teacher() to authenticated;

-- ---------------------------------------------------------------- acessos

-- Cada professor lê a sua linha (e as dos colegas). Criar, mudar o papel
-- ou retirar acesso faz-se no painel do Supabase (SQL Editor).
revoke all on public.professors from anon, authenticated;
grant select on public.professors to authenticated;
alter table public.professors enable row level security;

drop policy if exists "professores: ler" on public.professors;
create policy "professores: ler" on public.professors
  for select to authenticated using (id = auth.uid() or public.is_professor());

-- Substitui "qualquer utilizador com login pode fazer tudo" por:
-- professores leem tudo; só o papel teacher altera.
do $$
declare t text;
begin
  foreach t in array array['students','plans','assessments','sessions','reports',
                           'activities','activity_results','glossary_entries']
  loop
    execute format('drop policy if exists "professora: tudo" on public.%I', t);

    execute format('drop policy if exists "professores: ler" on public.%I', t);
    execute format(
      'create policy "professores: ler" on public.%I for select to authenticated using (public.is_professor())',
      t);

    execute format('drop policy if exists "professora: alterar" on public.%I', t);
    execute format(
      'create policy "professora: alterar" on public.%I for all to authenticated using (public.is_teacher()) with check (public.is_teacher())',
      t);
  end loop;
end $$;

-- A página pública continua a funcionar com sessão iniciada (ex.: o
-- auditor a experimentar um jogo): o que o público pode, qualquer conta pode.
drop policy if exists "publico: ler alunos" on public.students;
create policy "publico: ler alunos" on public.students
  for select to anon, authenticated using (true);

drop policy if exists "publico: ler planos" on public.plans;
create policy "publico: ler planos" on public.plans
  for select to anon, authenticated using (true);

drop policy if exists "publico: ler exercicios visiveis" on public.activities;
create policy "publico: ler exercicios visiveis" on public.activities
  for select to anon, authenticated using (published);

drop policy if exists "publico: ler resultados" on public.activity_results;
create policy "publico: ler resultados" on public.activity_results
  for select to anon, authenticated using (true);
drop policy if exists "publico: registar resultados" on public.activity_results;
create policy "publico: registar resultados" on public.activity_results
  for insert to anon, authenticated with check (true);

drop policy if exists "publico: ler glossario" on public.glossary_entries;
create policy "publico: ler glossario" on public.glossary_entries
  for select to anon, authenticated using (true);
drop policy if exists "publico: escrever glossario" on public.glossary_entries;
create policy "publico: escrever glossario" on public.glossary_entries
  for insert to anon, authenticated with check (true);

-- ------------------------------------------------------------- professores
-- Até aqui havia um login partilhado: as contas que já existem (a da Dulce)
-- passam a professoras com acesso total, com o mesmo utilizador e a mesma
-- palavra-passe. Numa base de dados nova não faz nada (ver supabase/seed.sql).

insert into public.professors (id, username, display_name, role)
select
  u.id,
  split_part(lower(u.email), '@', 1),
  initcap(split_part(u.email, '@', 1)),
  'teacher'
from auth.users u
where u.email is not null
on conflict do nothing;
