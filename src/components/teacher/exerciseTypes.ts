import type {
  ActivityMaterial,
  DifficultyLevel,
  ExerciseQuestion,
  ExerciseType,
  PedagogicalActivity,
  QuestionKind,
} from '../../types/pedagogical';

export const TYPE_LABELS: Record<ExerciseType, string> = {
  multiple_choice: 'Escolha múltipla',
  true_false: 'Verdadeiro ou falso',
  fill_blank: 'Completar',
  word_order: 'Ordenar palavras',
  sequence_order: 'Ordenar sequência',
  matching: 'Associar pares',
  guided_reading: 'Leitura guiada',
  guided_writing: 'Escrita guiada',
  lesson: 'Unidade do Laboratório',
};

/** Types whose questions can be written in the editor. */
export const EDITABLE_TYPES: ExerciseType[] = [
  'multiple_choice',
  'true_false',
  'fill_blank',
  'word_order',
  'sequence_order',
  'matching',
  'lesson',
];

/** The players a question of a Laboratório unit can use. */
export const QUESTION_KIND_LABELS: Record<QuestionKind, string> = {
  multiple_choice: 'Escolha múltipla',
  classify: 'Classificar (cada palavra no seu grupo)',
  type_answer: 'Escrever a resposta (ou ditado)',
  word_order: 'Ordenar palavras ou sílabas',
  sequence_order: 'Ordenar acontecimentos',
  open_answer: 'Resposta aberta (com resposta-modelo)',
};
export const QUESTION_KINDS = Object.keys(QUESTION_KIND_LABELS) as QuestionKind[];
const isKind = (t: string): t is QuestionKind => t in QUESTION_KIND_LABELS;

/** The player a question uses: its own kind in a lesson, else the activity type. */
export const kindOf = (q: ExerciseQuestion, type: ExerciseType): ExerciseType | QuestionKind =>
  type === 'lesson' ? q.kind ?? 'multiple_choice' : type;

export const isEditableType = (t: ExerciseType) => EDITABLE_TYPES.includes(t);

export const TRUE_FALSE_OPTIONS = ['Verdadeiro', 'Falso'];

export const LEVELS: DifficultyLevel[] = [1, 2, 3];

const randomId = () => Math.random().toString(36).slice(2, 8);

/** A new, empty question of a Laboratório unit. */
export const newLessonQuestion = (kind: QuestionKind, section?: string): ExerciseQuestion => {
  const base: ExerciseQuestion = { id: `q-${randomId()}`, kind, prompt: '', hint: '' };
  if (section) base.section = section;
  switch (kind) {
    case 'classify':
      return { ...base, categories: ['', ''], items: [{ text: '', category: 0 }, { text: '', category: 1 }] };
    case 'type_answer':
      return { ...base, acceptedAnswers: [''] };
    case 'open_answer':
      return { ...base, modelAnswer: '' };
    case 'word_order':
    case 'sequence_order':
      return { ...base, correctOrder: ['', ''] };
    default:
      return { ...base, options: ['', '', ''], correctAnswer: '' };
  }
};

export const newQuestion = (type: ExerciseType): ExerciseQuestion => {
  if (type === 'lesson') return newLessonQuestion('multiple_choice');
  const base = { id: `q-${randomId()}`, prompt: '', hint: '' };
  switch (type) {
    case 'true_false':
      return { ...base, options: [...TRUE_FALSE_OPTIONS], correctAnswer: 'Verdadeiro' };
    case 'word_order':
    case 'sequence_order':
      return { ...base, correctOrder: ['', ''] };
    case 'matching':
      return { ...base, pairs: [{ left: '', right: '' }, { left: '', right: '' }] };
    default:
      return { ...base, options: ['', '', ''], correctAnswer: '' };
  }
};

export const newActivity = (sortOrder: number): PedagogicalActivity => ({
  id: '',
  title: '',
  gameTitle: '',
  month: 'janeiro',
  competency: 'vocabulario',
  curriculumArea: 'Português',
  type: 'multiple_choice',
  pedagogicalObjective: '',
  simpleInstruction: '',
  demonstrationExample: '',
  levels: { 1: [newQuestion('multiple_choice')], 2: [], 3: [] },
  published: true,
  sortOrder,
});

const slug = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 32);

export const makeActivityId = (a: PedagogicalActivity) =>
  `${a.month.slice(0, 3)}-${slug(a.gameTitle || a.title) || 'exercicio'}-${randomId()}`;

/** Shuffles until the order differs from the correct one (when possible). */
function scramble(items: string[]): string[] {
  if (items.length < 2 || new Set(items).size < 2) return [...items];
  let out = [...items];
  for (let tries = 0; tries < 10; tries++) {
    out = [...items];
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [out[i], out[j]] = [out[j], out[i]];
    }
    if (out.some((x, i) => x !== items[i])) break;
  }
  return out;
}

const clean = (xs: string[] | undefined) =>
  (xs ?? []).map((x) => x.trim()).filter(Boolean);

