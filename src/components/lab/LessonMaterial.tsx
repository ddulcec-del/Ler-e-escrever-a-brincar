import React, { useState } from 'react';
import { ChevronDown, Volume2 } from 'lucide-react';
import type { ActivityMaterial } from '../../types/pedagogical';
import { isSpeechSupported, speakPt, stopSpeaking } from '../../utils/speech';

/* ------------------------------------------------------------------ text */

const escapeRx = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** The regex that finds what to paint: whole target words, or letters. */
function paintRegex(words?: string[], pattern?: string): RegExp | null {
  try {
    if (words?.length) {
      const alt = [...words]
        .sort((a, b) => b.length - a.length)
        .map(escapeRx)
        .join('|');
      return new RegExp(`(?<![\\p{L}\\p{M}])(?:${alt})(?![\\p{L}\\p{M}])`, 'gu');
    }
    if (pattern) return new RegExp(pattern, 'giu');
  } catch {
    // An older browser without lookbehind: show the text unpainted.
  }
  return null;
}

/** Text with the target letters or words painted with the highlighter. */
export function paint(
  text: string,
  opts: { words?: string[]; pattern?: string; on: boolean }
): React.ReactNode {
  const rx = opts.on ? paintRegex(opts.words, opts.pattern) : null;
  if (!rx) return text;
  const out: React.ReactNode[] = [];
  let last = 0;
  for (const m of text.matchAll(rx)) {
    if (!m[0]) continue;
    const at = m.index ?? 0;
    if (at > last) out.push(text.slice(last, at));
    out.push(
      <mark key={at} className="lab">
        {m[0]}
      </mark>
    );
    last = at + m[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

/** **bold** → <strong>; everything else is plain text. */
export function Rich({ text }: { text: string }) {
  return (
    <>
      {text.split(/(\*\*[^*]+\*\*)/g).map((part, i) =>
        part.startsWith('**') && part.endsWith('**') ? (
          <strong key={i} className="font-bold">
            {part.slice(2, -2)}
          </strong>
        ) : (
          <React.Fragment key={i}>{part}</React.Fragment>
        )
      )}
    </>
  );
}

/** Splits into sentences, keeping closing quotes with their sentence. */
function sentences(line: string): string[] {
  const m = line.match(/[^.!?…]+[.!?…]+["»”]?\s*/g);
  return m && m.join('') === line ? m : [line];
}

/**
 * A text where each sentence can be tapped to hear it. Line breaks are
 * kept, so poems and letters keep their shape.
 */
export const ReadableText: React.FC<{
  text: string;
  words?: string[];
  pattern?: string;
  highlight: boolean;
  canSpeak: boolean;
  className?: string;
}> = ({ text, words, pattern, highlight, canSpeak, className = '' }) => {
  const [saying, setSaying] = useState<string | null>(null);

  const say = (key: string, s: string) => {
    if (!canSpeak) return;
    if (saying === key) {
      stopSpeaking();
      setSaying(null);
      return;
    }
    setSaying(key);
    speakPt(s.trim(), { rate: 0.85, onEnd: () => setSaying((k) => (k === key ? null : k)) });
  };

  return (
    <p className={className}>
      {text.split('\n').map((line, li) => (
        <React.Fragment key={li}>
          {li > 0 && <br />}
          {sentences(line).map((s, si) => {
            const key = `${li}-${si}`;
            return (
              <span
                key={key}
                className={`say-sentence ${saying === key ? 'is-saying' : ''}`}
                {...(canSpeak
                  ? {
                      role: 'button',
                      tabIndex: 0,
                      title: 'Toca para ouvir esta frase',
                      onClick: () => say(key, s),
                      onKeyDown: (e: React.KeyboardEvent) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          say(key, s);
                        }
                      },
                    }
                  : {})}
              >
                {paint(s, { words, pattern, on: highlight })}
              </span>
            );
          })}
        </React.Fragment>
      ))}
    </p>
  );
};

/* -------------------------------------------------------------- material */

const ListenButton: React.FC<{ label: string; text: string; small?: boolean }> = ({
  label,
  text,
  small,
}) => (
  <button
    type="button"
    onClick={() => speakPt(text, { rate: 0.85 })}
    className={`btn-listen max-w-full !whitespace-normal text-left ${small ? '!py-0.5 !text-sm [&>svg:first-child]:!w-7 [&>svg:first-child]:!h-7 [&>svg:first-child]:!p-1' : ''}`}
  >
    <Volume2 />
    <span>{label}</span>
  </button>
);

const Heading: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div className="label-print mb-2">{children}</div>
);

/**
 * What a Laboratório unit shows before its questions: the rule, the key
 * word, syllables, words and sentences to read, and the text. It folds
 * away so the questions stay close on small screens.
 */
export const LessonMaterial: React.FC<{
  material: ActivityMaterial;
  audioEnabled: boolean;
  highlight: boolean;
  /** Folded when the student comes back to it after the first question. */
  defaultOpen?: boolean;
}> = ({ material: m, audioEnabled, highlight, defaultOpen = true }) => {
  const [open, setOpen] = useState(defaultOpen);
  const canSpeak = audioEnabled && isSpeechSupported();
  const hl = { pattern: m.highlightPattern, on: highlight };
  const plain = (w: string) => w.replace(/-/g, '');
  const hasText = Boolean(m.text);

  return (
    <section
      className={`mk-${m.colorGroup ?? 0} bg-sheet border-2 border-ink rounded-[3px] shadow-[4px_4px_0_0_color-mix(in_srgb,var(--color-ink)_14%,transparent)]`}
    >
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="w-full flex items-center justify-between gap-3 px-4 sm:px-6 py-3 text-left"
      >
        <span className="flex items-center gap-3 min-w-0">
          {m.emoji && (
            <span aria-hidden="true" className="text-3xl leading-none">
              {m.emoji}
            </span>
          )}
          <span className="hand text-3xl font-bold text-pen leading-none">
            {open ? 'Ler primeiro' : hasText ? 'Ver o texto outra vez' : 'Ver a explicação outra vez'}
          </span>
        </span>
        <ChevronDown
          className={`w-6 h-6 shrink-0 text-ink transition-transform ${open ? 'rotate-180' : ''}`}
        />
      </button>

      {open && (
        <div className="px-4 sm:px-6 pb-6 pt-1 space-y-6 border-t-2 border-dashed border-ink/30">
          {m.rule && (
            <p className="mt-4 text-lg text-ink bg-[color-mix(in_srgb,var(--mk)_45%,transparent)] border-l-[5px] border-ink/70 px-4 py-3 rounded-r-[3px]">
              <Rich text={m.rule} />
            </p>
          )}

          {m.keyWord && (
            <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
              <span className="label-print">Palavra-chave</span>
              <button
                type="button"
                disabled={!canSpeak}
                onClick={() => speakPt(m.keyWord!, { rate: 0.8 })}
                className="font-display text-4xl sm:text-5xl font-extrabold text-ink px-2 rounded-[3px] enabled:hover:bg-pencil/30"
                title={canSpeak ? 'Toca para ouvir' : undefined}
              >
                {paint(m.keyWord, hl)}
              </button>
            </div>
          )}
          {m.analysis && (
            <p className="text-lg text-ink-soft">
              <strong className="text-ink">Análise:</strong> {m.analysis}
            </p>
          )}
          {m.note && (
            <p className="text-base text-ink border border-dashed border-ink/50 rounded-[3px] px-4 py-2.5">
              {m.note}
            </p>
          )}

          {m.syllableFamily && (
            <div>
              <Heading>Família silábica</Heading>
              <ul className="flex flex-wrap gap-2">
                {m.syllableFamily.map((f) => (
                  <li
                    key={f}
                    className="font-display text-2xl font-bold px-3 py-1 border-2 border-ink rounded-[3px] bg-paper"
                  >
                    {paint(f, hl)}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {m.words && (
            <div>
              <Heading>Palavras {canSpeak && '· toca para ouvir'}</Heading>
              <div className="flex flex-wrap gap-x-2 gap-y-1">
                {m.words.map((w, i) => (
                  <button
                    key={`${w}-${i}`}
                    type="button"
                    disabled={!canSpeak}
                    onClick={() => speakPt(plain(w), { rate: 0.8 })}
                    className="text-2xl px-2 py-1 rounded-[3px] border-2 border-transparent enabled:hover:border-ink enabled:hover:bg-pencil/20"
                  >
                    {paint(w, hl)}
                  </button>
                ))}
              </div>
            </div>
          )}

          {m.sentences && (
            <div>
              <Heading>Frases</Heading>
              <ul className="space-y-2">
                {m.sentences.map((s) => (
                  <li key={s} className="flex flex-wrap items-center gap-x-3 gap-y-1 text-2xl">
                    <span>{paint(s, hl)}</span>
                    {canSpeak && <ListenButton label="Ouvir" text={s} small />}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {m.text && (
            <div className="relative bg-paper border-2 border-ink rounded-[3px] pl-8 sm:pl-12 pr-4 sm:pr-6 pt-3 pb-4">
              <span
                aria-hidden="true"
                className="absolute left-4 sm:left-7 top-0 bottom-0 w-px bg-mark/60"
              />
              {m.textTitle && (
                <div className="hand text-2xl font-bold text-ink">Texto: {m.textTitle}</div>
              )}
              <ReadableText
                text={m.text}
                words={m.targetWords}
                pattern={m.highlightPattern}
                highlight={highlight}
                canSpeak={canSpeak}
                className="ruled-paper text-xl sm:text-[1.4rem] font-medium text-ink"
              />
              {canSpeak && (
                <div className="pt-3">
                  <ListenButton label="Ouvir o texto" text={m.text.replace(/\n/g, ' ')} />
                </div>
              )}
            </div>
          )}

          {m.targetWords && (
            <p className="text-base text-ink-soft">
              <strong className="text-ink">Palavras a treinar:</strong>{' '}
              {m.targetWords.join(', ')}.
            </p>
          )}
          {m.thinkAbout && (
            <p className="text-lg text-ink">
              <span className="hand text-2xl font-bold text-pen mr-2">Para pensar:</span>
              {m.thinkAbout}
            </p>
          )}
        </div>
      )}
    </section>
  );
};
