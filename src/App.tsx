import { useEffect, useState } from "react";
import {
  FileText,
  FileCheck2,
  Mail,
  Compass,
  MessagesSquare,
  Briefcase,
  Menu,
  X,
} from "lucide-react";
import type { CandidateDossier, ModuleId } from "./types/career";
import { EMPTY_CV, SAMPLE_DOSSIER } from "./data/presets";
import { CandidateContextDrawer } from "./components/CandidateContextDrawer";
import { CvStudio } from "./components/CvStudio";
import { ProofreadStudio } from "./components/ProofreadStudio";
import { CoverLetterStudio } from "./components/CoverLetterStudio";
import { InterviewPrepStudio } from "./components/InterviewPrepStudio";
import { RecruiterSimulator } from "./components/RecruiterSimulator";

const STORAGE_KEY = "cap_carriere_dossier_v1";

const NAV_ITEMS: Array<{
  id: ModuleId;
  label: string;
  subtitle: string;
  icon: typeof FileText;
}> = [
  {
    id: "cv",
    label: "Rédaction de CV",
    subtitle: "Éditeur structuré et export",
    icon: FileText,
  },
  {
    id: "proofread",
    label: "Relecture & Audit",
    subtitle: "Orthographe, impact et ATS",
    icon: FileCheck2,
  },
  {
    id: "cover-letter",
    label: "Lettre de motivation",
    subtitle: "Rédaction ciblée par ton",
    icon: Mail,
  },
  {
    id: "interview",
    label: "Préparation d'entretien",
    subtitle: "Pitch 60s et méthode STAR",
    icon: Compass,
  },
  {
    id: "simulator",
    label: "Simulateur de recruteur",
    subtitle: "Mise en situation et bilan",
    icon: MessagesSquare,
  },
];

function loadInitialDossier(): CandidateDossier {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      return JSON.parse(raw) as CandidateDossier;
    }
  } catch {
    // Ignore storage read issues
  }
  return SAMPLE_DOSSIER;
}