/** Keeps only the fields the given type uses, trimmed, ready to save. */
export function normaliseQuestion(
  q: ExerciseQuestion,
  type: ExerciseType
): ExerciseQuestion {
  if (type === 'lesson') return normaliseLessonQuestion(q);
  const base: ExerciseQuestion = {
    id: q.id || `q-${randomId()}`,
    prompt: q.prompt.trim(),
    hint: q.hint.trim(),
  };
  if (q.visualEmoji?.trim()) base.visualEmoji = q.visualEmoji.trim();
  if (q.audioText?.trim()) base.audioText = q.audioText.trim();

  switch (type) {
    case 'true_false':
      return {
        ...base,
        options: [...TRUE_FALSE_OPTIONS],
        correctAnswer: TRUE_FALSE_OPTIONS.includes(q.correctAnswer ?? '')
          ? q.correctAnswer
          : 'Verdadeiro',
      };
    case 'word_order':
    case 'sequence_order': {
      const order = clean(q.correctOrder);
      return { ...base, correctOrder: order, scrambledItems: scramble(order) };
    }
    case 'matching':
      return {
        ...base,
        pairs: (q.pairs ?? [])
          .map((p) => ({ left: p.left.trim(), right: p.right.trim() }))
          .filter((p) => p.left || p.right),
      };
    case 'multiple_choice':
    case 'fill_blank':
      return {
        ...base,
        options: clean(q.options),
        correctAnswer: q.correctAnswer?.trim() ?? '',
      };
    default:
      // Guided reading/writing are not edited here: keep them as they are.
      return q;
  }
}

/** A question of a Laboratório unit: the fields of its kind, trimmed. */
function normaliseLessonQuestion(q: ExerciseQuestion): ExerciseQuestion {
  const kind: QuestionKind = q.kind && isKind(q.kind) ? q.kind : 'multiple_choice';
  // The common part, then what this kind needs (reusing the plain types).
  const common = normaliseQuestion({ ...q, kind: undefined }, kind === 'open_answer' || kind === 'classify' || kind === 'type_answer' ? 'guided_reading' : kind);
  const base: ExerciseQuestion = {
    id: q.id || `q-${randomId()}`,
    kind,
    prompt: q.prompt.trim(),
    hint: q.hint.trim(),
  };
  if (q.section?.trim()) base.section = q.section.trim();
  if (q.visualEmoji?.trim()) base.visualEmoji = q.visualEmoji.trim();
  if (q.audioText?.trim()) base.audioText = q.audioText.trim();
  if (q.explanation?.trim()) base.explanation = q.explanation.trim();

  switch (kind) {
    case 'multiple_choice':
      return { ...base, options: common.options, correctAnswer: common.correctAnswer };
    case 'word_order':
    case 'sequence_order': {
      const out: ExerciseQuestion = {
        ...base,
        correctOrder: common.correctOrder,
        // Keep the given shuffle while it still has the same pieces.
        scrambledItems: samePieces(q.scrambledItems, common.correctOrder)
          ? q.scrambledItems
          : common.scrambledItems,
      };
      if (kind === 'word_order' && q.joinWith === '') out.joinWith = '';
      const alts = (q.acceptedOrders ?? [])
        .map((o) => clean(o))
        .filter((o) => o.length > 0 && o.join(' ') !== (out.correctOrder ?? []).join(' '));
      if (alts.length) out.acceptedOrders = alts;
      return out;
    }
    case 'classify':
      return {
        ...base,
        categories: clean(q.categories),
        items: (q.items ?? [])
          .map((it) => ({ text: it.text.trim(), category: it.category }))
          .filter((it) => it.text),
      };
    case 'type_answer': {
      const out: ExerciseQuestion = { ...base, acceptedAnswers: clean(q.acceptedAnswers) };
      if (q.caseSensitive) out.caseSensitive = true;
      if (q.audioOnly) out.audioOnly = true;
      // Spaces next to the gap matter ("O " + ___ + " nadou"): not trimmed.
      if (q.blank && (q.blank.before.trim() || q.blank.after.trim())) {
        out.blank = { before: q.blank.before, after: q.blank.after };
      }
      return out;
    }
    case 'open_answer':
      return q.modelAnswer?.trim() ? { ...base, modelAnswer: q.modelAnswer.trim() } : base;
  }
}

const samePieces = (a: string[] | undefined, b: string[] | undefined) =>
  !!a && !!b && a.length === b.length && [...a].sort().join('\u0000') === [...b].sort().join('\u0000');

/** Drops empty fields of the lesson material; undefined when nothing is left. */
export function cleanMaterial(m: ActivityMaterial | undefined): ActivityMaterial | undefined {
  if (!m) return undefined;
  const out: ActivityMaterial = {};
  for (const [k, v] of Object.entries(m) as [keyof ActivityMaterial, unknown][]) {
    if (typeof v === 'string') {
      // Text keeps its line breaks; the rest is trimmed.
      const t = k === 'text' ? v.replace(/^\s+|\s+$/g, '') : v.trim();
      if (t) (out as Record<string, unknown>)[k] = t;
    } else if (Array.isArray(v)) {
      const list = clean(v as string[]);
      if (list.length) (out as Record<string, unknown>)[k] = list;
    } else if (typeof v === 'number') {
      (out as Record<string, unknown>)[k] = v;
    }
  }
  return Object.keys(out).length ? out : undefined;
}

