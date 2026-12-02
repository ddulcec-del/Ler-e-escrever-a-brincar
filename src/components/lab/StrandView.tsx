import React, { useMemo, useState } from 'react';
import { Play } from 'lucide-react';
import { COLOR_GROUPS, LabStrandInfo } from '../../data/lab';
import type { ActivityResult, PedagogicalActivity } from '../../types/pedagogical';
import { bestResult } from '../../utils/progress';
import { Doodle } from '../Sketch';

interface StrandViewProps {
  strand: LabStrandInfo;
  /** All the activities the student can see; this page keeps its area's. */
  activities: PedagogicalActivity[];
  results: ActivityResult[];
  onLaunch: (activity: PedagogicalActivity) => void;
}

const Chip: React.FC<{
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
  className?: string;
}> = ({ active, onClick, children, className = '' }) => (
  <button
    type="button"
    onClick={onClick}
    aria-pressed={active}
    className={`inline-flex items-center gap-2 min-h-10 px-3 py-1.5 border-2 border-ink rounded-[3px] text-sm sm:text-base font-semibold transition-colors ${
      active ? 'bg-ink text-paper' : 'bg-sheet text-ink hover:bg-pencil/30'
    } ${className}`}
  >
    {children}
  </button>
);

/** "★ 9/11", or a tick for an old result without stars. */
const Score: React.FC<{ r: ReturnType<typeof bestResult>; className?: string }> = ({
  r,
  className = '',
}) =>
  !r.done ? null : r.stars !== undefined ? (
    <span
      className={`hand text-2xl font-bold text-ink tabular-nums whitespace-nowrap ${className}`}
      aria-label={`${r.stars} de ${r.total} estrelas`}
    >
      <span className="text-pencil [-webkit-text-stroke:1px_var(--color-ink)]">★</span>{' '}
      {r.stars}/{r.total}
    </span>
  ) : (
    <span className={`inline-flex items-center gap-1 hand text-2xl font-bold text-mark ${className}`}>
      <Doodle name="tick" className="w-5 h-5" strokeWidth={3.4} />
      feito
    </span>
  );

/**
 * One area of the Laboratório: Sílabas as a row of letter tiles, in order;
 * the others as cards, with filters by colour group or genre.
 */
export const StrandView: React.FC<StrandViewProps> = ({
  strand,
  activities,
  results,
  onLaunch,
}) => {
  const list = useMemo(
    () => activities.filter((a) => a.strand === strand.id),
    [activities, strand.id]
  );
  const [filter, setFilter] = useState<string>('todos');

  // Filters: the five colour groups (Casos de leitura) or the genres.
  const filters: { id: string; label: string; colour?: number }[] =
    strand.id === 'leitura'
      ? COLOR_GROUPS.map((label, i) => ({ id: String(i), label, colour: i })).filter((f) =>
          list.some((a) => a.material?.colorGroup === f.colour)
        )
      : strand.id === 'historias'
      ? [...new Set(list.map((a) => a.topic).filter(Boolean) as string[])].map((g) => ({
          id: g,
          label: g,
        }))
      : [];
  const shown = list.filter(
    (a) =>
      filter === 'todos' ||
      (strand.id === 'leitura' ? String(a.material?.colorGroup) === filter : a.topic === filter)
  );

  const done = list.filter((a) => bestResult(results, a.id).done).length;

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <div className="label-print">
            Laboratório de leitura e escrita · {strand.schoolYear}
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-ink mt-1">
            <span aria-hidden="true" className="mr-2">
              {strand.emoji}
            </span>
            {strand.label}
          </h1>
          <p className="text-base text-ink-soft mt-3 max-w-2xl">{strand.lead}</p>
        </div>
        {list.length > 0 && (
          <div className="text-sm font-semibold text-ink border-b-2 border-pencil pb-1 whitespace-nowrap">
            {done} de {list.length} feitas
          </div>
        )}
      </div>

      {list.length === 0 && (
        <p className="text-base text-ink-soft">
          Ainda não há exercícios nesta área. A tua professora pode acrescentá-los
          na Área da Professora.
        </p>
      )}

      {filters.length > 1 && (
        <div className="flex flex-wrap gap-2" role="group" aria-label="Filtrar">
          <Chip active={filter === 'todos'} onClick={() => setFilter('todos')}>
            Todos
          </Chip>
          {filters.map((f) => (
            <Chip
              key={f.id}
              active={filter === f.id}
              onClick={() => setFilter(f.id)}
              className={f.colour !== undefined ? `mk-${f.colour}` : ''}
            >
              {f.colour !== undefined && (
                <span
                  aria-hidden="true"
                  className="w-3.5 h-3.5 border border-ink rounded-[2px] bg-(--mk)"
                />
              )}
              {f.label}
            </Chip>
          ))}
        </div>
      )}

      {strand.id === 'silabas' ? (
        <ol className="grid grid-cols-[repeat(auto-fill,minmax(7.5rem,1fr))] gap-3">
          {shown.map((a, i) => {
            const r = bestResult(results, a.id);
            return (
              <li key={a.id}>
                <button
                  type="button"
                  onClick={() => onLaunch(a)}
                  aria-label={`Unidade ${i + 1}: ${a.gameTitle || a.title}`}
                  className={`mk-${a.material?.colorGroup ?? 0} group w-full h-full flex flex-col items-center gap-1 px-2 pt-3 pb-2 bg-sheet border-2 border-ink rounded-[3px] shadow-[3px_3px_0_0_var(--color-ink)] transition-transform hover:translate-x-px hover:translate-y-px hover:shadow-[2px_2px_0_0_var(--color-ink)]`}
                >
                  <span className="label-print tabular-nums">Unidade {i + 1}</span>
                  <span className="font-display text-3xl font-extrabold text-ink leading-none px-2 py-1 rounded-[3px] bg-(--mk) whitespace-nowrap">
                    {a.material?.badge ?? i + 1}
                  </span>
                  <span className="text-sm text-ink leading-snug text-center min-h-[2.5em]">
                    {a.gameTitle || a.title}
                  </span>
                  <Score r={r} className="!text-xl" />
                </button>
              </li>
            );
          })}
        </ol>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {shown.map((a) => {
            const r = bestResult(results, a.id);
            const colour = a.material?.colorGroup;
            return (
              <div
                key={a.id}
                className={`${colour !== undefined ? `mk-${colour}` : ''} sheet bg-sheet border border-edge flex flex-col overflow-hidden`}
              >
                {colour !== undefined && (
                  <div aria-hidden="true" className="h-2.5 bg-(--mk) border-b border-edge" />
                )}
                <div className="p-6 flex flex-col justify-between gap-5 flex-1">
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-3">
                      <span className="label-print">{a.topic}</span>
                      <Score r={r} className="-mt-1 shrink-0" />
                    </div>
                    <h2 className="text-xl font-bold text-ink">
                      {a.material?.emoji && (
                        <span aria-hidden="true" className="mr-2">
                          {a.material.emoji}
                        </span>
                      )}
                      {a.gameTitle || a.title}
                    </h2>
                    <p className="text-sm text-ink-soft">{a.pedagogicalObjective}</p>
                  </div>
                  <div>
                    <button
                      type="button"
                      onClick={() => onLaunch(a)}
                      className="btn btn-pen btn-sm"
                    >
                      <Play className="w-4 h-4" />
                      <span>{r.done ? 'Praticar outra vez' : 'Praticar'}</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
