-- Tabelas da página de gestão. Rode uma vez no banco do projeto.

-- cada vez que a loja salva entra uma linha nova; vale a última, e as antigas ficam de histórico
create table if not exists gestao_ajustes (
  id bigint generated always as identity primary key,
  dados jsonb not null,
  salvo_em timestamptz not null default now()
);

-- e-mail ou celular de quem entra, resumo da senha e do código de primeiro acesso; nunca a senha em si
create table if not exists gestao_acesso (
  id int primary key default 1 check (id = 1),
  login text,
  senha text,
  codigo text,
  codigo_ate timestamptz
);
insert into gestao_acesso default values on conflict do nothing;

create table if not exists gestao_sessoes (
  resumo text primary key,
  ate timestamptz not null
);

create table if not exists gestao_tentativas (
  quando timestamptz not null default now()
);
