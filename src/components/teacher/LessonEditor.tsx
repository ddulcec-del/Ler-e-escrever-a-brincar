import React, { useState } from 'react';
import { Plus } from 'lucide-react';
import { COLOR_GROUPS, LAB_STRANDS } from '../../data/lab';
import type {
  ActivityMaterial,
  ExerciseQuestion,
  LabStrand,
  PedagogicalActivity,
  QuestionKind,
  SchoolYear,
} from '../../types/pedagogical';
import { ChoiceOptions } from './QuestionEditor';
import { QUESTION_KINDS, QUESTION_KIND_LABELS, newLessonQuestion } from './exerciseTypes';
import { Card, Field, IconButton, LinesEditor } from './ui';

/**
 * Editor for the Laboratório de Leitura e Escrita units: where the unit
 * lives (area, content, school year), what the student reads first (the
 * material) and its questions, each with its own kind.
 */

const SCHOOL_YEARS: SchoolYear[] = ['1.º ano', '2.º ano', '3.º ano', '4.º ano'];

/** A comma-separated list that keeps what is typed while editing. */
const ListInput: React.FC<{
  values: string[] | undefined;
  onChange: (v: string[]) => void;
  placeholder?: string;
}> = ({ values, onChange, placeholder }) => {
  const [text, setText] = useState((values ?? []).join(', '));
  return (
    <input
      className="field"
      value={text}
      placeholder={placeholder}
      onChange={(e) => {
        setText(e.target.value);
        onChange(
          e.target.value
            .split(',')
            .map((x) => x.trim())
            .filter(Boolean)
        );
      }}
    />
  );
};

/* ------------------------------------------------------------- the unit */

export const LessonPlacement: React.FC<{
  draft: PedagogicalActivity;
  onChange: (patch: Partial<PedagogicalActivity>) => void;
}> = ({ draft, onChange }) => (
  <Card
    title="Laboratório de Leitura e Escrita"
    subtitle="Em que página do aluno aparece a unidade e o que se trabalha nela (agrupa o relatório “Por conteúdo”)."
  >
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      <Field label="Área" hint="Sem área, o exercício fica na planificação mensal.">
        <select
          className="field"
          value={draft.strand ?? ''}
          onChange={(e) => {
            const strand = (e.target.value || undefined) as LabStrand | undefined;
            const info = LAB_STRANDS.find((s) => s.id === strand);
            onChange({ strand, schoolYear: draft.schoolYear ?? info?.schoolYear });
          }}
        >
          <option value="">— (planificação mensal)</option>
          {LAB_STRANDS.map((s) => (
            <option key={s.id} value={s.id}>
              {s.label}
            </option>
          ))}
        </select>
      </Field>
      <Field
        label="Conteúdo"
        hint={draft.strand === 'historias' ? 'O género do texto (ex.: Poema).' : 'Ex.: x com som de ch'}
      >
        <input
          className="field"
          value={draft.topic ?? ''}
          onChange={(e) => onChange({ topic: e.target.value || undefined })}
        />
      </Field>
      <Field label="Ano de escolaridade">
        <select
          className="field"
          value={draft.schoolYear ?? ''}
          onChange={(e) =>
            onChange({ schoolYear: (e.target.value || undefined) as SchoolYear | undefined })
          }
        >
          <option value="">—</option>
          {SCHOOL_YEARS.map((y) => (
            <option key={y}>{y}</option>
          ))}
        </select>
      </Field>
    </div>
  </Card>
);

/* ------------------------------------------------------------- material */

