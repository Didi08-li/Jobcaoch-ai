import type {
  CoverLetterResult,
  CoverLetterTone,
  CvData,
  InterviewDifficulty,
  InterviewPrepResult,
  ProofreadResult,
  RecruiterPersonaId,
  SimulatorDebrief,
} from "../types/career";

async function postJson<T>(url: string, body: unknown): Promise<T> {
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message =
      (payload && typeof payload.error === "string" && payload.error) ||
      `Erreur lors de la requête (${response.status}).`;
    throw new Error(message);
  }
  return payload as T;
}

export async function optimizeCv(params: {
  action: "improve_summary" | "improve_experience" | "tailor_all" | "extract_from_text";
  cvData?: CvData;
  rawText?: string;
  targetRole?: string;
  targetCompany?: string;
  jobDescription?: string;
  experienceId?: string;
}) {
  return postJson<{
    extracted?: Omit<CvData, "experiences" | "education"> & {
      experiences: Array<{ role: string; company: string; period: string; location: string; bullets: string[] }>;
      education: Array<{ degree: string; school: string; period: string }>;
    };
    headline?: string;
    summary?: string;
    advice?: string;
    experienceId?: string;
    bullets?: string[];
    tip?: string;
    experiences?: Array<{ id: string; bullets: string[] }>;
    suggestedSkills?: string[];
    strategyNote?: string;
  }>("/api/cv/optimize", params);
}

export async function proofreadDocument(params: {
  documentType: "cv" | "lettre";
  content: string;
  targetRole: string;
  jobDescription: string;
}): Promise<ProofreadResult> {
  return postJson<ProofreadResult>("/api/proofread", params);
}

export async function generateCoverLetter(params: {
  cvData: CvData;
  targetRole: string;
  targetCompany: string;
  jobDescription: string;
  tone: CoverLetterTone;
  keyHighlights?: string;
  currentDraft?: string;
  instruction?: string;
}): Promise<CoverLetterResult> {
  return postJson<CoverLetterResult>("/api/cover-letter/generate", params);
}

export async function prepareInterview(params: {
  cvData: CvData;
  targetRole: string;
  targetCompany: string;
  jobDescription: string;
  focusArea: "mixte" | "technique" | "comportemental" | "direction";
}): Promise<InterviewPrepResult> {
  return postJson<InterviewPrepResult>("/api/interview/prepare", params);
}

export async function runSimulatorTurn(params: {
  personaId: RecruiterPersonaId;
  difficulty: InterviewDifficulty;
  targetRole: string;
  targetCompany: string;
  jobDescription: string;
  cvSummary: string;
  history: Array<{ role: "recruiter" | "candidate"; text: string }>;
  userMessage?: string;
  action: "start" | "reply";
}): Promise<{
  recruiterMessage: string;
  stage: string;
  coachingHint: string;
  shouldConclude: boolean;
  turnNumber: number;
}> {
  return postJson("/api/simulator/turn", params);
}

export async function generateSimulatorDebrief(params: {
  personaId: RecruiterPersonaId;
  targetRole: string;
  targetCompany: string;
  history: Array<{ role: "recruiter" | "candidate"; text: string }>;
}): Promise<SimulatorDebrief> {
  return postJson<SimulatorDebrief>("/api/simulator/debrief", params);
}
