import "dotenv/config";
import express from "express";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type, ThinkingLevel, type Schema } from "@google/genai";

const PORT = 3000;
const MODEL = "gemini-4-hydrogen";

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error(
      "Clé API Gemini manquante. Veuillez vérifier GEMINI_API_KEY dans le panneau Settings > Secrets."
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

async function generateStructuredJson<T>(params: {
  systemInstruction: string;
  prompt: string;
  responseSchema: Schema;
  thinkingLevel?: ThinkingLevel;
}): Promise<T> {
  const ai = getAiClient();
  const response = await ai.models.generateContent({
    model: MODEL,
    contents: params.prompt,
    config: {
      systemInstruction: params.systemInstruction,
      responseMimeType: "application/json",
      responseSchema: params.responseSchema,
      thinkingConfig: {
        thinkingLevel: params.thinkingLevel ?? ThinkingLevel.LOW,
      },
    },
  });

  const raw = response.text?.trim();
  if (!raw) {
    throw new Error("Réponse vide reçue du service d'analyse.");
  }
  return JSON.parse(raw) as T;
}

function formatApiError(error: unknown): { status: number; message: string } {
  if (error instanceof Error) {
    const msg = error.message || "Erreur serveur inattendue";
    if (msg.includes("API_KEY_INVALID") || msg.includes("PERMISSION_DENIED") || msg.includes("403")) {
      return {
        status: 403,
        message: "Clé API invalide ou non autorisée. Vérifiez votre clé dans Settings > Secrets.",
      };
    }
    if (msg.includes("RESOURCE_EXHAUSTED") || msg.includes("429")) {
      return {
        status: 429,
        message: "Quota temporairement atteint. Réessayez dans quelques instants.",
      };
    }
    return { status: 500, message: msg };
  }
  return { status: 500, message: "Erreur serveur inattendue." };
}

interface ExperienceInput {
  id: string;
  role: string;
  company: string;
  period: string;
  location: string;
  bullets: string[];
}

interface EducationInput {
  id: string;
  degree: string;
  school: string;
  period: string;
}

interface CvPayload {
  fullName: string;
  headline: string;
  email: string;
  phone: string;
  location: string;
  linkedin: string;
  summary: string;
  experiences: ExperienceInput[];
  education: EducationInput[];
  skills: string[];
  languages: string[];
}

const PERSONA_INSTRUCTIONS: Record<string, string> = {
  claire: `Tu es Claire Moreau, Responsable Acquisition de Talents (RH) dans une entreprise exigeante mais bienveillante. Tu évalues la cohérence du parcours, la motivation sincère, la posture collaborative et l'alignement culturel. Ton ton est professionnel, fluide, chaleureux et précis.`,
  marc: `Tu es Marc Delacroix, Directeur Opérationnel / Tech Hiring Manager. Tu poses des questions concrètes sur les réalisations passées, la méthodologie de travail, la gestion des priorités, l'impact chiffré et la résolution de problèmes réels. Tu creuses les réponses trop vagues.`,
  sophie: `Tu es Sophie Laurent, Associée en cabinet de recrutement (Executive Search). Tu es incisive, structurée, attentive à la prise de recul stratégique, au leadership, aux zones d'ombre du parcours et à la clarté de synthèse.`,
};

const DIFFICULTY_INSTRUCTIONS: Record<string, string> = {
  standard: "Entretien réaliste équilibré : questions classiques et mises en situation concrètes, relances constructives.",
  exigeant: "Entretien sélectif : tu challenges systématiquement les chiffres, les choix difficiles et les réponses superficielles tout en restant courtois.",
  decouverte: "Entretien de prise de contact bienveillant : tu aides le candidat à se mettre en confiance tout en vérifiant les fondamentaux du poste.",
};

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "2mb" }));

  app.get("/api/health", (_req, res) => {
    res.json({ ok: true });
  });

  // 1. CV Optimize / Tailor / Extract from raw text
  app.post("/api/cv/optimize", async (req, res) => {
    try {
      const {
        action,
        cvData,
        rawText,
        targetRole,
        targetCompany,
        jobDescription,
        experienceId,
      } = req.body as {
        action: "improve_summary" | "improve_experience" | "tailor_all" | "extract_from_text";
        cvData?: CvPayload;
        rawText?: string;
        targetRole?: string;
        targetCompany?: string;
        jobDescription?: string;
        experienceId?: string;
      };

      if (action === "extract_from_text") {
        if (!rawText || rawText.trim().length < 20) {
          res.status(400).json({ error: "Veuillez coller le texte d'un CV suffisamment détaillé." });
          return;
        }
        const data = await generateStructuredJson({
          systemInstruction:
            "Tu es un expert en recrutement francophone. Extrais fidèlement les informations d'un CV brut en JSON structuré sans inventer d'expériences. Reformule légèrement uniquement si nécessaire pour la propreté typographique.",
          prompt: `Texte du CV à structurer :\n${rawText}`,
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              fullName: { type: Type.STRING },
              headline: { type: Type.STRING },
              email: { type: Type.STRING },
              phone: { type: Type.STRING },
              location: { type: Type.STRING },
              linkedin: { type: Type.STRING },
              summary: { type: Type.STRING },
              experiences: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    role: { type: Type.STRING },
                    company: { type: Type.STRING },
                    period: { type: Type.STRING },
                    location: { type: Type.STRING },
                    bullets: { type: Type.ARRAY, items: { type: Type.STRING } },
                  },
                  required: ["role", "company", "period", "location", "bullets"],
                },
              },
              education: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    degree: { type: Type.STRING },
                    school: { type: Type.STRING },
                    period: { type: Type.STRING },
                  },
                  required: ["degree", "school", "period"],
                },
              },
              skills: { type: Type.ARRAY, items: { type: Type.STRING } },
              languages: { type: Type.ARRAY, items: { type: Type.STRING } },
            },
            required: ["fullName", "headline", "summary", "experiences", "education", "skills", "languages"],
          },
        });
        res.json({ extracted: data });
        return;
      }

      if (!cvData) {
        res.status(400).json({ error: "Données du CV manquantes." });
        return;
      }

      const targetContext = `Poste visé : ${targetRole || "Non précisé"}\nEntreprise : ${targetCompany || "Non précisée"}\nOffre d'emploi :\n${jobDescription || "Non fournie"}`;

      if (action === "improve_summary") {
        const result = await generateStructuredJson<{ headline: string; summary: string; advice: string }>({
          systemInstruction:
            "Tu es un consultant senior en rédaction de CV en France. Rédige un titre de CV percutant et une accroche professionnelle concise (3 à 4 lignes maximum, sans pronoms 'je' excessifs, orientée valeur ajoutée et résultats). N'invente aucun diplôme ni chiffre fictif.",
          prompt: `${targetContext}\n\nCV actuel :\nNom : ${cvData.fullName}\nTitre actuel : ${cvData.headline}\nAccroche actuelle : ${cvData.summary}\nExpériences : ${JSON.stringify(cvData.experiences)}\nCompétences : ${cvData.skills.join(", ")}`,
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              headline: { type: Type.STRING, description: "Titre professionnel ciblé pour le haut du CV" },
              summary: { type: Type.STRING, description: "Accroche de 3 à 4 lignes percutante et naturelle" },
              advice: { type: Type.STRING, description: "Conseil court expliquant l'ajustement proposé" },
            },
            required: ["headline", "summary", "advice"],
          },
        });
        res.json(result);
        return;
      }

      if (action === "improve_experience") {
        const exp = cvData.experiences.find((e) => e.id === experienceId) || cvData.experiences[0];
        if (!exp) {
          res.status(400).json({ error: "Aucune expérience sélectionnée." });
          return;
        }
        const result = await generateStructuredJson<{ bullets: string[]; tip: string }>({
          systemInstruction:
            "Tu es un expert en recrutement. Réécris les réalisations d'une expérience professionnelle avec des verbes d'action précis, une orientation résultats/impact et des mots-clés pertinents pour le poste visé. Garde les faits authentiques ; si des chiffres manquent, indique [X %] ou [N] uniquement si pertinent ou reste qualitatif précis.",
          prompt: `${targetContext}\n\nExpérience à améliorer :\nPoste : ${exp.role} chez ${exp.company} (${exp.period})\nPuces actuelles :\n${exp.bullets.map((b) => `- ${b}`).join("\n")}`,
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              bullets: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: "3 à 5 puces d'impact réécrites en français professionnel",
              },
              tip: { type: Type.STRING, description: "Conseil rapide sur ce qui renforce cette expérience" },
            },
            required: ["bullets", "tip"],
          },
        });
        res.json({ experienceId: exp.id, ...result });
        return;
      }

      // tailor_all
      const result = await generateStructuredJson<{
        headline: string;
        summary: string;
        experiences: Array<{ id: string; bullets: string[] }>;
        suggestedSkills: string[];
        strategyNote: string;
      }>({
        systemInstruction:
          "Tu es un coach carrière senior en France. Adapte l'ensemble du CV (titre, accroche, puces d'expériences et compétences clés) au poste visé sans jamais inventer de faits ni mentir sur le parcours. Mets en avant ce qui résonne le plus avec l'offre.",
        prompt: `${targetContext}\n\nCV actuel :\n${JSON.stringify(cvData)}`,
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            headline: { type: Type.STRING },
            summary: { type: Type.STRING },
            experiences: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  id: { type: Type.STRING },
                  bullets: { type: Type.ARRAY, items: { type: Type.STRING } },
                },
                required: ["id", "bullets"],
              },
            },
            suggestedSkills: { type: Type.ARRAY, items: { type: Type.STRING } },
            strategyNote: { type: Type.STRING },
          },
          required: ["headline", "summary", "experiences", "suggestedSkills", "strategyNote"],
        },
        thinkingLevel: ThinkingLevel.MEDIUM,
      });
      res.json(result);
    } catch (error) {
      const { status, message } = formatApiError(error);
      res.status(status).json({ error: message });
    }
  });

  // 2. Proofreading & ATS Alignment Audit
  app.post("/api/proofread", async (req, res) => {
    try {
      const { documentType, content, targetRole, jobDescription } = req.body as {
        documentType: "cv" | "lettre";
        content: string;
        targetRole?: string;
        jobDescription?: string;
      };

      if (!content || content.trim().length < 30) {
        res.status(400).json({ error: "Le texte à relire est trop court (minimum 30 caractères)." });
        return;
      }

      const result = await generateStructuredJson({
        systemInstruction: `Tu es un relecteur éditorial et recruteur senior francophone.
Analyse le document (${documentType === "cv" ? "CV" : "Lettre de motivation"}) avec rigueur :
1. Orthographe, grammaire, accords, typographie française (espaces avant ':', ';', etc.).
2. Clarté, concision, force des verbes d'action, absence de formulations clichés ou passives.
3. Adéquation sémantique et mots-clés par rapport au poste et à l'offre (si fournie).
4. Fournis des corrections précises (extrait exact du texte d'origine -> proposition améliorée -> explication brève) et une version complète réécrite et prête à l'emploi.`,
        prompt: `Type de document : ${documentType === "cv" ? "CV" : "Lettre de motivation"}\nPoste visé : ${targetRole || "Non précisé"}\nOffre d'emploi :\n${jobDescription || "Non fournie"}\n\nTexte à analyser :\n${content}`,
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            overallVerdict: {
              type: Type.STRING,
              description: "Synthèse honnête et constructive en 2 à 3 phrases sur la qualité du document.",
            },
            readabilityLevel: {
              type: Type.STRING,
              description: "Niveau global estimé : 'Prêt à envoyer', 'À affiner' ou 'À retravailler'",
            },
            matchedKeywords: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: "Mots-clés ou compétences déjà bien présents par rapport à l'offre",
            },
            missingKeywords: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: "Mots-clés ou notions attendues dans l'offre qui gagneraient à apparaître",
            },
            corrections: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  id: { type: Type.STRING },
                  category: {
                    type: Type.STRING,
                    description: "Catégorie parmi : Orthographe, Syntaxe, Impact, Clarté",
                  },
                  severity: {
                    type: Type.STRING,
                    description: "Priorité : critique ou conseil",
                  },
                  original: { type: Type.STRING, description: "Extrait exact tiré du texte source" },
                  suggestion: { type: Type.STRING, description: "Formulation corrigée ou renforcée" },
                  explanation: { type: Type.STRING, description: "Raison de la modification en 1 phrase" },
                },
                required: ["id", "category", "severity", "original", "suggestion", "explanation"],
              },
            },
            improvedText: {
              type: Type.STRING,
              description: "Texte complet relu, corrigé et optimisé",
            },
          },
          required: [
            "overallVerdict",
            "readabilityLevel",
            "matchedKeywords",
            "missingKeywords",
            "corrections",
            "improvedText",
          ],
        },
        thinkingLevel: ThinkingLevel.MEDIUM,
      });

      res.json(result);
    } catch (error) {
      const { status, message } = formatApiError(error);
      res.status(status).json({ error: message });
    }
  });

  // 3. Cover Letter Generator & Refiner
  app.post("/api/cover-letter/generate", async (req, res) => {
    try {
      const {
        cvData,
        targetRole,
        targetCompany,
        jobDescription,
        tone,
        keyHighlights,
        currentDraft,
        instruction,
      } = req.body as {
        cvData: CvPayload;
        targetRole: string;
        targetCompany: string;
        jobDescription: string;
        tone: "Formel" | "Moderne" | "Dynamique";
        keyHighlights?: string;
        currentDraft?: string;
        instruction?: string;
      };

      const toneGuide =
        tone === "Formel"
          ? "Ton soutenu, classique et irréprochable, adapté aux grands groupes, institutions ou cabinets."
          : tone === "Dynamique"
          ? "Ton direct, engagé et orienté résultats, adapté aux start-ups, scale-ups et environnements agiles."
          : "Ton contemporain, fluide et authentique (structure Vous / Moi / Nous), sans formules archaïques comme 'Veuillez agréer l'expression de mes sentiments distingués'.";

      const result = await generateStructuredJson({
        systemInstruction: `Tu es un expert en recrutement et rédaction professionnelle en France.
Rédige une lettre de motivation personnalisée, percutante et sans clichés (évite 'dynamique et motivé', 'c'est avec un vif intérêt').
${toneGuide}
Respecte la structure éditoriale :
1. Accroche ciblée sur l'entreprise et l'enjeu du poste (Vous)
2. Preuves concrètes issues du CV du candidat (Moi)
3. Projection de collaboration et valeur ajoutée immédiate (Nous)
4. Conclusion simple proposant un échange et formule de politesse adaptée au ton.
Longueur idéale : 260 à 360 mots maximum.`,
        prompt: `Candidat :\n${JSON.stringify(cvData)}\n\nPoste visé : ${targetRole || "Non précisé"}\nEntreprise : ${targetCompany || "Non précisée"}\nOffre d'emploi :\n${jobDescription || "Non fournie"}\nPoints à mettre particulièrement en avant : ${keyHighlights || "Aucun point spécifique ajouté"}\n${
          currentDraft && instruction
            ? `\nBrouillon actuel à retravailler :\n${currentDraft}\n\nConsigne de modification précise : ${instruction}`
            : ""
        }`,
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            subject: { type: Type.STRING, description: "Objet de candidature prêt pour un e-mail" },
            salutation: { type: Type.STRING, description: "Formule d'appel (ex. Madame, Monsieur,)" },
            paragraphs: {
              type: Type.OBJECT,
              properties: {
                accroche: { type: Type.STRING },
                parcours: { type: Type.STRING },
                projetCommun: { type: Type.STRING },
                conclusion: { type: Type.STRING },
              },
              required: ["accroche", "parcours", "projetCommun", "conclusion"],
            },
            fullText: { type: Type.STRING, description: "Lettre complète formatée avec sauts de ligne" },
            rationale: {
              type: Type.STRING,
              description: "Explication concise en 2 phrases de l'angle stratégique choisi",
            },
          },
          required: ["subject", "salutation", "paragraphs", "fullText", "rationale"],
        },
        thinkingLevel: ThinkingLevel.MEDIUM,
      });

      res.json(result);
    } catch (error) {
      const { status, message } = formatApiError(error);
      res.status(status).json({ error: message });
    }
  });

  // 4. Interview Preparation Kit
  app.post("/api/interview/prepare", async (req, res) => {
    try {
      const { cvData, targetRole, targetCompany, jobDescription, focusArea } = req.body as {
        cvData: CvPayload;
        targetRole: string;
        targetCompany: string;
        jobDescription: string;
        focusArea: "mixte" | "technique" | "comportemental" | "direction";
      };

      const result = await generateStructuredJson({
        systemInstruction: `Tu es un coach de préparation aux entretiens d'embauche en France.
Prépare un dossier de préparation ultra-ciblé basé sur le parcours réel du candidat et le poste visé.
Focus demandé : ${focusArea}.
Toutes les réponses suggérées doivent rester crédibles, ancrées dans les expériences réelles du CV fourni, et structurées selon la méthode STAR quand c'est pertinent.`,
        prompt: `Candidat :\n${JSON.stringify(cvData)}\n\nPoste visé : ${targetRole || "Poste ciblé"}\nEntreprise : ${targetCompany || "Entreprise ciblée"}\nOffre :\n${jobDescription || "Non fournie"}`,
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            pitch60s: {
              type: Type.STRING,
              description: "Pitch de présentation orale de 60 secondes (environ 130-150 mots), naturel à dire à voix haute.",
            },
            companyAngles: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: "3 arguments clés reliant directement le parcours du candidat aux besoins du poste.",
            },
            questions: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  id: { type: Type.STRING },
                  category: {
                    type: Type.STRING,
                    description: "Catégorie parmi : Parcours, Technique, Comportementale, Piège",
                  },
                  question: { type: Type.STRING },
                  whyAsked: { type: Type.STRING },
                  starGuide: {
                    type: Type.OBJECT,
                    properties: {
                      situation: { type: Type.STRING },
                      task: { type: Type.STRING },
                      action: { type: Type.STRING },
                      result: { type: Type.STRING },
                    },
                    required: ["situation", "task", "action", "result"],
                  },
                  sampleAnswer: { type: Type.STRING },
                  trapToAvoid: { type: Type.STRING },
                },
                required: ["id", "category", "question", "whyAsked", "starGuide", "sampleAnswer", "trapToAvoid"],
              },
            },
            questionsToAskRecruiter: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: "4 questions pertinentes et stratégiques à poser au recruteur en fin d'entretien.",
            },
          },
          required: ["pitch60s", "companyAngles", "questions", "questionsToAskRecruiter"],
        },
        thinkingLevel: ThinkingLevel.MEDIUM,
      });

      res.json(result);
    } catch (error) {
      const { status, message } = formatApiError(error);
      res.status(status).json({ error: message });
    }
  });

  // 5. Recruiter Simulator Turn
  app.post("/api/simulator/turn", async (req, res) => {
    try {
      const {
        personaId,
        difficulty,
        targetRole,
        targetCompany,
        jobDescription,
        cvSummary,
        history,
        userMessage,
        action,
      } = req.body as {
        personaId: "claire" | "marc" | "sophie";
        difficulty: "decouverte" | "standard" | "exigeant";
        targetRole: string;
        targetCompany: string;
        jobDescription: string;
        cvSummary: string;
        history: Array<{ role: "recruiter" | "candidate"; text: string }>;
        userMessage?: string;
        action: "start" | "reply";
      };

      const personaPrompt = PERSONA_INSTRUCTIONS[personaId] || PERSONA_INSTRUCTIONS.claire;
      const difficultyPrompt = DIFFICULTY_INSTRUCTIONS[difficulty] || DIFFICULTY_INSTRUCTIONS.standard;

      const transcript = history
        .map((m) => `${m.role === "recruiter" ? "Recruteur" : "Candidat"} : ${m.text}`)
        .join("\n\n");

      const turnNumber =
        action === "start" ? 1 : Math.floor(history.filter((m) => m.role === "recruiter").length) + 1;

      const prompt =
        action === "start"
          ? `Contexte du poste : ${targetRole || "Poste non précisé"} chez ${targetCompany || "l'entreprise"}.\nDescriptif de l'offre : ${jobDescription || "Non fourni"}\nRésumé du CV du candidat :\n${cvSummary}\n\nDémarre l'entretien d'embauche naturellement : salue brièvement le candidat, pose le cadre en 1-2 phrases et pose ta première question d'ouverture (ex. présentation ciblée ou motivation pour le poste).`
          : `Contexte du poste : ${targetRole || "Poste non précisé"} chez ${targetCompany || "l'entreprise"}.\nDescriptif de l'offre : ${jobDescription || "Non fourni"}\nRésumé du CV du candidat :\n${cvSummary}\n\nHistorique de l'entretien :\n${transcript}\n\nDernière réponse du candidat :\n${userMessage}\n\nRéagis de manière réaliste en tant que recruteur : rebondis brièvement sur un point précis de sa réponse, puis pose la question suivante (ou creuse si sa réponse manque de chiffres/détails). Tour actuel : ${turnNumber}. À partir du tour 6, propose éventuellement au candidat s'il a des questions ou prépare la clôture.`;

      const result = await generateStructuredJson<{
        recruiterMessage: string;
        stage: string;
        coachingHint: string;
        shouldConclude: boolean;
      }>({
        systemInstruction: `${personaPrompt}\n${difficultyPrompt}\nReste toujours dans ton rôle pendant 'recruiterMessage'. Dans 'coachingHint', donne un bref conseil confidentiel d'expert au candidat (1 à 2 phrases max) pour l'aider à structurer sa prochaine réponse.`,
        prompt,
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            recruiterMessage: {
              type: Type.STRING,
              description: "Réponse orale naturelle du recruteur en français (2 à 5 phrases max, jamais de listes à puces robotiques).",
            },
            stage: {
              type: Type.STRING,
              description: "Étape actuelle : Accueil, Parcours, Compétences, Mise en situation, Questions du candidat, ou Clôture",
            },
            coachingHint: {
              type: Type.STRING,
              description: "Conseil discret de coach pour aider le candidat à formuler sa prochaine réponse.",
            },
            shouldConclude: {
              type: Type.BOOLEAN,
              description: "true si l'entretien a atteint un point naturel de conclusion (tour >= 6), sinon false.",
            },
          },
          required: ["recruiterMessage", "stage", "coachingHint", "shouldConclude"],
        },
        thinkingLevel: ThinkingLevel.LOW,
      });

      res.json({ ...result, turnNumber });
    } catch (error) {
      const { status, message } = formatApiError(error);
      res.status(status).json({ error: message });
    }
  });

  // 6. Recruiter Simulator Debrief
  app.post("/api/simulator/debrief", async (req, res) => {
    try {
      const { personaId, targetRole, targetCompany, history } = req.body as {
        personaId: "claire" | "marc" | "sophie";
        targetRole: string;
        targetCompany: string;
        history: Array<{ role: "recruiter" | "candidate"; text: string }>;
      };

      const candidateTurns = history.filter((m) => m.role === "candidate");
      if (candidateTurns.length === 0) {
        res.status(400).json({ error: "Répondez à au moins une question avant de générer le bilan." });
        return;
      }

      const transcript = history
        .map((m) => `${m.role === "recruiter" ? "Recruteur" : "Candidat"} : ${m.text}`)
        .join("\n\n");

      const result = await generateStructuredJson({
        systemInstruction: `${PERSONA_INSTRUCTIONS[personaId] || PERSONA_INSTRUCTIONS.claire}\nTu sors maintenant du jeu de rôle pour livrer un compte-rendu d'entretien structuré, honnête, exigeant et constructif, fondé exclusivement sur les échanges réels de la transcription.`,
        prompt: `Poste visé : ${targetRole || "Poste non précisé"} chez ${targetCompany || "Entreprise non précisée"}\n\nTranscription complète :\n${transcript}`,
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            recommendation: {
              type: Type.STRING,
              description: "Avis global : 'Favorable', 'À approfondir' ou 'Réservé'",
            },
            summary: {
              type: Type.STRING,
              description: "Synthèse honnête de la prestation en 3 phrases.",
            },
            criteria: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  label: { type: Type.STRING },
                  rating: {
                    type: Type.STRING,
                    description: "Solide, Correct ou À renforcer",
                  },
                  observation: { type: Type.STRING },
                  concreteAdvice: { type: Type.STRING },
                },
                required: ["label", "rating", "observation", "concreteAdvice"],
              },
            },
            strengths: { type: Type.ARRAY, items: { type: Type.STRING } },
            improvements: { type: Type.ARRAY, items: { type: Type.STRING } },
            rewriteExample: {
              type: Type.OBJECT,
              properties: {
                userQuote: { type: Type.STRING, description: "Une réponse réelle du candidat à améliorer" },
                betterVersion: { type: Type.STRING, description: "Version retravaillée plus percutante" },
              },
              required: ["userQuote", "betterVersion"],
            },
          },
          required: ["recommendation", "summary", "criteria", "strengths", "improvements", "rewriteExample"],
        },
        thinkingLevel: ThinkingLevel.MEDIUM,
      });

      res.json(result);
    } catch (error) {
      const { status, message } = formatApiError(error);
      res.status(status).json({ error: message });
    }
  });

  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), "dist");
    app.use(express.static(distDir));
    app.get("*path", (_req, res) => {
      const indexHtml = path.join(distDir, "index.html");
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send("Application non compilée.");
      }
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`jobcoach-ai serveur actif sur http://localhost:${PORT}`);
  });
}

startServer();