export const MaterialEditor: React.FC<{
  material: ActivityMaterial | undefined;
  strand: LabStrand | undefined;
  onChange: (m: ActivityMaterial) => void;
}> = ({ material, strand, onChange }) => {
  const m = material ?? {};
  const set = <K extends keyof ActivityMaterial>(k: K, v: ActivityMaterial[K]) =>
    onChange({ ...m, [k]: v });
  const text = (k: keyof ActivityMaterial) => (m[k] as string | undefined) ?? '';

  return (
    <Card
      title="Material (o que o aluno lê primeiro)"
      subtitle="Aparece antes das perguntas, no quadro “Ler primeiro”. Os campos vazios não aparecem."
    >
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Field label="Emoji">
          <input
            className="field text-center"
            maxLength={8}
            value={text('emoji')}
            onChange={(e) => set('emoji', e.target.value)}
          />
        </Field>
        <Field label="Cor do marcador">
          <select
            className="field"
            value={m.colorGroup ?? 0}
            onChange={(e) => set('colorGroup', Number(e.target.value))}
          >
            {COLOR_GROUPS.map((g, i) => (
              <option key={g} value={i}>
                {['Amarelo', 'Azul', 'Verde', 'Rosa', 'Lilás'][i]} ({g})
              </option>
            ))}
          </select>
        </Field>
        {strand === 'silabas' && (
          <Field label="Letras do cartão" hint="Ex.: p, lh, a e i">
            <input className="field" value={text('badge')} onChange={(e) => set('badge', e.target.value)} />
          </Field>
        )}
        {strand === 'historias' && (
          <Field label="Género">
            <input className="field" value={text('genre')} onChange={(e) => set('genre', e.target.value)} />
          </Field>
        )}
      </div>

      <Field label="Regra ou explicação" hint="Para pôr em negrito: **assim**.">
        <textarea className="field" rows={3} value={text('rule')} onChange={(e) => set('rule', e.target.value)} />
      </Field>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Field label="Palavra-chave" hint="Em letra grande, com as letras pintadas.">
          <input className="field" value={text('keyWord')} onChange={(e) => set('keyWord', e.target.value)} />
        </Field>
        <Field label="Análise" hint="Ex.: pi-pa → p + i, p + a">
          <input className="field" value={text('analysis')} onChange={(e) => set('analysis', e.target.value)} />
        </Field>
      </div>
      <Field label="Nota para o aluno">
        <input className="field" value={text('note')} onChange={(e) => set('note', e.target.value)} />
      </Field>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Field label="Família silábica" hint="Separadas por vírgulas: pa, pe, pi, po, pu">
          <ListInput values={m.syllableFamily} onChange={(v) => set('syllableFamily', v)} />
        </Field>
        <Field label="Palavras para ler" hint="Separadas por vírgulas; sílabas com hífen: pi-pa">
          <ListInput values={m.words} onChange={(v) => set('words', v)} />
        </Field>
      </div>

      <Field label="Frases (uma por linha)">
        <LinesEditor values={m.sentences ?? []} onChange={(v) => set('sentences', v)} addLabel="Acrescentar frase" />
      </Field>

      <div className="grid grid-cols-1 md:grid-cols-[1fr_2fr] gap-4">
        <Field label="Título do texto">
          <input className="field" value={text('textTitle')} onChange={(e) => set('textTitle', e.target.value)} />
        </Field>
        <Field label="Para pensar" hint="Uma pergunta para depois de ler.">
          <input className="field" value={text('thinkAbout')} onChange={(e) => set('thinkAbout', e.target.value)} />
        </Field>
      </div>
      <Field label="Texto" hint="O aluno toca numa frase para a ouvir. As mudanças de linha mantêm-se (poemas, cartas).">
        <textarea className="field" rows={6} value={text('text')} onChange={(e) => set('text', e.target.value)} />
      </Field>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Field label="Palavras a pintar" hint="Separadas por vírgulas; pintadas no texto e listadas como “palavras a treinar”.">
          <ListInput values={m.targetWords} onChange={(v) => set('targetWords', v)} />
        </Field>
        <Field
          label="Letras a pintar (avançado)"
          hint="Em vez de palavras: as letras a pintar em tudo, ex.: lh   ou   ch|x   (padrão de expressão regular)."
        >
          <input
            className="field font-mono"
            value={text('highlightPattern')}
            onChange={(e) => set('highlightPattern', e.target.value)}
          />
        </Field>
      </div>

      <Field label="Nota para a professora" hint="Só aparece na pré-visualização da Área da Professora.">
        <textarea className="field" rows={2} value={text('teacherNote')} onChange={(e) => set('teacherNote', e.target.value)} />
      </Field>
    </Card>
  );
};

