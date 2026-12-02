-- Laboratório de Leitura e Escrita.
--
-- * activities: área do Laboratório (strand), conteúdo trabalhado (topic),
--   ano de escolaridade e o material da unidade (regra, texto, palavras…).
-- * activity_results: quantas perguntas o aluno acertou à primeira, para o
--   relatório "Por conteúdo". Os resultados antigos ficam sem valor.
--
-- Só acrescenta colunas: os dados existentes não mudam.

alter table public.activities
  add column if not exists strand      text,
  add column if not exists topic       text,
  add column if not exists school_year text,
  add column if not exists material    jsonb;

alter table public.activity_results
  add column if not exists first_try_correct int;
