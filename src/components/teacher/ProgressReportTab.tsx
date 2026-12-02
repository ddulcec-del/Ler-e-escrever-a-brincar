import React, { useState } from 'react';
import { Copy, Printer } from 'lucide-react';
import {
  COMPETENCIES,
  INTERVENTION_PROFILES,
  MEDALS_CATALOG,
} from '../../data/curriculumData';
import { LAB_STRANDS } from '../../data/lab';
import * as db from '../../lib/db';
import type {
  ActivityResult,
  FinalReport,
  IndividualPlan,
  PedagogicalActivity,
  StudentProfile,
} from '../../types/pedagogical';
import { monthName } from '../../utils/months';
import {
  attemptsPerQuestion,
  computeMedals,
  computePoints,
  formatDate,
  isStoryResult,
} from '../../utils/progress';
import { LEVEL_NAMES } from './PlanTab';
import type { StudentRecords } from './StudentDetail';
import { EditOnly, ReadOnlyFields } from './access';
import { Card, ErrorText, Field, errorMessage, useSaver } from './ui';

interface ProgressReportTabProps {
  student: StudentProfile;
  plan: IndividualPlan;
  results: ActivityResult[];
  records: StudentRecords;
  activities: PedagogicalActivity[];
  onRecordsChanged: () => Promise<void>;
}

const AUTONOMY = ['Autónomo', 'Com apoio parcial', 'Com apoio total'] as const;

const fmtAttempts = (v: number | null) =>
  v === null ? '–' : v.toFixed(1).replace('.', ',');

function competencyRows(results: ActivityResult[], records: StudentRecords, plan: IndividualPlan) {
  return COMPETENCIES.map((c) => {
    const rs = results.filter((r) => r.competency === c.id);
    return {
      competency: c,
      priority: plan.priorityCompetencies.includes(c.id),
      initial: records.assessment?.ratings[c.id],
      count: rs.length,
      attempts: attemptsPerQuestion(rs),
      autonomous: rs.filter((r) => r.autonomyDegree === 'Autónomo').length,
    };
  }).filter((row) => row.priority || row.count > 0 || row.initial);
}

type ContentStatus = 'A observar' | 'Reforçar' | 'Em progresso' | 'Consolidado';

/**
 * Same thresholds as the Laboratório's own record: fewer than 3 questions
 * is too little to judge; under 60 % right at the first try needs more
 * work; 85 % or more is consolidated.
 */
function statusOf(ok: number, total: number): ContentStatus {
  if (total < 3) return 'A observar';
  const pct = (100 * ok) / total;
  return pct < 60 ? 'Reforçar' : pct >= 85 ? 'Consolidado' : 'Em progresso';
}

/**
 * One row per exercise done, from its latest go (how the student is doing
 * now), grouped by area. Only results that know the first-try score count.
 */
function contentRows(results: ActivityResult[], activities: PedagogicalActivity[]) {
  const latest = new Map<string, ActivityResult>();
  const times = new Map<string, number>();
  for (const r of results) {
    if (r.firstTryCorrect === undefined || r.totalCount === 0) continue;
    times.set(r.activityId, (times.get(r.activityId) ?? 0) + 1);
    const prev = latest.get(r.activityId);
    if (!prev || prev.date < r.date) latest.set(r.activityId, r);
  }
  const groups = [
    ...LAB_STRANDS.map((st) => ({ id: st.id as string, label: `Laboratório · ${st.label}` })),
    { id: 'mensal', label: 'Planificação mensal' },
  ];
  const rows = [...latest.values()].map((r) => {
    const a = activities.find((x) => x.id === r.activityId);
    const ok = r.firstTryCorrect ?? 0;
    return {
      id: r.activityId,
      group: a?.strand ?? 'mensal',
      order: a?.sortOrder ?? 0,
      content: a?.topic ?? r.activityTitle,
      ok,
      total: r.totalCount,
      pct: Math.round((100 * ok) / r.totalCount),
      status: statusOf(ok, r.totalCount),
      times: times.get(r.activityId) ?? 1,
      date: r.date,
    };
  });
  return groups
    .map((g) => ({
      ...g,
      rows: rows.filter((r) => r.group === g.id).sort((a, b) => a.order - b.order),
    }))
    .filter((g) => g.rows.length > 0);
}

