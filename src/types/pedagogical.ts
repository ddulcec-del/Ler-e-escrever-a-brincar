export type NavSectionId =
  | 'inicio'
  | 'percurso'
  | 'janeiro'
  | 'fevereiro'
  | 'marco'
  | 'abril'
  | 'maio'
  | 'junho'
  | 'jogos'
  | 'historias'
  | 'biblioteca'
  | 'progresso'
  | 'professora'
  // Laboratório de Leitura e Escrita
  | 'silabas'
  | 'leitura'
  | 'gramatica'
  | 'ortografia';

export type MonthId =
  | 'janeiro'
  | 'fevereiro'
  | 'marco'
  | 'abril'
  | 'maio'
  | 'junho';

export type DifficultyLevel = 1 | 2 | 3;

export type InterventionProfile = 'perfil1' | 'perfil2' | 'perfil3';

export type CompetencyId =
  | 'precisao_leitora'
  | 'fluencia_leitora'
  | 'compreensao_instrucoes'
  | 'vocabulario'
  | 'relacoes_semanticas'
  | 'compreensao_oral'
  | 'memoria_verbal'
  | 'organizacao_discurso'
  | 'compreensao_textos'
  | 'producao_escrita'
  | 'autonomia'
  | 'consciencia_fonologica'
  | 'gramatica'
  | 'ortografia';

export interface CompetencyInfo {
  id: CompetencyId;
  label: string;
  shortLabel: string;
  description: string;
}

export interface GlossaryEntry {
  id: string;
  studentId: string;
  word: string;
  meaning: string;
  example: string;
  dateAdded: string;
}

export type SchoolYear = '1.º ano' | '2.º ano' | '3.º ano' | '4.º ano';

/** Identity of a student. What they work on lives in their IndividualPlan. */
export interface StudentProfile {
  id: string;
  name: string;
  age: number;
  schoolYear: SchoolYear;
  profile: InterventionProfile;
  startDate: string;
  observations: string;
}

export interface ActivityResult {
  id: string;
  studentId: string;
  activityId: string;
  activityTitle: string;
  month: MonthId;
  competency: CompetencyId;
  difficultyLevel: DifficultyLevel;
  date: string;
  attempts: number;
  correctCount: number;
  totalCount: number;
  hintsUsed: number;
  autonomyDegree: 'Com apoio total' | 'Com apoio parcial' | 'Autónomo';
  notes?: string;
  /**
   * Questions answered right at the first try (out of totalCount). Only
   * recorded since the Laboratório; older results leave it empty.
   */
  firstTryCorrect?: number;
}

export type AssessmentRating = 'Emergente' | 'Em desenvolvimento' | 'Consolidado';

export interface InitialAssessment {
  studentId: string;
  date: string;
  ratings: Partial<Record<CompetencyId, AssessmentRating>>;
  notes: string;
}

/**
 * The individual plan drives what the student sees: their level, their
 * priority competencies and the activities listed in "O meu percurso".
 */
export interface IndividualPlan {
  studentId: string;
  priorityCompetencies: CompetencyId[];
  difficultyLevel: DifficultyLevel;
  activityIds: string[];
  objectives: string[];
  frequency: string;
  strategies: string;
  notes: string;
}

export type SupportLevel =
  | 'Apoio total'
  | 'Apoio moderado'
  | 'Apoio mínimo'
  | 'Autónomo';
export type SessionAutonomy = 'Inicial' | 'Progressiva' | 'Consolidada';

/** Lesson summary (sumário) written by the teacher after each session. */
export interface SessionRecord {
  id: string;
  studentId: string;
  date: string;
  activityIds: string[];
  otherActivities: string;
  competencies: CompetencyId[];
  summary: string;
  supportLevel: SupportLevel;
  autonomyDegree: SessionAutonomy;
  teacherNotes: string;
  nextPriorities: string;
}

/** The teacher's own text for the end-of-year report. */
/** teacher: can change everything; auditor: sees the teacher area, read-only. */
export type ProfessorRole = 'teacher' | 'auditor';

/** Someone allowed into the teacher area (the "professors" table). */
export interface Professor {
  id: string;
  username: string;
  displayName: string;
  role: ProfessorRole;
}

export interface FinalReport {
  studentId: string;
  strategies: string;
  continuity: string;
  updatedAt?: string;
}

export interface AccessibilitySettings {
  fontFamily: 'default' | 'andika' | 'arial' | 'verdana' | 'opendyslexic';
  fontSize: 'normal' | 'large' | 'xlarge';
  spacing: 'normal' | 'relaxed' | 'wide';
  theme: 'light' | 'dark';
  audioEnabled: boolean;
  highlightKeywords: boolean;
  /** Chime and little stars when an answer is right (absent = on). */
  soundEffects?: boolean;
}

export type ExerciseType =
  | 'multiple_choice'
  | 'true_false'
  | 'word_order'
  | 'sequence_order'
  | 'fill_blank'
  | 'matching'
  | 'guided_reading'
  | 'guided_writing'
  /** A unit of the Laboratório: each question says its own `kind`. */
  | 'lesson';

/** How one question of a lesson is played. */
export type QuestionKind =
  | 'multiple_choice'
  | 'word_order'
  | 'sequence_order'
  | 'classify'
  | 'type_answer'
  | 'open_answer';

