export type ModuleId = "cv" | "proofread" | "cover-letter" | "interview" | "simulator";

export interface CvExperience {
  id: string;
  role: string;
  company: string;
  period: string;
  location: string;
  bullets: string[];
}

export interface CvEducation {
  id: string;
  degree: string;
  school: string;
  period: string;
}

export interface CvData {
  fullName: string;
  headline: string;
  email: string;
  phone: string;
  location: string;
  linkedin: string;
  summary: string;
  experiences: CvExperience[];
  education: CvEducation[];
  skills: string[];
  languages: string[];
}

export interface TargetJob {
  role: string;
  company: string;
  jobDescription: string;
}

export interface ProofreadCorrection {
  id: string;
  category: "Orthographe" | "Syntaxe" | "Impact" | "Clarté" | string;
  severity: "critique" | "conseil" | string;
  original: string;
  suggestion: string;
  explanation: string;
}

export interface ProofreadResult {
  overallVerdict: string;
  readabilityLevel: string;
  matchedKeywords: string[];
  missingKeywords: string[];
  corrections: ProofreadCorrection[];
  improvedText: string;
}

export type CoverLetterTone = "Formel" | "Moderne" | "Dynamique";

export interface CoverLetterResult {
  subject: string;
  salutation: string;
  paragraphs: {
    accroche: string;
    parcours: string;
    projetCommun: string;
    conclusion: string;
  };
  fullText: string;
  rationale: string;
}

export interface InterviewQuestion {
  id: string;
  category: "Parcours" | "Technique" | "Comportementale" | "Piège" | string;
  question: string;
  whyAsked: string;
  starGuide: {
    situation: string;
    task: string;
    action: string;
    result: string;
  };
  sampleAnswer: string;
  trapToAvoid: string;
}

export interface InterviewPrepResult {
  pitch60s: string;
  companyAngles: string[];
  questions: InterviewQuestion[];
  questionsToAskRecruiter: string[];
}

export type RecruiterPersonaId = "claire" | "marc" | "sophie";
export type InterviewDifficulty = "decouverte" | "standard" | "exigeant";

export interface RecruiterPersona {
  id: RecruiterPersonaId;
  name: string;
  role: string;
  organization: string;
  focus: string;
  avatarUrl: string;
}

export interface SimulatorMessage {
  id: string;
  role: "recruiter" | "candidate";
  text: string;
  stage?: string;
  coachingHint?: string;
  timestamp: string;
}

export interface SimulatorDebrief {
  recommendation: "Favorable" | "À approfondir" | "Réservé" | string;
  summary: string;
  criteria: Array<{
    label: string;
    rating: "Solide" | "Correct" | "À renforcer" | string;
    observation: string;
    concreteAdvice: string;
  }>;
  strengths: string[];
  improvements: string[];
  rewriteExample: {
    userQuote: string;
    betterVersion: string;
  };
}

export interface CandidateDossier {
  cv: CvData;
  targetJob: TargetJob;
  coverLetterDraft: string;
  coverLetterMeta: CoverLetterResult | null;
}
