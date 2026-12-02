import React, { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import type { ExerciseQuestion } from '../../types/pedagogical';
import { Doodle } from '../Sketch';

/**
 * Players for the question kinds the Laboratório brought in. Each one
 * tells the activity window what happened: a wrong try (with an optional
 * message), or that the question is solved.
 */
export interface QuestionPlayerProps {
  question: ExerciseQuestion;
  solved: boolean;
  onWrong: (message?: string) => void;
  onSolved: () => void;
  /** Clears the last feedback while the student keeps working. */
  onProgress: () => void;
}

/* ---------------------------------------------------------- classify */

/** Put each word in its category (common or proper noun, verb or not…). */
export const ClassifyQuestion: React.FC<QuestionPlayerProps> = ({
  question,
  solved,
  onWrong,
  onSolved,
  onProgress,
}) => {
  const items = question.items ?? [];
  const categories = question.categories ?? [];
  const [placed, setPlaced] = useState<Record<number, boolean>>({});
  const [wrong, setWrong] = useState<Record<number, number>>({});

  const pick = (item: number, category: number) => {
    if (solved || placed[item]) return;
    if (items[item].category === category) {
      const next = { ...placed, [item]: true };
      setPlaced(next);
      setWrong((w) => {
        const { [item]: _gone, ...rest } = w;
        return rest;
      });
      if (items.every((_, i) => next[i])) onSolved();
      else onProgress();
    } else {
      setWrong((w) => ({ ...w, [item]: category }));
      onWrong();
    }
  };

  return (
    <div className="space-y-1">
      <p className="text-base text-ink-soft pb-2">
        Toca, em cada linha, na resposta certa para a palavra.
      </p>
      <ul className="border-t-2 border-dashed border-ink/30">
        {items.map((it, i) => (
          <li
            key={`${it.text}-${i}`}
            className="flex flex-col sm:flex-row sm:items-center gap-x-4 gap-y-2 py-3 border-b-2 border-dashed border-ink/30"
          >
            <span className="text-xl font-bold text-ink sm:w-44 sm:shrink-0 break-words">
              {it.text}
            </span>
            {placed[i] ? (
              <span className="inline-flex items-center gap-2 self-start px-3 py-1.5 border-2 border-good bg-good/15 rounded-[3px] text-lg font-semibold text-ink">
                <Doodle name="tick" className="w-6 h-6 text-good" strokeWidth={5} />
                {categories[it.category]}
              </span>
            ) : (
              <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-2">
                {categories.map((c, ci) => {
                  const isWrong = wrong[i] === ci;
                  return (
                    <button
                      key={c}
                      type="button"
                      disabled={solved}
                      onClick={() => pick(i, ci)}
                      className={`min-h-11 px-3 py-1.5 border-2 rounded-[3px] text-lg font-semibold text-left sm:text-center transition-colors ${
                        isWrong
                          ? 'bg-eraser/20 border-dashed border-ink/50 text-ink-soft line-through decoration-2'
                          : 'bg-sheet border-ink text-ink hover:bg-pencil/30'
                      }`}
                    >
                      {c}
                    </button>
                  );
                })}
              </div>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
};

/* ------------------------------------------------------- type answer */

const normalise = (s: string, caseSensitive: boolean) => {
  const t = s.normalize('NFC').trim().replace(/\s+/g, ' ').replace(/\.$/, '');
  return caseSensitive ? t : t.toLocaleLowerCase('pt-PT');
};

/**
 * Write the answer: a word in the gap of a sentence, a dictated word, or a
 * short sentence. A final full stop doesn't matter; capitals only matter
 * when that is what the question practises.
 */
export const TypeAnswerQuestion: React.FC<
  QuestionPlayerProps & {
    /** Ortografia "modo ditado": only the sound, no sentence. */
    dictation: boolean;
  }
> = ({ question, solved, onWrong, onSolved, onProgress, dictation }) => {
  const [value, setValue] = useState('');
  const [tries, setTries] = useState(0);
  const [state, setState] = useState<'idle' | 'right' | 'wrong'>('idle');
  const accepted = question.acceptedAnswers ?? [];
  const cs = Boolean(question.caseSensitive);
  const blank = question.blank;
  const hideSentence = Boolean(question.audioOnly) || (dictation && blank);

  const check = () => {
    if (solved) return;
    if (!value.trim()) {
      onWrong('Escreve a tua resposta primeiro.');
      return;
    }
    if (accepted.some((a) => normalise(a, cs) === normalise(value, cs))) {
      setState('right');
      onSolved();
      return;
    }
    const n = tries + 1;
    setTries(n);
    setState('wrong');
    onWrong(
      n >= 2
        ? `A resposta certa é «${accepted[0]}». Escreve-a e verifica.`
        : 'Quase! Lê com calma e tenta outra vez.'
    );
  };

  const input = (
    <input
      type="text"
      value={value}
      onChange={(e) => {
        setValue(e.target.value);
        if (state === 'wrong') {
          setState('idle');
          onProgress();
        }
      }}
      onKeyDown={(e) => {
        if (e.key === 'Enter') check();
      }}
      readOnly={solved}
      autoComplete="off"
      autoCapitalize="off"
      autoCorrect="off"
      spellCheck={false}
      aria-label={blank && !hideSentence ? 'Palavra que falta' : 'A tua resposta'}
      className={`answer-input ${
        blank && !hideSentence ? 'w-40 sm:w-48 text-center mx-1' : 'w-full sm:w-[26rem]'
      } ${state === 'right' ? 'is-right' : state === 'wrong' ? 'is-wrong' : ''}`}
    />
  );

  return (
    <div className="space-y-4">
      {blank && !hideSentence ? (
        <p className="text-xl sm:text-2xl leading-[2.4] text-ink">
          {blank.before}
          {input}
          {blank.after}
        </p>
      ) : (
        <div className="space-y-2">
          {hideSentence && (
            <p className="text-base text-ink-soft">
              {blank ? 'Escreve a palavra que ouviste na frase.' : 'Escreve a palavra que ouviste.'}
            </p>
          )}
          {input}
        </div>
      )}
      {!solved && (
        <button type="button" onClick={check} className="btn btn-pen">
          Verificar
        </button>
      )}
    </div>
  );
};

/* ------------------------------------------------------- open answer */

/**
 * A personal or written answer: not marked. The student writes it (here or
 * in the notebook) and compares it with the model answer.
 */
export const OpenAnswerQuestion: React.FC<
  QuestionPlayerProps & { text: string; onText: (t: string) => void }
> = ({ question, solved, onSolved, text, onText }) => {
  const [shown, setShown] = useState(solved);
  return (
    <div className="space-y-4">
      <div>
        <label htmlFor={`open-${question.id}`} className="label-print block mb-1.5">
          A tua resposta (podes escrever aqui ou no caderno)
        </label>
        <textarea
          id={`open-${question.id}`}
          rows={3}
          value={text}
          onChange={(e) => onText(e.target.value)}
          className="ruled-paper block w-full rounded-[3px] border-2 border-ink bg-sheet text-ink px-4 py-0 text-xl font-medium focus:outline-none focus:border-pen"
        />
      </div>
      <button
        type="button"
        onClick={() => {
          setShown((s) => !s);
          if (!solved) onSolved();
        }}
        className="btn btn-paper btn-sm"
        aria-expanded={shown}
      >
        {shown ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
        {shown ? 'Esconder a resposta' : 'Ver resposta'}
      </button>
      {shown && question.modelAnswer && (
        <p className="text-lg text-ink bg-good/15 border-2 border-good rounded-[3px] px-4 py-3">
          <span className="hand text-2xl font-bold mr-2">Resposta:</span>
          {question.modelAnswer}
        </p>
      )}
    </div>
  );
};

/* ---------------------------------------------------------- answer key */

/** The right answer in words, for the teacher's "Ver soluções". */
export function answerKey(q: ExerciseQuestion, kind: string): string {
  switch (kind) {
    case 'classify':
      return (q.items ?? [])
        .map((it) => `${it.text} → ${q.categories?.[it.category] ?? '?'}`)
        .join(' · ');
    case 'type_answer':
      return (q.acceptedAnswers ?? []).join(' / ');
    case 'open_answer':
      return q.modelAnswer ?? '(resposta pessoal)';
    case 'word_order':
    case 'sequence_order':
      return [q.correctOrder ?? [], ...(q.acceptedOrders ?? [])]
        .map((o) => o.join(kind === 'sequence_order' ? ' → ' : q.joinWith ?? ' '))
        .join('  ou  ');
    case 'matching':
      return (q.pairs ?? []).map((p) => `${p.left} → ${p.right}`).join(' · ');
    case 'guided_reading':
      return q.comprehensionCheck?.answer ?? '';
    case 'guided_writing':
      return '(texto livre)';
    default:
      return q.correctAnswer ?? '';
  }
}
