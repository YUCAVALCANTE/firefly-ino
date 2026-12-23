-- Firefly.ino: tabela do progresso na nuvem, no mesmo projeto Supabase dos outros jogos da Code Fauna
-- (a conta é a mesma; cada jogo guarda o próprio progresso numa tabela).
-- Rode no SQL Editor do Supabase (New query -> cole -> Run). Pode rodar de novo sem problema.

------------------------------------------------------------------------------------------
-- 1. Progresso de quem entra com Google, GitHub ou Microsoft (cada pessoa só lê e grava a própria linha)
------------------------------------------------------------------------------------------
create table if not exists public.progresso_ino (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  dados      jsonb not null default '{}'::jsonb,
  atualizado timestamptz not null default now()
);
-- limite de tamanho: 36 lições, revisão espaçada e dias jogados cabem com folga em 200 KB
alter table public.progresso_ino drop constraint if exists progresso_ino_tamanho;
alter table public.progresso_ino add constraint progresso_ino_tamanho check (pg_column_size(dados) < 200000);

-- o projeto não dá permissão automática a tabela nova: o grant é explícito, além das regras de linha
grant select, insert, update, delete on public.progresso_ino to authenticated;
alter table public.progresso_ino enable row level security;

drop policy if exists "ler o proprio progresso" on public.progresso_ino;
create policy "ler o proprio progresso" on public.progresso_ino
  for select to authenticated using (auth.uid() = user_id);
drop policy if exists "criar o proprio progresso" on public.progresso_ino;
create policy "criar o proprio progresso" on public.progresso_ino
  for insert to authenticated with check (auth.uid() = user_id);
drop policy if exists "atualizar o proprio progresso" on public.progresso_ino;
create policy "atualizar o proprio progresso" on public.progresso_ino
  for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "apagar o proprio progresso" on public.progresso_ino;
create policy "apagar o proprio progresso" on public.progresso_ino
  for delete to authenticated using (auth.uid() = user_id);

------------------------------------------------------------------------------------------
-- 2. Apagar a própria conta: a mesma função dos outros jogos (idêntica, pode rodar de novo).
--    O progresso de todos os jogos e os certificados somem junto (on delete cascade).
------------------------------------------------------------------------------------------
create or replace function public.apagar_minha_conta()
returns void language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then
    raise exception 'é preciso estar logado';
  end if;
  delete from auth.users where id = auth.uid();
end;
$$;
revoke all on function public.apagar_minha_conta() from public, anon;
grant execute on function public.apagar_minha_conta() to authenticated;

------------------------------------------------------------------------------------------
-- 3. Certificado com código (base comum do hub, docs/certificados.md). As tabelas e funções já existem
--    (code-fauna-tudo.sql). O Firefly.ino guarda as lições como objeto { "01-1": { concluida: true, ... } }
--    em dados.missoes; o curso fecha com as 36 lições (a 18-2 é o projeto final). Mínimo = nº de lições:
--    o CI (ferramentas/gerar_conteudo.py --conferir) falha se este número não bater com o conteúdo.
------------------------------------------------------------------------------------------
-- O check de certificado_cursos.tabela só aceita tabelas conhecidas. Recria somando progresso_ino à lista
-- que já estava na trava e às tabelas cadastradas (rodar de novo nunca derruba outro jogo).
do $$
declare lista text; atual text;
begin
  select substring(pg_get_constraintdef(oid) from 'ARRAY\[(.*)\]') into atual
    from pg_constraint where conrelid = 'public.certificado_cursos'::regclass and conname = 'certificado_cursos_tabela_check';
  select string_agg(quote_literal(t), ', ' order by t) into lista from (
    select 'progresso_ino' as t
    union select tabela from public.certificado_cursos
    union select trim(both '''' from split_part(trim(x), '::', 1)) from unnest(string_to_array(coalesce(atual, ''), ',')) as x where trim(x) <> '') y;
  alter table public.certificado_cursos drop constraint if exists certificado_cursos_tabela_check;
  execute format('alter table public.certificado_cursos add constraint certificado_cursos_tabela_check check (tabela in (%s))', lista);
end $$;
insert into public.certificado_cursos (jogo, sigla, curso_pt, curso_en, tabela, chave, campo_ok, minimo)
values ('ino', 'INO', 'Firefly.ino · Eletrônica e Arduino', 'Firefly.ino · Electronics and Arduino', 'progresso_ino', 'missoes', 'concluida', 36)
on conflict (jogo) do update set curso_pt = excluded.curso_pt, curso_en = excluded.curso_en,
  tabela = excluded.tabela, chave = excluded.chave, campo_ok = excluded.campo_ok, minimo = excluded.minimo;

------------------------------------------------------------------------------------------
-- 4. Métricas anônimas: a tabela eventos (code-fauna-tudo.sql) passa a aceitar jogo = 'ino'.
--    Nunca se grava o que a pessoa digita, só eventos (lição aberta, exercício certo, tipo de erro).
--    Soma 'ino' aos jogos que já têm eventos e aos que já estavam na trava.
------------------------------------------------------------------------------------------
do $$
declare lista text; atual text;
begin
  select substring(pg_get_constraintdef(oid) from 'ARRAY\[(.*)\]') into atual
    from pg_constraint where conrelid = 'public.eventos'::regclass and conname in ('eventos_jogo', 'eventos_jogo_check') limit 1;
  select string_agg(quote_literal(j), ', ' order by j) into lista from (
    select 'ino' as j
    union select distinct jogo from public.eventos
    union select trim(both '''' from split_part(trim(x), '::', 1)) from unnest(string_to_array(coalesce(atual, ''), ',')) as x where trim(x) <> '') y;
  alter table public.eventos drop constraint if exists eventos_jogo;
  alter table public.eventos drop constraint if exists eventos_jogo_check;
  execute format('alter table public.eventos add constraint eventos_jogo check (jogo in (%s))', lista);
end $$;