/* ------------------------------------------------------------ questions */

const KindFields: React.FC<{
  q: ExerciseQuestion;
  onChange: (q: ExerciseQuestion) => void;
}> = ({ q, onChange }) => {
  const set = <K extends keyof ExerciseQuestion>(k: K, v: ExerciseQuestion[K]) =>
    onChange({ ...q, [k]: v });

  switch (q.kind) {
    case 'classify': {
      const cats = q.categories ?? [];
      const items = q.items ?? [];
      const setItem = (i: number, patch: Partial<{ text: string; category: number }>) =>
        set('items', items.map((it, j) => (j === i ? { ...it, ...patch } : it)));
      return (
        <div className="grid grid-cols-1 md:grid-cols-[1fr_2fr] gap-4">
          <Field label="Grupos" hint="Ex.: comum, próprio">
            <LinesEditor
              values={cats}
              onChange={(v) => {
                // Words in a removed group lose their group.
                set('categories', v);
              }}
              addLabel="Acrescentar grupo"
            />
          </Field>
          <fieldset className="space-y-2">
            <legend className="field-label">Palavras e o grupo certo de cada uma</legend>
            {items.map((it, i) => (
              <div key={i} className="flex flex-wrap sm:flex-nowrap items-center gap-2">
                <input
                  className="field"
                  placeholder={`Palavra ${i + 1}`}
                  value={it.text}
                  onChange={(e) => setItem(i, { text: e.target.value })}
                />
                <select
                  className="field sm:max-w-48"
                  aria-label={`Grupo da palavra ${i + 1}`}
                  value={it.category < cats.length ? it.category : -1}
                  onChange={(e) => setItem(i, { category: Number(e.target.value) })}
                >
                  {it.category >= cats.length && <option value={-1}>— escolher —</option>}
                  {cats.map((c, ci) => (
                    <option key={ci} value={ci}>
                      {c || `Grupo ${ci + 1}`}
                    </option>
                  ))}
                </select>
                <IconButton
                  label="Remover palavra"
                  onClick={() => set('items', items.filter((_, j) => j !== i))}
                >
                  ✕
                </IconButton>
              </div>
            ))}
            <button
              type="button"
              className="text-sm font-bold text-pen underline underline-offset-4"
              onClick={() => set('items', [...items, { text: '', category: 0 }])}
            >
              + Acrescentar palavra
            </button>
          </fieldset>
        </div>
      );
    }

    case 'type_answer':
      return (
        <div className="space-y-3">
          <Field label="Respostas certas" hint="A primeira é a que se mostra ao aluno depois de dois erros. O ponto final no fim não conta.">
            <LinesEditor
              values={q.acceptedAnswers ?? []}
              onChange={(v) => set('acceptedAnswers', v)}
              addLabel="Acrescentar outra resposta aceite"
            />
          </Field>
          <div className="flex flex-wrap gap-x-6 gap-y-2">
            <label className="flex items-center gap-2 text-sm font-semibold">
              <input
                type="checkbox"
                className="w-4 h-4 accent-[#2b37b3]"
                checked={!!q.caseSensitive}
                onChange={(e) => set('caseSensitive', e.target.checked || undefined)}
              />
              As maiúsculas contam
            </label>
            <label className="flex items-center gap-2 text-sm font-semibold">
              <input
                type="checkbox"
                className="w-4 h-4 accent-[#2b37b3]"
                checked={!!q.audioOnly}
                onChange={(e) => set('audioOnly', e.target.checked || undefined)}
              />
              Ditado: o aluno só ouve (escreva em “Texto para ouvir” o que ele ouve)
            </label>
          </div>
          <fieldset className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <legend className="field-label md:col-span-2">
              Frase com espaço (opcional): o aluno escreve a resposta no meio
            </legend>
            <input
              className="field"
              placeholder="Antes do espaço, ex.: O gato dormiu dentro da "
              value={q.blank?.before ?? ''}
              onChange={(e) => set('blank', { before: e.target.value, after: q.blank?.after ?? '' })}
            />
            <input
              className="field"
              placeholder="Depois do espaço, ex.: ."
              value={q.blank?.after ?? ''}
              onChange={(e) => set('blank', { before: q.blank?.before ?? '', after: e.target.value })}
            />
          </fieldset>
        </div>
      );

    case 'open_answer':
      return (
        <Field label="Resposta-modelo" hint="O aluno vê-a ao carregar em “Ver resposta”. Não é corrigida.">
          <textarea
            className="field"
            rows={2}
            value={q.modelAnswer ?? ''}
            onChange={(e) => set('modelAnswer', e.target.value)}
          />
        </Field>
      );

    case 'word_order':
    case 'sequence_order': {
      const syllables = q.kind === 'word_order' && q.joinWith === '';
      return (
        <div className="space-y-3">
          <Field
            label={
              q.kind === 'sequence_order'
                ? 'Acontecimentos pela ordem certa'
                : syllables
                ? 'Sílabas pela ordem certa'
                : 'Palavras pela ordem certa'
            }
            hint="Escreva-os pela ordem certa; o aluno recebe-os baralhados."
          >
            <LinesEditor
              values={q.correctOrder ?? []}
              onChange={(v) => set('correctOrder', v)}
              addLabel="Acrescentar"
              ordered
            />
          </Field>
          {q.kind === 'word_order' && (
            <label className="flex items-center gap-2 text-sm font-semibold">
              <input
                type="checkbox"
                className="w-4 h-4 accent-[#2b37b3]"
                checked={syllables}
                onChange={(e) => onChange({ ...q, joinWith: e.target.checked ? '' : undefined })}
              />
              São sílabas: juntam-se numa palavra (sem espaços)
            </label>
          )}
          {q.kind === 'word_order' && !syllables && (
            <Field
              label="Outras ordens também certas (opcional)"
              hint="Uma por linha, com as mesmas palavras separadas por espaços."
            >
              <LinesEditor
                values={(q.acceptedOrders ?? []).map((o) => o.join(' '))}
                onChange={(v) =>
                  set(
                    'acceptedOrders',
                    v.map((line) => line.split(/\s+/).filter(Boolean))
                  )
                }
                addLabel="Acrescentar ordem"
              />
            </Field>
          )}
        </div>
      );
    }

    default:
      return <ChoiceOptions q={q} onChange={onChange} />;
  }
};