const STATUS_CLASS: Record<ContentStatus, string> = {
  'A observar': 'bg-edge/60 text-ink-soft',
  Reforçar: 'bg-eraser/30 text-mark',
  'Em progresso': 'bg-pencil/30 text-ink',
  Consolidado: 'bg-good/20 text-good',
};

function contentSummary(student: StudentProfile, groups: ReturnType<typeof contentRows>) {
  const lines = [
    `${student.name} — progresso por conteúdo (${formatDate(new Date().toISOString())})`,
    'Certas à primeira tentativa, na última vez que fez cada exercício.',
  ];
  for (const g of groups) {
    lines.push('', g.label);
    for (const r of g.rows) {
      lines.push(`- ${r.content}: ${r.ok}/${r.total} (${r.pct}%) ${r.status}`);
    }
  }
  const refor = groups.flatMap((g) => g.rows.filter((r) => r.status === 'Reforçar'));
  if (refor.length) lines.push('', `Para reforçar: ${refor.map((r) => r.content).join('; ')}.`);
  return lines.join('\n');
}

/** Progress review plus the end-of-year report (screen and print). */
export const ProgressReportTab: React.FC<ProgressReportTabProps> = ({
  student,
  plan,
  results,
  records,
  activities,
  onRecordsChanged,
}) => {
  const [report, setReport] = useState<FinalReport>(
    records.report ?? { studentId: student.id, strategies: '', continuity: '' }
  );
  const [error, setError] = useState<string | null>(null);
  const saver = useSaver();

  const rows = competencyRows(results, records, plan);
  const contents = contentRows(results, activities);
  const toReinforce = contents.flatMap((g) => g.rows.filter((r) => r.status === 'Reforçar'));
  const [copied, setCopied] = useState<string | null>(null);
  const medals = computeMedals(results);

  const copySummary = async () => {
    try {
      await navigator.clipboard.writeText(contentSummary(student, contents));
      setCopied('Resumo copiado.');
    } catch {
      setCopied('Não foi possível copiar neste navegador.');
    }
  };

  const saveReport = () =>
    saver.run(async () => {
      await db.saveReport(report);
      await onRecordsChanged();
    });

  const removeWord = async (id: string, word: string) => {
    if (!window.confirm(`Apagar “${word}” do glossário?`)) return;
    try {
      await db.deleteGlossaryEntry(id);
      await onRecordsChanged();
    } catch (e) {
      setError(errorMessage(e));
    }
  };

  return (
    <>
      <div className="no-print space-y-6">
        <Card title="Resumo">
          <dl className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
            <Stat label="Atividades" value={results.length} />
            <Stat label="Pontos" value={computePoints(results)} />
            <Stat label="Medalhas" value={`${medals.length}/${MEDALS_CATALOG.length}`} />
            <Stat
              label="Tentativas por pergunta"
              value={fmtAttempts(attemptsPerQuestion(results))}
              hint="1,0 = tudo certo à primeira"
            />
            <Stat label="Pistas usadas" value={results.reduce((n, r) => n + r.hintsUsed, 0)} />
            <Stat label="Sumários" value={records.sessions.length} />
          </dl>
          {results.length > 0 && (
            <p className="text-sm text-ink-soft">
              Autonomia nas atividades:{' '}
              {AUTONOMY.map(
                (a) => `${a} ${results.filter((r) => r.autonomyDegree === a).length}`
              ).join(' · ')}
            </p>
          )}
        </Card>

        <Card
          title="Por competência"
          subtitle="Avaliação inicial comparada com o trabalho feito na plataforma."
        >
          <CompetencyTable rows={rows} />
        </Card>

        <Card
          title="Por conteúdo"
          subtitle="Perguntas certas à primeira tentativa, na última vez que o aluno fez cada exercício. Mostra que conteúdos pedem reforço."
          actions={
            contents.length > 0 && (
              <button type="button" className="btn btn-paper btn-sm" onClick={copySummary}>
                <Copy className="w-4 h-4" />
                Copiar resumo
              </button>
            )
          }
        >
          {copied && <p role="status" className="text-sm font-semibold text-good">{copied}</p>}
          {contents.length === 0 ? (
            <p className="text-ink-soft">
              Ainda não há registos por conteúdo. Aparecem quando o aluno fizer
              exercícios (os do Laboratório e os outros, a partir de agora).
            </p>
          ) : (
            <div className="space-y-5">
              {toReinforce.length > 0 && (
                <p className="border-l-4 border-mark bg-eraser/15 px-4 py-2.5 text-sm">
                  <strong>Para reforçar:</strong>{' '}
                  {toReinforce.map((r) => r.content).join('; ')}.
                </p>
              )}
              {contents.map((g) => (
                <div key={g.id} className="space-y-1.5">
                  <h3 className="label-print">{g.label}</h3>
                  <ContentTable rows={g.rows} />
                </div>
              ))}
              <p className="text-xs text-ink-soft">
                A observar: menos de 3 perguntas · Reforçar: menos de 60 % ·
                Em progresso: 60 a 84 % · Consolidado: 85 % ou mais.
              </p>
            </div>
          )}
        </Card>

        <Card title="Histórico de atividades">
          {results.length === 0 ? (
            <p className="text-ink-soft">Ainda não há atividades feitas.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm border-collapse">
                <thead>
                  <tr className="border-b-[1.6px] border-ink text-left">
                    <th className="py-2 pr-4">Data</th>
                    <th className="py-2 pr-4">Atividade</th>
                    <th className="py-2 pr-4">Mês</th>
                    <th className="py-2 pr-4">Nível</th>
                    <th className="py-2 pr-4">Tentativas</th>
                    <th className="py-2 pr-4">Pistas</th>
                    <th className="py-2">Autonomia</th>
                  </tr>
                </thead>
                <tbody>
                  {results.map((r) => (
                    <tr key={r.id} className="border-b border-edge">
                      <td className="py-2 pr-4 tabular-nums whitespace-nowrap">
                        {formatDate(r.date)}
                      </td>
                      <td className="py-2 pr-4">
                        <span className="font-semibold">{r.activityTitle}</span>
                        {r.notes && (
                          <p className="mt-1 text-ink-soft whitespace-pre-line">
                            <span className="font-bold text-ink">
                              {isStoryResult(r) ? 'Reconto: ' : 'Respostas escritas: '}
                            </span>
                            {r.notes}
                          </p>
                        )}
                      </td>
                      <td className="py-2 pr-4">{monthName(r.month)}</td>
                      <td className="py-2 pr-4 tabular-nums">{r.difficultyLevel}</td>
                      <td className="py-2 pr-4 tabular-nums">
                        {r.attempts} / {r.totalCount}
                      </td>
                      <td className="py-2 pr-4 tabular-nums">{r.hintsUsed}</td>
                      <td className="py-2">{r.autonomyDegree}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        <Card
          title="Glossário do aluno"
          subtitle="Palavras que o aluno guardou em “O meu progresso”."
        >
          {records.glossary.length === 0 ? (
            <p className="text-ink-soft">Ainda não há palavras.</p>
          ) : (
            <ul className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {records.glossary.map((g) => (
                <li key={g.id} className="flex items-start justify-between gap-3 border border-edge rounded-[2px] p-3">
                  <div>
                    <div className="font-bold">{g.word}</div>
                    <div className="text-sm text-ink-soft">{g.meaning}</div>
                    {g.example && <div className="text-sm italic text-ink-soft">“{g.example}”</div>}
                  </div>
                  <EditOnly>
                    <button
                      type="button"
                      className="text-xs font-bold text-mark underline underline-offset-4"
                      onClick={() => removeWord(g.id, g.word)}
                    >
                      Apagar
                    </button>
                  </EditOnly>
                </li>
              ))}
            </ul>
          )}
          <ErrorText error={error} />
        </Card>

        <Card
          title="Relatório final"
          subtitle="O relatório impresso junta a ficha, a avaliação inicial, o plano, os sumários, o progresso e este texto."
          actions={
            <button type="button" className="btn btn-pencil btn-sm" onClick={() => window.print()}>
              <Printer className="w-4 h-4" />
              Imprimir / PDF
            </button>
          }
        >
          <ReadOnlyFields>
          <Field label="Estratégias eficazes">
            <textarea
              className="field"
              rows={4}
              value={report.strategies}
              onChange={(e) => setReport((r) => ({ ...r, strategies: e.target.value }))}
            />
          </Field>
          <Field label="Necessidades de continuidade e propostas">
            <textarea
              className="field"
              rows={4}
              value={report.continuity}
              onChange={(e) => setReport((r) => ({ ...r, continuity: e.target.value }))}
            />
          </Field>
          </ReadOnlyFields>
          <div className="flex flex-wrap items-center gap-3">
            <EditOnly>
              <button type="button" className="btn btn-pen btn-sm" onClick={saveReport} disabled={saver.saving}>
                Guardar relatório
              </button>
            </EditOnly>
            {saver.status ??
              (records.report?.updatedAt && (
                <span className="text-sm text-ink-soft">
                  Guardado a {formatDate(records.report.updatedAt)}
                </span>
              ))}
          </div>
        </Card>
      </div>

      <PrintableReport
        student={student}
        plan={plan}
        results={results}
        records={records}
        activities={activities}
        report={report}
        rows={rows}
      />
    </>
  );
};

const ContentTable: React.FC<{ rows: ReturnType<typeof contentRows>[number]['rows'] }> = ({
  rows,
}) => (
  <div className="overflow-x-auto">
    <table className="w-full min-w-[34rem] text-sm border-collapse">
      <thead>
        <tr className="border-b-[1.6px] border-ink text-left">
          <th className="py-1.5 pr-4">Conteúdo</th>
          <th className="py-1.5 pr-4">Certas à 1.ª</th>
          <th className="py-1.5 pr-4 w-40">%</th>
          <th className="py-1.5 pr-4">Estado</th>
          <th className="py-1.5">Vezes</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((r) => (
          <tr key={r.id} className="border-b border-edge break-inside-avoid">
            <td className="py-1.5 pr-4 font-semibold">{r.content}</td>
            <td className="py-1.5 pr-4 tabular-nums whitespace-nowrap">
              {r.ok}/{r.total}
            </td>
            <td className="py-1.5 pr-4">
              <span className="flex items-center gap-2">
                <span
                  className="block h-2.5 flex-1 min-w-16 border border-ink rounded-[2px] overflow-hidden bg-sheet"
                  aria-hidden="true"
                >
                  <span
                    className={`block h-full ${r.pct < 60 ? 'bg-eraser' : 'bg-good'}`}
                    style={{ width: `${r.pct}%` }}
                  />
                </span>
                <span className="tabular-nums w-10 text-right">{r.pct}%</span>
              </span>
            </td>
            <td className="py-1.5 pr-4">
              <span
                className={`inline-block px-2 py-0.5 rounded-[2px] text-xs font-bold whitespace-nowrap ${STATUS_CLASS[r.status]}`}
              >
                {r.status}
              </span>
            </td>
            <td className="py-1.5 tabular-nums">{r.times}</td>
          </tr>
        ))}
      </tbody>
    </table>
  </div>
);

const Stat: React.FC<{ label: string; value: React.ReactNode; hint?: string }> = ({
  label,
  value,
  hint,
}) => (
  <div>
    <dt className="text-sm text-ink-soft">{label}</dt>
    <dd className="text-2xl font-bold tabular-nums">{value}</dd>
    {hint && <dd className="text-xs text-ink-soft">{hint}</dd>}
  </div>
);

const CompetencyTable: React.FC<{ rows: ReturnType<typeof competencyRows> }> = ({ rows }) =>
  rows.length === 0 ? (
    <p className="text-ink-soft">
      Sem dados: faça a avaliação inicial ou escolha competências no plano.
    </p>
  ) : (
    <div className="overflow-x-auto">
      <table className="w-full text-sm border-collapse">
        <thead>
          <tr className="border-b-[1.6px] border-ink text-left">
            <th className="py-2 pr-4">Competência</th>
            <th className="py-2 pr-4">Avaliação inicial</th>
            <th className="py-2 pr-4">Atividades</th>
            <th className="py-2 pr-4">Tentativas por pergunta</th>
            <th className="py-2">Autónomas</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.competency.id} className="border-b border-edge">
              <td className="py-2 pr-4">
                <span className="font-semibold">{row.competency.label}</span>
                {row.priority && (
                  <span className="ml-2 text-xs font-bold text-pen">prioritária</span>
                )}
              </td>
              <td className="py-2 pr-4">{row.initial ?? '–'}</td>
              <td className="py-2 pr-4 tabular-nums">{row.count}</td>
              <td className="py-2 pr-4 tabular-nums">{fmtAttempts(row.attempts)}</td>
              <td className="py-2 tabular-nums">
                {row.count > 0 ? `${row.autonomous} de ${row.count}` : '–'}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );

/** Only shown when printing: the full report on paper. */
const PrintableReport: React.FC<{
  student: StudentProfile;
  plan: IndividualPlan;
  results: ActivityResult[];
  records: StudentRecords;
  activities: PedagogicalActivity[];
  report: FinalReport;
  rows: ReturnType<typeof competencyRows>;
}> = ({ student, plan, results, records, activities, report, rows }) => {
  const done = new Set(results.map((r) => r.activityId));
  const name = (id: string) => {
    const a = activities.find((x) => x.id === id);
    return a ? a.gameTitle || a.title : id;
  };
  const H = ({ children }: { children: React.ReactNode }) => (
    <h3 className="text-lg font-bold border-b border-ink pb-1 mt-6 mb-2">{children}</h3>
  );

  return (
    <article className="hidden print:block text-[11pt] leading-snug text-black">
      <header className="text-center space-y-1 mb-4">
        <div className="text-sm uppercase tracking-wider">
          Agrupamento de Escolas de Paço de Arcos · Ler e Escrever a Brincar
        </div>
        <h2 className="text-2xl font-bold">Relatório individual de intervenção</h2>
      </header>

      <table className="w-full text-sm mb-2">
        <tbody>
          <tr>
            <td><strong>Aluno(a):</strong> {student.name}</td>
            <td><strong>Idade / ano:</strong> {student.age} anos · {student.schoolYear}</td>
          </tr>
          <tr>
            <td><strong>Perfil:</strong> {INTERVENTION_PROFILES[student.profile].title}</td>
            <td><strong>Início do apoio:</strong> {formatDate(student.startDate)}</td>
          </tr>
          <tr>
            <td><strong>Professora:</strong> Dulce Lopes</td>
            <td><strong>Data do relatório:</strong> {formatDate(new Date().toISOString())}</td>
          </tr>
        </tbody>
      </table>
      {student.observations && <p className="text-sm"><strong>Observações:</strong> {student.observations}</p>}

      <H>1. Avaliação inicial{records.assessment && ` (${formatDate(records.assessment.date)})`}</H>
      {records.assessment ? (
        <>
          <ul className="text-sm columns-2">
            {COMPETENCIES.filter((c) => records.assessment?.ratings[c.id]).map((c) => (
              <li key={c.id}>
                {c.label}: <strong>{records.assessment?.ratings[c.id]}</strong>
              </li>
            ))}
          </ul>
          {records.assessment.notes && <p className="text-sm mt-1">{records.assessment.notes}</p>}
        </>
      ) : (
        <p className="text-sm">Não registada.</p>
      )}

      <H>2. Plano individual</H>
      <p className="text-sm">
        <strong>Nível:</strong> {LEVEL_NAMES[plan.difficultyLevel]}
        {plan.frequency && <> · <strong>Frequência:</strong> {plan.frequency}</>}
      </p>
      <p className="text-sm">
        <strong>Competências prioritárias:</strong>{' '}
        {plan.priorityCompetencies
          .map((id) => COMPETENCIES.find((c) => c.id === id)?.label)
          .join('; ') || '–'}
      </p>
      {plan.objectives.length > 0 && (
        <>
          <p className="text-sm font-bold mt-1">Objetivos:</p>
          <ul className="text-sm list-disc pl-5">
            {plan.objectives.map((o, i) => <li key={i}>{o}</li>)}
          </ul>
        </>
      )}
      {plan.activityIds.length > 0 && (
        <p className="text-sm mt-1">
          <strong>Atividades do plano ({plan.activityIds.filter((id) => done.has(id)).length} de{' '}
          {plan.activityIds.length} realizadas):</strong>{' '}
          {plan.activityIds.map((id) => `${name(id)}${done.has(id) ? ' ✓' : ''}`).join('; ')}
        </p>
      )}
      {plan.strategies && <p className="text-sm mt-1"><strong>Estratégias:</strong> {plan.strategies}</p>}

      <H>3. Sumários ({records.sessions.length})</H>
      {records.sessions.length === 0 ? (
        <p className="text-sm">Sem sumários registados.</p>
      ) : (
        <ul className="text-sm space-y-1">
          {[...records.sessions].reverse().map((s) => (
            <li key={s.id} className="break-inside-avoid">
              <strong>{formatDate(s.date)}</strong> — {s.summary}{' '}
              <span className="italic">({s.supportLevel}; autonomia {s.autonomyDegree.toLowerCase()})</span>
            </li>
          ))}
        </ul>
      )}

      <H>4. Progresso na plataforma</H>
      <p className="text-sm">
        {results.length} atividade(s) concluída(s) · {computeMedals(results).length} medalha(s) ·
        tentativas por pergunta: {fmtAttempts(attemptsPerQuestion(results))} · pistas usadas:{' '}
        {results.reduce((n, r) => n + r.hintsUsed, 0)}
      </p>
      <div className="mt-2">
        <CompetencyTable rows={rows} />
      </div>
      {contentRows(results, activities).map((g) => (
        <div key={g.id} className="mt-3 break-inside-avoid">
          <p className="text-sm font-bold">{g.label} — certas à primeira tentativa</p>
          <ul className="text-sm columns-2">
            {g.rows.map((r) => (
              <li key={r.id}>
                {r.content}: {r.ok}/{r.total} ({r.pct}%) — <strong>{r.status}</strong>
              </li>
            ))}
          </ul>
        </div>
      ))}

      <H>5. Estratégias eficazes</H>
      <p className="text-sm whitespace-pre-line">{report.strategies || '–'}</p>

      <H>6. Necessidades de continuidade e propostas</H>
      <p className="text-sm whitespace-pre-line">{report.continuity || '–'}</p>

      <div className="mt-12 grid grid-cols-2 gap-12 text-sm text-center">
        <div className="border-t border-black pt-1">A professora</div>
        <div className="border-t border-black pt-1">O(A) encarregado(a) de educação</div>
      </div>
    </article>
  );
};
