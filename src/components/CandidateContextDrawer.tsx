import { X, Briefcase, Sparkles, RotateCcw } from "lucide-react";
import type { TargetJob } from "../types/career";

interface CandidateContextDrawerProps {
  open: boolean;
  onClose: () => void;
  targetJob: TargetJob;
  onUpdateTargetJob: (next: TargetJob) => void;
  onLoadSample: () => void;
  onResetDossier: () => void;
}

export function CandidateContextDrawer({
  open,
  onClose,
  targetJob,
  onUpdateTargetJob,
  onLoadSample,
  onResetDossier,
}: CandidateContextDrawerProps) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/35 backdrop-blur-[1px]">
      <div
        className="w-full max-w-lg bg-white h-full border-l border-slate-200 flex flex-col justify-between overflow-hidden"
        role="dialog"
        aria-modal="true"
        aria-label="Poste visé et dossier candidat"
      >
        <div className="px-6 py-5 border-b border-slate-200 flex items-center justify-between gap-4">
          <div className="min-w-0">
            <h2 className="text-base font-semibold text-slate-900">Offre & Poste ciblé</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Partagé automatiquement avec le CV, la relecture, la lettre et le simulateur.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors"
            aria-label="Fermer le panneau"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <Briefcase className="w-4 h-4 text-blue-700 shrink-0" />
              <span className="text-xs text-slate-700 truncate">
                Besoin d'un cas concret pour tester l'atelier ?
              </span>
            </div>
            <button
              type="button"
              onClick={onLoadSample}
              className="px-3 py-1.5 text-xs font-medium text-blue-700 bg-white border border-blue-200 rounded-lg hover:bg-blue-50 transition-colors whitespace-nowrap shrink-0"
            >
              Charger un exemple
            </button>
          </div>

          <div>
            <label htmlFor="target-role" className="block text-sm font-medium text-slate-800 mb-1.5">
              Intitulé du poste visé
            </label>
            <input
              id="target-role"
              type="text"
              value={targetJob.role}
              onChange={(e) => onUpdateTargetJob({ ...targetJob, role: e.target.value })}
              placeholder="Ex. Product Manager B2B, Développeur Full-Stack, Chargé RH..."
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
            />
          </div>

          <div>
            <label htmlFor="target-company" className="block text-sm font-medium text-slate-800 mb-1.5">
              Entreprise ciblée
            </label>
            <input
              id="target-company"
              type="text"
              value={targetJob.company}
              onChange={(e) => onUpdateTargetJob({ ...targetJob, company: e.target.value })}
              placeholder="Ex. Doctolib, Airbus, PME industrielle..."
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
            />
          </div>

          <div>
            <label htmlFor="target-jd" className="block text-sm font-medium text-slate-800 mb-1.5">
              Descriptif de l'offre d'emploi
            </label>
            <p className="text-xs text-slate-500 mb-2">
              Collez l'annonce complète pour adapter les mots-clés ATS, la lettre et les questions du recruteur.
            </p>
            <textarea
              id="target-jd"
              rows={9}
              value={targetJob.jobDescription}
              onChange={(e) => onUpdateTargetJob({ ...targetJob, jobDescription: e.target.value })}
              placeholder="Collez ici les missions, compétences attendues et contexte de l'entreprise..."
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 leading-relaxed"
            />
          </div>
        </div>

        <div className="px-6 py-4 border-t border-slate-200 bg-slate-50 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onResetDossier}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-600 hover:text-rose-700 hover:bg-rose-50 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Réinitialiser le dossier
          </button>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <Sparkles className="w-3.5 h-3.5" />
            Appliquer au studio
          </button>
        </div>
      </div>
    </div>
  );
}