/** True when the student has something to read before the questions. */
export const hasStudentMaterial = (m: ActivityMaterial | undefined) =>
  !!m &&
  Object.keys(m).some(
    (k) => !['teacherNote', 'colorGroup', 'badge', 'genre', 'highlightPattern', 'emoji'].includes(k)
  );

/** Problems in a lesson question; `where` names it. */
function lessonQuestionErrors(q: ExerciseQuestion, where: string): string[] {
  const e: string[] = [];
  if (!q.prompt) e.push(`${where}: falta o enunciado.`);
  switch (q.kind) {
    case 'multiple_choice':
      if ((q.options?.length ?? 0) < 2) e.push(`${where}: precisa de pelo menos 2 opções.`);
      if (!q.correctAnswer || !q.options?.includes(q.correctAnswer))
        e.push(`${where}: escolha qual é a opção certa.`);
      if (new Set(q.options).size !== q.options?.length) e.push(`${where}: há opções repetidas.`);
      break;
    case 'word_order':
    case 'sequence_order':
      if ((q.correctOrder?.length ?? 0) < 2)
        e.push(`${where}: precisa de pelo menos 2 elementos para ordenar.`);
      for (const alt of q.acceptedOrders ?? []) {
        if (!samePieces(alt, q.correctOrder))
          e.push(`${where}: a ordem alternativa “${alt.join(' ')}” não usa as mesmas peças.`);
      }
      break;
    case 'classify': {
      const cats = q.categories ?? [];
      if (cats.length < 2) e.push(`${where}: precisa de pelo menos 2 grupos.`);
      if (new Set(cats).size !== cats.length) e.push(`${where}: há grupos repetidos.`);
      if ((q.items?.length ?? 0) < 1) e.push(`${where}: acrescente palavras para classificar.`);
      if ((q.items ?? []).some((it) => it.category < 0 || it.category >= cats.length))
        e.push(`${where}: há palavras sem grupo escolhido.`);
      break;
    }
    case 'type_answer':
      if ((q.acceptedAnswers?.length ?? 0) < 1) e.push(`${where}: escreva a resposta certa.`);
      if (q.audioOnly && !q.audioText)
        e.push(`${where}: no ditado, escreva em “Texto para ouvir” o que o aluno ouve.`);
      break;
  }
  return e;
}

/** Problems that would make the exercise unplayable; empty when fine. */
export function validateActivity(a: PedagogicalActivity): string[] {
  const errors: string[] = [];
  if (!a.title.trim()) errors.push('Falta o título.');
  if (!a.simpleInstruction.trim()) errors.push('Falta a instrução para o aluno.');
  if (!isEditableType(a.type)) return errors;

  if (a.type === 'lesson') {
    // A Laboratório unit has a single level.
    const qs = a.levels[1] ?? [];
    if (qs.length === 0) errors.push('Acrescente pelo menos uma pergunta.');
    qs.forEach((raw, i) =>
      errors.push(...lessonQuestionErrors(normaliseLessonQuestion(raw), `Pergunta ${i + 1}`))
    );
    if (a.material?.highlightPattern) {
      try {
        new RegExp(a.material.highlightPattern, 'giu');
      } catch {
        errors.push('Material: as “letras a pintar” não são um padrão válido.');
      }
    }
    return errors;
  }

  for (const level of LEVELS) {
    const qs = a.levels[level];
    if (qs.length === 0) {
      errors.push(`Nível ${level}: acrescente pelo menos uma pergunta.`);
      continue;
    }
    qs.forEach((raw, i) => {
      const q = normaliseQuestion(raw, a.type);
      const where = `Nível ${level}, pergunta ${i + 1}`;
      if (!q.prompt) errors.push(`${where}: falta o enunciado.`);
      switch (a.type) {
        case 'multiple_choice':
        case 'fill_blank':
          if ((q.options?.length ?? 0) < 2)
            errors.push(`${where}: precisa de pelo menos 2 opções.`);
          if (!q.correctAnswer || !q.options?.includes(q.correctAnswer))
            errors.push(`${where}: escolha qual é a opção certa.`);
          if (new Set(q.options).size !== q.options?.length)
            errors.push(`${where}: há opções repetidas.`);
          break;
        case 'word_order':
        case 'sequence_order':
          if ((q.correctOrder?.length ?? 0) < 2)
            errors.push(`${where}: precisa de pelo menos 2 elementos para ordenar.`);
          break;
        case 'matching': {
          const pairs = q.pairs ?? [];
          if (pairs.length < 2) errors.push(`${where}: precisa de pelo menos 2 pares.`);
          if (pairs.some((p) => !p.left || !p.right))
            errors.push(`${where}: há pares incompletos.`);
          if (new Set(pairs.map((p) => p.left)).size !== pairs.length)
            errors.push(`${where}: há elementos da esquerda repetidos.`);
          break;
        }
      }
    });
  }
  return errors;
}

export const questionCount = (a: PedagogicalActivity) =>
  LEVELS.map((l) => a.levels[l]?.length ?? 0);
