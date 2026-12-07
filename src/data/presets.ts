import type { CandidateDossier, CvData, RecruiterPersona } from "../types/career";

export const RECRUITER_PERSONAS: RecruiterPersona[] = [
  {
    id: "claire",
    name: "Claire Moreau",
    role: "Responsable Acquisition de Talents",
    organization: "Entretien RH & Culture",
    focus: "Cohérence du parcours, motivation, posture collaborative et projection sur le poste.",
    avatarUrl: "/src/assets/images/recruiter_rh_claire_1796655584336.jpg",
  },
  {
    id: "marc",
    name: "Marc Delacroix",
    role: "Directeur Opérationnel",
    organization: "Entretien Métier / Hiring Manager",
    focus: "Méthodologie, réalisations concrètes, résolution de problèmes et impact chiffré.",
    avatarUrl: "/src/assets/images/recruiter_tech_marc_1796655586112.jpg",
  },
  {
    id: "sophie",
    name: "Sophie Laurent",
    role: "Associée — Conseil en Recrutement",
    organization: "Entretien Direction / Cabinet",
    focus: "Prise de recul stratégique, leadership, synthèse et gestion des objections.",
    avatarUrl: "/src/assets/images/recruiter_exec_sophie_1796655584005.jpg",
  },
];

export const EMPTY_CV: CvData = {
  fullName: "",
  headline: "",
  email: "",
  phone: "",
  location: "",
  linkedin: "",
  summary: "",
  experiences: [
    {
      id: "exp-1",
      role: "",
      company: "",
      period: "",
      location: "",
      bullets: [""],
    },
  ],
  education: [
    {
      id: "edu-1",
      degree: "",
      school: "",
      period: "",
    },
  ],
  skills: [],
  languages: ["Français (maternel)"],
};

export const SAMPLE_DOSSIER: CandidateDossier = {
  cv: {
    fullName: "Camille Vasseur",
    headline: "Cheffe de Projet Produit & Transformation Digitale",
    email: "camille.vasseur@exemple.fr",
    phone: "06 42 18 75 90",
    location: "Lyon, France",
    linkedin: "linkedin.com/in/camille-vasseur",
    summary:
      "6 ans d'expérience en pilotage de produits numériques B2B et B2C, de la découverte utilisateur au déploiement. Habituée à coordonner des équipes pluridisciplinaires (design, ingénierie, commerce) pour accélérer l'adoption et réduire les frictions opérationnelles.",
    experiences: [
      {
        id: "exp-sample-1",
        role: "Cheffe de Projet Produit Senior",
        company: "HexaFlux Solutions",
        period: "2022 – Présent",
        location: "Lyon",
        bullets: [
          "Piloté la refonte complète du portail client B2B utilisé par 14 000 entreprises, réduisant de 28 % les demandes au support de niveau 1.",
          "Animé les ateliers de priorisation trimestrielle avec les équipes commerciales et techniques autour d'indicateurs d'usage concrets.",
          "Déployé un parcours d'intégration guidé ayant augmenté l'activation des nouveaux comptes de +19 points en 4 mois.",
        ],
      },
      {
        id: "exp-sample-2",
        role: "Chargée de Projet Digital",
        company: "Atelier Nordik",
        period: "2019 – 2022",
        location: "Paris",
        bullets: [
          "Coordonné le lancement de 3 outils internes de suivi logistique en méthode agile auprès de 80 collaborateurs.",
          "Rédigé les spécifications fonctionnelles, mené 45 entretiens utilisateurs et suivi les recettes avant mise en production.",
        ],
      },
    ],
    education: [
      {
        id: "edu-sample-1",
        degree: "Master Management de l'Innovation & Projets Numériques",
        school: "IAE Lyon School of Management",
        period: "2017 – 2019",
      },
    ],
    skills: [
      "Gestion de produit",
      "Découverte utilisateur",
      "Méthodes Agiles / Scrum",
      "Rédaction de spécifications",
      "Analyse de données (SQL, Amplitude)",
      "Coordination transverse",
      "Figma & Jira",
    ],
    languages: ["Français (maternel)", "Anglais (C1 — courant professionnel)"],
  },
  targetJob: {
    role: "Product Manager Confirmée — Plateforme Clients",
    company: "Veridian Mobility",
    jobDescription:
      "Veridian Mobility recherche une Product Manager Confirmée pour piloter l'évolution de sa plateforme de gestion de flottes destinée aux entreprises européennes. Missions : mener la recherche utilisateur, définir la feuille de route produit, collaborer étroitement avec 2 squads d'ingénieurs et les équipes Customer Success, suivre les KPI d'activation et de rétention, et structurer les lancements produit. Profil recherché : 4+ ans d'expérience en gestion de produit B2B SaaS, forte capacité d'analyse, sensibilité UX, maîtrise de l'anglais professionnel et aisance relationnelle.",
  },
  coverLetterDraft: "",
  coverLetterMeta: null,
};

export function formatCvAsPlainText(cv: CvData): string {
  const lines: string[] = [];
  if (cv.fullName) lines.push(cv.fullName.toUpperCase());
  if (cv.headline) lines.push(cv.headline);
  const contact = [cv.location, cv.email, cv.phone, cv.linkedin].filter(Boolean).join(" · ");
  if (contact) lines.push(contact);

  if (cv.summary) {
    lines.push("", "PROFIL", cv.summary);
  }

  const validExps = cv.experiences.filter((e) => e.role || e.company);
  if (validExps.length > 0) {
    lines.push("", "EXPÉRIENCES PROFESSIONNELLES");
    for (const exp of validExps) {
      lines.push(`${exp.role} — ${exp.company} (${exp.period}${exp.location ? `, ${exp.location}` : ""})`);
      for (const b of exp.bullets.filter((x) => x.trim())) {
        lines.push(`• ${b}`);
      }
    }
  }

  const validEdu = cv.education.filter((e) => e.degree || e.school);
  if (validEdu.length > 0) {
    lines.push("", "FORMATION");
    for (const edu of validEdu) {
      lines.push(`${edu.degree} — ${edu.school} (${edu.period})`);
    }
  }

  if (cv.skills.length > 0) {
    lines.push("", "COMPÉTENCES", cv.skills.join(" · "));
  }
  if (cv.languages.length > 0) {
    lines.push("", "LANGUES", cv.languages.join(" · "));
  }

  return lines.join("\n").trim();
}
