/**
 * Laboratório de Leitura e Escrita: the five areas and their exercises.
 * The exercises reach students through the database like every other one
 * (imported in the Área da Professora); this file only describes the areas.
 */
import type { DoodleName } from '../../components/Sketch';
import type {
  LabStrand,
  NavSectionId,
  PedagogicalActivity,
  SchoolYear,
} from '../../types/pedagogical';
import { GRAMATICA } from './gramatica';
import { TEXTOS_E_GENEROS } from './historias';
import { CASOS_DE_LEITURA } from './leitura';
import { ORTOGRAFIA } from './ortografia';
import { SILABAS } from './silabas';

export const LAB_ACTIVITIES: PedagogicalActivity[] = [
  ...SILABAS,
  ...CASOS_DE_LEITURA,
  ...TEXTOS_E_GENEROS,
  ...GRAMATICA,
  ...ORTOGRAFIA,
];

export interface LabStrandInfo {
  id: LabStrand;
  /** Page title and menu label. */
  label: string;
  /** What the student reads at the top of the page. */
  lead: string;
  schoolYear: SchoolYear;
  /** Line drawing in the site's pencil style (the same as in the menu). */
  doodle: DoodleName;
  /** Where the area lives in the student menu (Histórias joins the stories page). */
  section: NavSectionId;
}

export const LAB_STRANDS: LabStrandInfo[] = [
  {
    id: 'silabas',
    label: 'Sílabas',
    lead:
      '26 unidades para aprender a ler. As letras de cada unidade estão pintadas a cor. Toca numa palavra para a ouvires. No fim, há jogos para contar, encontrar, construir e escrever, e ganhas estrelas.',
    schoolYear: '1.º ano',
    doodle: 'letters',
    section: 'silabas',
  },
  {
    id: 'leitura',
    label: 'Casos de leitura',
    lead:
      'Dezoito textos engraçados, um para cada caso especial de leitura. Toca numa frase para a ouvir. As palavras a treinar estão pintadas.',
    schoolYear: '3.º ano',
    doodle: 'magnifier',
    section: 'leitura',
  },
  {
    id: 'historias',
    label: 'Textos e géneros',
    lead:
      'Textos de vários géneros: histórias, poemas, adivinhas, cartas, convites, notícias e textos informativos. Lê, ouve e responde.',
    schoolYear: '3.º ano',
    doodle: 'book',
    section: 'historias',
  },
  {
    id: 'gramatica',
    label: 'Gramática',
    lead:
      'Escolhe um conteúdo e resolve os desafios. Se errares, lê a explicação e tenta outra vez: o erro também ensina.',
    schoolYear: '3.º ano',
    doodle: 'puzzle',
    section: 'gramatica',
  },
  {
    id: 'ortografia',
    label: 'Ortografia',
    lead:
      'Escreve a palavra que falta. Podes ouvir a frase. Se errares, vês a regra que ajuda a não te enganares outra vez.',
    schoolYear: '3.º ano',
    doodle: 'pencil',
    section: 'ortografia',
  },
];

export const strandInfo = (id: LabStrand) => LAB_STRANDS.find((s) => s.id === id)!;

/** The five highlighter colours, as used by the Casos de leitura. */
export const COLOR_GROUPS = [
  'x',
  'ch, lh, nh',
  'r, rr, s, ss',
  'c, ç, qu, gu, g',
  'sons nasais',
];