export default function App() {
  const [activeModule, setActiveModule] = useState<ModuleId>("cv");
  const [dossier, setDossier] = useState<CandidateDossier>(loadInitialDossier);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(dossier));
    } catch {
      // Ignore storage write issues
    }
  }, [dossier]);

  const currentNav = NAV_ITEMS.find((n) => n.id === activeModule) || NAV_ITEMS[0];

  function handleSelectModule(id: ModuleId) {
    setActiveModule(id);
    setMobileNavOpen(false);
  }

  return (
    <div className="min-h-screen flex bg-slate-50 text-slate-900">
      {/* Desktop Sidebar */}
      <aside className="no-print hidden lg:flex lg:flex-col lg:w-[264px] lg:shrink-0 bg-white border-r border-slate-200 sticky top-0 h-screen">
        <div className="px-6 py-5 border-b border-slate-200">
          <span className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap">
            jobcoach-ai
          </span>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto" aria-label="Navigation principale">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeModule === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectModule(item.id)}
                className={`w-full text-left px-3.5 py-2.5 rounded-lg flex items-start gap-3 transition-colors ${
                  active
                    ? "bg-blue-50 text-blue-800"
                    : "text-slate-700 hover:bg-slate-100 hover:text-slate-900"
                }`}
              >
                <Icon
                  className={`w-4 h-4 mt-0.5 shrink-0 ${
                    active ? "text-blue-700" : "text-slate-400"
                  }`}
                />
                <div className="min-w-0">
                  <div className="text-sm font-medium truncate">{item.label}</div>
                  <div className="text-xs text-slate-500 truncate">{item.subtitle}</div>
                </div>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-200 space-y-2.5">
          <div className="text-xs text-slate-500">Dossier actif</div>
          <div className="text-sm font-semibold text-slate-900 truncate">
            {dossier.cv.fullName || "Candidat sans nom"}
          </div>
          <div className="text-xs text-slate-600 truncate">
            {dossier.targetJob.role || "Poste cible non défini"}
          </div>
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="w-full mt-1 px-3 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap"
          >
            Configurer l'offre cible
          </button>
        </div>
      </aside>

      {/* Mobile Navigation Drawer */}
      {mobileNavOpen && (
        <div className="no-print fixed inset-0 z-50 lg:hidden flex bg-slate-950/35">
          <div className="w-72 bg-white h-full border-r border-slate-200 flex flex-col justify-between">
            <div>
              <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
                <span className="font-display text-base font-bold text-slate-900">
                  jobcoach-ai
                </span>
                <button
                  type="button"
                  onClick={() => setMobileNavOpen(false)}
                  className="p-1.5 text-slate-500 hover:text-slate-900"
                  aria-label="Fermer le menu"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <nav className="p-3 space-y-1">
                {NAV_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const active = activeModule === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleSelectModule(item.id)}
                      className={`w-full text-left px-3 py-2.5 rounded-lg flex items-center gap-3 text-sm font-medium ${
                        active ? "bg-blue-50 text-blue-800" : "text-slate-700 hover:bg-slate-100"
                      }`}
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </button>
                  );
                })}
              </nav>
            </div>
          </div>
          <div className="flex-1" onClick={() => setMobileNavOpen(false)} />
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar Contract */}
        <header className="no-print bg-white border-b border-slate-200 px-5 sm:px-8 h-16 flex items-center justify-between gap-8 sticky top-0 z-30">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              className="lg:hidden p-2 -ml-2 text-slate-600 hover:text-slate-900 rounded-lg"
              aria-label="Ouvrir le menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-slate-400 hidden sm:inline whitespace-nowrap">
                jobcoach-ai
              </span>
              <span className="text-slate-300 hidden sm:inline" aria-hidden="true">
                /
              </span>
              <span className="font-medium text-slate-900 truncate">{currentNav.label}</span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <Briefcase className="w-3.5 h-3.5" />
            Poste visé & Offre
          </button>
        </header>

        <main className="flex-1 p-5 sm:p-8 max-w-[1280px] w-full mx-auto">
          {activeModule === "cv" && (
            <CvStudio
              cv={dossier.cv}
              targetJob={dossier.targetJob}
              onChangeCv={(cv) => setDossier((prev) => ({ ...prev, cv }))}
              onOpenTargetDrawer={() => setDrawerOpen(true)}
            />
          )}

          {activeModule === "proofread" && (
            <ProofreadStudio
              cv={dossier.cv}
              coverLetterDraft={dossier.coverLetterDraft}
              targetJob={dossier.targetJob}
            />
          )}

          {activeModule === "cover-letter" && (
            <CoverLetterStudio
              cv={dossier.cv}
              targetJob={dossier.targetJob}
              draft={dossier.coverLetterDraft}
              meta={dossier.coverLetterMeta}
              onChangeDraft={(coverLetterDraft, coverLetterMeta) =>
                setDossier((prev) => ({ ...prev, coverLetterDraft, coverLetterMeta }))
              }
              onOpenTargetDrawer={() => setDrawerOpen(true)}
            />
          )}

          {activeModule === "interview" && (
            <InterviewPrepStudio
              cv={dossier.cv}
              targetJob={dossier.targetJob}
              onStartSimulator={() => setActiveModule("simulator")}
            />
          )}

          {activeModule === "simulator" && (
            <RecruiterSimulator
              cv={dossier.cv}
              targetJob={dossier.targetJob}
              onOpenTargetDrawer={() => setDrawerOpen(true)}
            />
          )}
        </main>
      </div>

      <CandidateContextDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        targetJob={dossier.targetJob}
        onUpdateTargetJob={(targetJob) => setDossier((prev) => ({ ...prev, targetJob }))}
        onLoadSample={() => {
          setDossier(SAMPLE_DOSSIER);
          setDrawerOpen(false);
        }}
        onResetDossier={() => {
          setDossier({
            cv: EMPTY_CV,
            targetJob: { role: "", company: "", jobDescription: "" },
            coverLetterDraft: "",
            coverLetterMeta: null,
          });
          setDrawerOpen(false);
        }}
      />
    </div>
  );
}
