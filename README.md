# Ler e Escrever a Brincar

Plataforma educativa interativa de intervenção psicopedagógica na leitura, escrita,
linguagem oral e compreensão para alunos do 1.º Ciclo — Agrupamento de Escolas de
Paço de Arcos.

**Site:** https://ler-e-escrever-a-brincar.vercel.app

## Funcionalidades

**Para os alunos** (página pública, sem palavra-passe)
- Cada aluno escolhe o seu perfil, criado pela professora, e joga em nome dele
- "O meu percurso" com as atividades escolhidas pela professora no plano
- Percurso mensal (janeiro a junho), jogos e desafios, histórias interativas e biblioteca de recursos
- **Laboratório de Leitura e Escrita**: *Sílabas* (método silábico, 26 unidades, 1.º ano),
  *Casos de leitura* (18 textos), *Textos e géneros* (10 textos, no separador das Histórias),
  *Gramática* (10 conteúdos) e *Ortografia* (16 regras), 3.º ano. Cada unidade mostra a
  regra ou o texto (toca numa frase para a ouvir, letras pintadas por cor) e tem perguntas
  de escolha múltipla, classificar, ordenar, escrever, ditado e resposta aberta; ganha-se
  uma estrela por cada pergunta certa à primeira
- Pontos, medalhas e glossário pessoal; leitura em voz alta (PT-PT)
- Barra de acessibilidade: tipo de letra (incl. OpenDyslexic e Andika), tamanho, espaçamento,
  modo escuro e sons (um som e estrelinhas quando se acerta)

**Área da Professora** (com login; cada professor tem a sua conta)
- Papel *teacher* (a professora titular): pode fazer tudo
- Papel *auditor* (ex.: a conta `convidado`): vê tudo, mas não cria, altera nem apaga nada
- **Alunos**: criar, editar e apagar; para cada aluno:
  - *Ficha*, *Avaliação inicial*, *Plano* (competências, nível e atividades que o aluno vê),
    *Sumários* das aulas (com as atividades feitas na plataforma nesse dia) e
    *Progresso e relatório* (histórico, comparação com a avaliação inicial, *Por conteúdo* —
    certas à primeira, com o estado *Reforçar / Em progresso / Consolidado* e um resumo
    para copiar —, relatório para imprimir)
  - Repor o progresso (apaga resultados, pontos e medalhas)
- **Exercícios**: criar, editar, duplicar, ocultar, apagar e pré-visualizar (com as soluções);
  filtrar por área (planificação mensal ou Laboratório). As unidades do Laboratório
  editam-se por inteiro: área, conteúdo e ano, o material que o aluno lê primeiro
  (regra, palavra-chave, sílabas, palavras, frases, texto, letras a pintar, nota para
  a professora) e as perguntas, cada uma com o seu tipo (escolha múltipla, classificar,
  escrever/ditado, ordenar palavras ou sílabas, ordenar acontecimentos, resposta
  aberta). Com uma área escolhida no filtro, *Novo exercício* cria uma unidade dessa área