const LessonQuestionEditor: React.FC<{
  q: ExerciseQuestion;
  index: number;
  total: number;
  sections: string[];
  onChange: (q: ExerciseQuestion) => void;
  onMove: (d: -1 | 1) => void;
  onRemove: () => void;
}> = ({ q, index, total, sections, onChange, onMove, onRemove }) => {
  const set = <K extends keyof ExerciseQuestion>(k: K, v: ExerciseQuestion[K]) =>
    onChange({ ...q, [k]: v });

  const changeKind = (kind: QuestionKind) => {
    if (kind === q.kind) return;
    const fresh = newLessonQuestion(kind, q.section);
    onChange({
      ...fresh,
      id: q.id,
      prompt: q.prompt,
      hint: q.hint,
      visualEmoji: q.visualEmoji,
      audioText: q.audioText,
      explanation: q.explanation,
    });
  };

  return (
    <div className="border-[1.6px] border-ink rounded-[2px] bg-paper p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-bold text-ink">Pergunta {index + 1}</span>
        <div className="flex gap-1.5">
          <IconButton label="Subir" onClick={() => onMove(-1)} disabled={index === 0}>
            ↑
          </IconButton>
          <IconButton label="Descer" onClick={() => onMove(1)} disabled={index === total - 1}>
            ↓
          </IconButton>
          <IconButton label="Apagar pergunta" onClick={onRemove}>
            ✕
          </IconButton>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <Field label="Tipo de pergunta">
          <select
            className="field"
            value={q.kind ?? 'multiple_choice'}
            onChange={(e) => {
              if (
                e.target.value !== q.kind &&
                !window.confirm('Mudar o tipo mantém o enunciado e a pista, mas a resposta tem de ser escrita de novo. Continuar?')
              ) {
                return;
              }
              changeKind(e.target.value as QuestionKind);
            }}
          >
            {QUESTION_KINDS.map((k) => (
              <option key={k} value={k}>
                {QUESTION_KIND_LABELS[k]}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Secção" hint="Título por cima da pergunta, ex.: Interpretação, Perceção.">
          <input
            className="field"
            list="lesson-sections"
            value={q.section ?? ''}
            onChange={(e) => set('section', e.target.value || undefined)}
          />
          <datalist id="lesson-sections">
            {sections.map((s) => (
              <option key={s} value={s} />
            ))}
          </datalist>
        </Field>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-[1fr_6rem] gap-3">
        <Field label="Enunciado">
          <input className="field" value={q.prompt} onChange={(e) => set('prompt', e.target.value)} />
        </Field>
        <Field label="Emoji">
          <input
            className="field text-center"
            maxLength={8}
            value={q.visualEmoji ?? ''}
            onChange={(e) => set('visualEmoji', e.target.value)}
          />
        </Field>
      </div>

      <KindFields q={q} onChange={onChange} />

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <Field label="Pista (opcional)" hint="Sem pista, o botão “Preciso de uma pista” não aparece.">
          <input className="field" value={q.hint} onChange={(e) => set('hint', e.target.value)} />
        </Field>
        <Field label="Explicação depois de acertar (opcional)">
          <input
            className="field"
            value={q.explanation ?? ''}
            onChange={(e) => set('explanation', e.target.value)}
          />
        </Field>
        <Field
          label={q.audioOnly ? 'Texto para ouvir (o que se dita)' : 'Texto para ouvir (opcional)'}
          hint="Lido em voz alta no botão “Ouvir”."
        >
          <input
            className="field"
            value={q.audioText ?? ''}
            onChange={(e) => set('audioText', e.target.value)}
          />
        </Field>
      </div>
    </div>
  );
};

export const LessonQuestionsEditor: React.FC<{
  questions: ExerciseQuestion[];
  onChange: (qs: ExerciseQuestion[]) => void;
}> = ({ questions: qs, onChange }) => {
  const [addKind, setAddKind] = useState<QuestionKind>('multiple_choice');
  const sections = [...new Set(qs.map((q) => q.section).filter(Boolean) as string[])];
  return (
    <Card
      title="Perguntas"
      subtitle={`${qs.length} pergunta(s). As unidades do Laboratório têm um só nível; cada pergunta escolhe o seu tipo.`}
    >
      {qs.map((q, i) => (
        <LessonQuestionEditor
          key={q.id || i}
          q={q}
          index={i}
          total={qs.length}
          sections={sections}
          onChange={(nq) => onChange(qs.map((x, j) => (j === i ? nq : x)))}
          onMove={(d) => {
            const j = i + d;
            if (j < 0 || j >= qs.length) return;
            const next = [...qs];
            [next[i], next[j]] = [next[j], next[i]];
            onChange(next);
          }}
          onRemove={() => onChange(qs.filter((_, j) => j !== i))}
        />
      ))}
      <div className="flex flex-wrap items-center gap-2">
        <select
          className="field max-w-xs"
          aria-label="Tipo da nova pergunta"
          value={addKind}
          onChange={(e) => setAddKind(e.target.value as QuestionKind)}
        >
          {QUESTION_KINDS.map((k) => (
            <option key={k} value={k}>
              {QUESTION_KIND_LABELS[k]}
            </option>
          ))}
        </select>
        <button
          type="button"
          className="btn btn-paper btn-sm"
          onClick={() => onChange([...qs, newLessonQuestion(addKind, qs.at(-1)?.section)])}
        >
          <Plus className="w-4 h-4" />
          Acrescentar pergunta
        </button>
      </div>
    </Card>
  );
};