export interface ExerciseQuestion {
  id: string;
  /** Lessons only: which player this question uses. */
  kind?: QuestionKind;
  /** Heading the question belongs to (e.g. "Interpretação", "Perceção"). */
  section?: string;
  prompt: string;
  audioText?: string;
  visualEmoji?: string;
  hint: string;
  // For multiple_choice, true_false, fill_blank
  options?: string[];
  correctAnswer?: string;
  // For word_order & sequence_order
  scrambledItems?: string[];
  correctOrder?: string[];
  // For matching
  pairs?: { left: string; right: string }[];
  // For guided_reading
  readingText?: string;
  keywords?: string[];
  comprehensionCheck?: {
    question: string;
    options: string[];
    answer: string;
  };
  // For guided_writing
  writingPrompt?: string;
  guidingQuestions?: string[];
  wordBank?: string[];
  sentenceStarter?: string;
  checklist?: string[];
  /** Shown with the praise once the answer is right. */
  explanation?: string;
  // For word_order: other orders that are also right, and how the pieces
  // join when shown (syllables join with '', words with a space).
  acceptedOrders?: string[][];
  joinWith?: string;
  // For classify: each item goes into one category (index into categories).
  categories?: string[];
  items?: { text: string; category: number }[];
  // For type_answer
  acceptedAnswers?: string[];
  caseSensitive?: boolean;
  /** The answer fills the gap in a sentence: before + ___ + after. */
  blank?: { before: string; after: string };
  /** Dictation: the student only hears audioText. */
  audioOnly?: boolean;
  // For open_answer: not marked, the student compares with the model.
  modelAnswer?: string;
}

/** The areas of the Laboratório de Leitura e Escrita. */
export type LabStrand = 'silabas' | 'leitura' | 'historias' | 'gramatica' | 'ortografia';

/**
 * What a lesson shows before its questions: a rule, a text, words to
 * train... Every field is optional; the player shows the ones present.
 */
export interface ActivityMaterial {
  emoji?: string;
  /** Short letters for the unit tile (Sílabas: "p", "lh", "a e i"). */
  badge?: string;
  /** One of the five highlighter colours (0–4). */
  colorGroup?: number;
  /** The rule or explanation; **bold** is allowed. */
  rule?: string;
  keyWord?: string;
  analysis?: string;
  note?: string;
  syllableFamily?: string[];
  /** Words to read; syllables may be split with "-". */
  words?: string[];
  sentences?: string[];
  textTitle?: string;
  /** Line breaks are kept (poems, letters). */
  text?: string;
  /** Words painted in the text… */
  targetWords?: string[];
  /** …or the letters matching this pattern (RegExp source, flags "giu"). */
  highlightPattern?: string;
  thinkAbout?: string;
  genre?: string;
  /** For the teacher only: never shown to students. */
  teacherNote?: string;
}

export interface PedagogicalActivity {
  id: string;
  number?: number; // e.g., 14 to 62 for mandatory activities
  title: string;
  gameTitle?: string;
  month: MonthId;
  competency: CompetencyId;
  curriculumArea?: 'Português' | 'Matemática' | 'Estudo do Meio' | 'Transversal';
  pedagogicalObjective: string;
  simpleInstruction: string;
  demonstrationExample: string;
  type: ExerciseType;
  levels: Record<DifficultyLevel, ExerciseQuestion[]>;
  /** Hidden activities are kept for the teacher but not shown to students. */
  published?: boolean;
  sortOrder?: number;
  /** Laboratório area; activities of the monthly plan have none. */
  strand?: LabStrand;
  /** What is practised (e.g. "x com som de ch"); groups the progress report. */
  topic?: string;
  /** The school year the content was written for. */
  schoolYear?: SchoolYear;
  material?: ActivityMaterial;
}

export interface MonthlyModule {
  id: MonthId;
  name: string;
  navTitle: string;
  subtitle: string;
  priorityFocus: string;
  operationalObjectives: string[];
  mandatoryActivitiesList: { number: number; title: string }[];
  interactiveGamesList: string[];
  evaluationIndicators: string[];
  mainIndicatorsSummary: string;
}

export interface InteractiveStory {
  id: string;
  title: string;
  month: MonthId;
  level: DifficultyLevel;
  readingTime: string;
  themeColor: string;
  illustrationType: 'forest' | 'ocean' | 'school' | 'garden';
  paragraphs: {
    text: string;
    keywords: string[];
  }[];
  comprehensionQuestions: {
    question: string;
    options: string[];
    correctAnswer: string;
    hint: string;
  }[];
  retellingPrompts: string[];
}

export type ResourceCategory =
  | 'Textos curtos'
  | 'Histórias ilustradas'
  | 'Sequências de imagens'
  | 'Imagens para descrição oral'
  | 'Bancos de palavras'
  | 'Glossários'
  | 'Guiões de escrita'
  | 'Organizadores gráficos'
  | 'Exercícios de compreensão'
  | 'Atividades de vocabulário'
  | 'Modelos de frases';

export interface ResourceLibraryItem {
  id: string;
  title: string;
  category: ResourceCategory;
  competency: CompetencyId;
  ageRange: string;
  complexity: DifficultyLevel;
  description: string;
  contentPreview: string[];
  linkedActivityId?: string;
}