Os dados ficam numa base de dados [Supabase](https://supabase.com), iguais em
qualquer dispositivo. No navegador só ficam as preferências de acessibilidade e
o aluno escolhido nesse dispositivo.

## Configurar o Supabase (uma vez)

1. Criar uma conta e um projeto novo em [supabase.com](https://supabase.com).
2. Criar as tabelas e as regras de acesso com a [Supabase CLI](https://supabase.com/docs/guides/cli):
   ```bash
   supabase login
   supabase link --project-ref <id-do-projeto>
   supabase db push
   ```
   (Em alternativa: **SQL Editor** → colar o ficheiro de `supabase/migrations/` → *Run*.)
3. **Authentication → Users → Add user → Create new user**: criar a conta da professora.
   - E-mail: `<utilizador>@example.com` — por exemplo `dulce@example.com` para entrar
     com o utilizador `dulce` (também se pode entrar escrevendo o e-mail completo).
   - Escolher a palavra-passe e marcar **Auto Confirm User**.
4. **Project Settings → API**: copiar o *Project URL* e a chave pública
   (*publishable* ou *anon*) para:
   - `.env.local` (copiar de [`.env.example`](.env.example)), para desenvolvimento;
   - **Vercel → projeto → Settings → Environment Variables**: as variáveis
     `NEXT_PUBLIC_SUPABASE_URL` e `NEXT_PUBLIC_SUPABASE_KEY`, para o site publicado
     (ou `vercel env add`).
5. Só entram na Área da Professora as contas da tabela `professors` (ver abaixo).
   As contas que já existiam quando a tabela foi criada passaram a *teacher*.
6. Abrir o site → **Área da Professora** → entrar → **Exercícios** →
   **Importar exercícios originais** (49 da planificação mensal e 80 do Laboratório
   de Leitura e Escrita). Depois, criar os alunos.

### Atualizar para o Laboratório de Leitura e Escrita

Numa base de dados que já existia, aplicar primeiro a nova migração
(`supabase/migrations/20261202000000_laboratorio.sql`, só acrescenta colunas):

```bash
supabase db push
```

Depois, em **Área da Professora → Exercícios**, aparece o aviso
*"há 80 exercício(s) novos"* → **Importar**. Sem a migração, a importação
avisa que ela falta; os resultados dos alunos continuam a ser guardados.

## Professores

Cada conta do Supabase Auth que deve entrar na Área da Professora tem uma
linha na tabela `professors`, com o papel `teacher` (pode alterar tudo) ou
`auditor` (só consulta). As regras da base de dados aplicam estes papéis.

Para acrescentar uma conta (por exemplo, a de auditoria `convidado`):

1. **Authentication → Users → Add user → Create new user**: e-mail
   `convidado@example.com`, uma palavra-passe, **Auto Confirm User**.
2. **SQL Editor**:
   ```sql
   insert into public.professors (id, username, display_name, role)
   select id, 'convidado', 'Convidado', 'auditor'
   from auth.users where email = 'convidado@example.com';
   ```

Para retirar o acesso: `delete from public.professors where username = 'convidado';`
(ou apagar a conta em *Authentication → Users*).

## Estrutura

```
src/
  app/                    entrada Next.js (layout, página e estilos globais)
  App.tsx                 navegação e dados da página pública
  components/             vistas (módulos mensais, histórias, progresso…)
  components/teacher/     Área da Professora (alunos, plano, sumários, relatório, exercícios)
  data/                   conteúdos pedagógicos (histórias, recursos, módulos)
  data/seedActivities.ts  exercícios originais, usados só para "Importar"
  data/lab/               Laboratório de Leitura e Escrita: áreas e exercícios
  lib/                    ligação ao Supabase e todas as leituras/escritas (db.ts)
  types/pedagogical.ts    tipos partilhados
supabase/migrations/      tabelas e regras de acesso (supabase db push)
supabase/seed.sql         contas de teste da base de dados local (dulce, convidado)
docs/                     especificação original do projeto
```

## Desenvolvimento

O site é feito com [Next.js](https://nextjs.org) (exportação estática) e
requer [Node.js](https://nodejs.org) 20.9 ou superior.

```bash
npm install
cp .env.example .env.local   # e preencher
npm run dev      # http://localhost:3000
npm run lint     # verificação de tipos
npm run build    # gera o site pronto na pasta out/
npm run preview  # serve a pasta out/ em http://localhost:3000
```

### Testar com uma base de dados local

Com o [Docker](https://www.docker.com/products/docker-desktop/) instalado e aberto:

```bash
supabase start          # cria a base de dados local, com as migrations e o seed.sql
supabase status         # mostra o API URL e a chave "publishable"/"anon"
NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321 NEXT_PUBLIC_SUPABASE_KEY=<chave> npm run dev
```

Contas de teste: `dulce` / `dulce123` (professora) e `convidado` / `convidado`
(só consulta). `supabase db reset` recomeça do zero; `supabase stop` desliga.

Sem Supabase o site corre em modo de demonstração, com os dados só no
navegador (`dulce` / `demo` e `convidado` / `convidado`):

```bash
NEXT_PUBLIC_SUPABASE_URL= NEXT_PUBLIC_SUPABASE_KEY= npm run dev
```

## Publicação

O site está na [Vercel](https://vercel.com), ligada a este repositório no GitHub:
cada alteração enviada para o ramo `main` é publicada automaticamente em
produção (https://ler-e-escrever-a-brincar.vercel.app); os outros ramos têm um
endereço de pré-visualização. As variáveis do Supabase estão no projeto da Vercel.

Quando uma alteração traz uma migração nova em `supabase/migrations/`, aplicá-la
**antes** de enviar para `main`: `supabase db push`.
