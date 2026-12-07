import { useState } from "react";
import {
  Plus,
  Trash2,
  Wand2,
  Printer,
  Copy,
  Check,
  FileUp,
  Loader2,
  AlertCircle,
} from "lucide-react";
import type { CvData, CvExperience, TargetJob } from "../types/career";
import { formatCvAsPlainText } from "../data/presets";
import { optimizeCv } from "../lib/api";

interface CvStudioProps {
  cv: CvData;
  targetJob: TargetJob;
  onChangeCv: (next: CvData) => void;
  onOpenTargetDrawer: () => void;
}

type EditorTab = "identite" | "experiences" | "formation";
type CvTemplate = "classique" | "moderne";

export function CvStudio({ cv, targetJob, onChangeCv, onOpenTargetDrawer }: CvStudioProps) {
  const [activeTab, setActiveTab] = useState<EditorTab>("identite");
  const [template, setTemplate] = useState<CvTemplate>("moderne");
  const [showImport, setShowImport] = useState(false);
  const [rawImportText, setRawImportText] = useState("");
  const [loadingAction, setLoadingAction] = useState<string | null>(null);
  const [aiNote, setAiNote] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const [newSkill, setNewSkill] = useState("");
  const [newLanguage, setNewLanguage] = useState("");

  async function handleExtractCv() {
    setError(null);
    setAiNote(null);
    setLoadingAction("extract");
    try {
      const res = await optimizeCv({ action: "extract_from_text", rawText: rawImportText });
      if (res.extracted) {
        const ext = res.extracted;
        onChangeCv({
          fullName: ext.fullName || "",
          headline: ext.headline || "",
          email: ext.email || "",
          phone: ext.phone || "",
          location: ext.location || "",
          linkedin: ext.linkedin || "",
          summary: ext.summary || "",
          experiences: ext.experiences.map((e, i) => ({
            id: `exp-imp-${Date.now()}-${i}`,
            role: e.role,
            company: e.company,
            period: e.period,
            location: e.location,
            bullets: e.bullets.length > 0 ? e.bullets : [""],
          })),
          education: ext.education.map((ed, i) => ({
            id: `edu-imp-${Date.now()}-${i}`,
            degree: ed.degree,
            school: ed.school,
            period: ed.period,
          })),
          skills: ext.skills || [],
          languages: ext.languages || [],
        });
        setShowImport(false);
        setRawImportText("");
        setAiNote("CV importé et structuré avec succès. Vous pouvez affiner chaque rubrique.");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Impossible d'analyser ce CV.");
    } finally {
      setLoadingAction(null);
    }
  }

  async function handleImproveSummary() {
    setError(null);
    setAiNote(null);
    setLoadingAction("summary");
    try {
      const res = await optimizeCv({
        action: "improve_summary",
        cvData: cv,
        targetRole: targetJob.role,
        targetCompany: targetJob.company,
        jobDescription: targetJob.jobDescription,
      });
      onChangeCv({
        ...cv,
        headline: res.headline ?? cv.headline,
        summary: res.summary ?? cv.summary,
      });
      if (res.advice) setAiNote(res.advice);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erreur lors de l'optimisation.");
    } finally {
      setLoadingAction(null);
    }
  }

  async function handleImproveExperience(expId: string) {
    setError(null);
    setAiNote(null);
    setLoadingAction(`exp-${expId}`);
    try {
      const res = await optimizeCv({
        action: "improve_experience",
        cvData: cv,
        experienceId: expId,
        targetRole: targetJob.role,
        targetCompany: targetJob.company,
        jobDescription: targetJob.jobDescription,
      });
      if (res.bullets) {
        onChangeCv({
          ...cv,
          experiences: cv.experiences.map((e) =>
            e.id === expId ? { ...e, bullets: res.bullets! } : e
          ),
        });
      }
      if (res.tip) setAiNote(res.tip);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erreur lors de l'optimisation.");
    } finally {
      setLoadingAction(null);
    }
  }

  async function handleTailorAll() {
    setError(null);
    setAiNote(null);
    setLoadingAction("all");
    try {
      const res = await optimizeCv({
        action: "tailor_all",
        cvData: cv,
        targetRole: targetJob.role,
        targetCompany: targetJob.company,
        jobDescription: targetJob.jobDescription,
      });
      const updatedExperiences = cv.experiences.map((exp) => {
        const match = res.experiences?.find((u) => u.id === exp.id);
        return match ? { ...exp, bullets: match.bullets } : exp;
      });
      const mergedSkills = Array.from(
        new Set([...(cv.skills || []), ...(res.suggestedSkills || [])])
      ).slice(0, 14);

      onChangeCv({
        ...cv,
        headline: res.headline ?? cv.headline,
        summary: res.summary ?? cv.summary,
        experiences: updatedExperiences,
        skills: mergedSkills,
      });
      if (res.strategyNote) setAiNote(res.strategyNote);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erreur lors de l'adaptation du CV.");
    } finally {
      setLoadingAction(null);
    }
  }

  function updateExperience(id: string, patch: Partial<CvExperience>) {
    onChangeCv({
      ...cv,
      experiences: cv.experiences.map((e) => (e.id === id ? { ...e, ...patch } : e)),
    });
  }

  function addExperience() {
    onChangeCv({
      ...cv,
      experiences: [
        {
          id: `exp-${Date.now()}`,
          role: "",
          company: "",
          period: "",
          location: "",
          bullets: [""],
        },
        ...cv.experiences,
      ],
    });
  }

  function removeExperience(id: string) {
    onChangeCv({
      ...cv,
      experiences: cv.experiences.filter((e) => e.id !== id),
    });
  }

  function handleCopyText() {
    const plain = formatCvAsPlainText(cv);
    navigator.clipboard.writeText(plain);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="space-y-6">
      {/* Studio Action Bar */}
      <div className="no-print flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-slate-200">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Rédaction & Structuration de CV
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            {targetJob.role ? (
              <>
                Ciblé pour <span className="font-medium text-slate-900">{targetJob.role}</span>
                {targetJob.company ? ` · ${targetJob.company}` : ""}
              </>
            ) : (
              "Construisez votre CV et adaptez chaque expérience au poste visé."
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setShowImport((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
          >
            <FileUp className="w-3.5 h-3.5" />
            Importer un CV brut
          </button>
          {!targetJob.jobDescription && (
            <button
              type="button"
              onClick={onOpenTargetDrawer}
              className="px-3.5 py-2 text-xs font-medium text-blue-700 bg-blue-50 border border-blue-200 rounded-lg hover:bg-blue-100 transition-colors whitespace-nowrap shrink-0"
            >
              Ajouter l'offre visée
            </button>
          )}
          <button
            type="button"
            onClick={handleTailorAll}
            disabled={loadingAction !== null}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            {loadingAction === "all" ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Wand2 className="w-3.5 h-3.5" />
            )}
            Adapter le CV à l'offre
          </button>
        </div>
      </div>

      {/* Collapsible Raw Import */}
      {showImport && (
        <div className="no-print p-5 bg-white border border-slate-200 rounded-xl space-y-3">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                Importer et structurer automatiquement votre CV existant
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Collez le texte brut de votre CV (PDF copié, LinkedIn ou document Word) pour remplir l'éditeur.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowImport(false)}
              className="text-xs font-medium text-slate-500 hover:text-slate-800 whitespace-nowrap shrink-0"
            >
              Fermer
            </button>
          </div>
          <textarea
            rows={5}
            value={rawImportText}
            onChange={(e) => setRawImportText(e.target.value)}
            placeholder="Collez ici le contenu de votre CV actuel..."
            className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
          />
          <div className="flex justify-end">
            <button
              type="button"
              onClick={handleExtractCv}
              disabled={loadingAction !== null || rawImportText.trim().length < 20}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              {loadingAction === "extract" ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Wand2 className="w-3.5 h-3.5" />
              )}
              Extraire les rubriques
            </button>
          </div>
        </div>
      )}

      {error && (
        <div className="no-print p-4 rounded-xl bg-rose-50 border border-rose-200 flex items-start gap-2.5 text-sm text-rose-800">
          <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {aiNote && (
        <div className="no-print p-4 rounded-xl bg-blue-50/70 border border-blue-200 text-sm text-slate-800 flex items-start justify-between gap-4">
          <p className="leading-relaxed">
            <span className="font-semibold text-blue-900">Note d'optimisation : </span>
            {aiNote}
          </p>
          <button
            type="button"
            onClick={() => setAiNote(null)}
            className="text-xs text-slate-500 hover:text-slate-900 shrink-0"
          >
            Masquer
          </button>
        </div>
      )}

      {/* Two-Column Split: Editor + Live A4 Preview */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-8 items-start">
        {/* Left: Structured Editor */}
        <div className="no-print xl:col-span-6 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-200 bg-slate-50/70 flex items-center gap-1 overflow-x-auto">
            {(
              [
                { id: "identite", label: "Identité & Accroche" },
                { id: "experiences", label: `Expériences (${cv.experiences.length})` },
                { id: "formation", label: "Formation & Compétences" },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  activeTab === tab.id
                    ? "bg-white text-slate-900 border border-slate-200"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="p-6 space-y-5">
            {activeTab === "identite" && (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Nom complet
                    </label>
                    <input
                      type="text"
                      value={cv.fullName}
                      onChange={(e) => onChangeCv({ ...cv, fullName: e.target.value })}
                      placeholder="Camille Vasseur"
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Titre du CV
                    </label>
                    <input
                      type="text"
                      value={cv.headline}
                      onChange={(e) => onChangeCv({ ...cv, headline: e.target.value })}
                      placeholder="Cheffe de Projet Produit"
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">E-mail</label>
                    <input
                      type="email"
                      value={cv.email}
                      onChange={(e) => onChangeCv({ ...cv, email: e.target.value })}
                      placeholder="camille@exemple.fr"
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Téléphone
                    </label>
                    <input
                      type="text"
                      value={cv.phone}
                      onChange={(e) => onChangeCv({ ...cv, phone: e.target.value })}
                      placeholder="06 42 18 75 90"
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Ville / Mobilité
                    </label>
                    <input
                      type="text"
                      value={cv.location}
                      onChange={(e) => onChangeCv({ ...cv, location: e.target.value })}
                      placeholder="Lyon, France"
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      LinkedIn ou Portfolio
                    </label>
                    <input
                      type="text"
                      value={cv.linkedin}
                      onChange={(e) => onChangeCv({ ...cv, linkedin: e.target.value })}
                      placeholder="linkedin.com/in/..."
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600"
                    />
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-200">
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <label className="text-xs font-medium text-slate-700">
                      Accroche professionnelle (3 à 4 lignes)
                    </label>
                    <button
                      type="button"
                      onClick={handleImproveSummary}
                      disabled={loadingAction !== null}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 disabled:opacity-50 rounded-md transition-colors whitespace-nowrap shrink-0"
                    >
                      {loadingAction === "summary" ? (
                        <Loader2 className="w-3 h-3 animate-spin" />
                      ) : (
                        <Wand2 className="w-3 h-3" />
                      )}
                      Améliorer l'accroche
                    </button>
                  </div>
                  <textarea
                    rows={4}
                    value={cv.summary}
                    onChange={(e) => onChangeCv({ ...cv, summary: e.target.value })}
                    placeholder="Résumez vos années d'expérience, votre cœur de métier et la valeur que vous apportez..."
                    className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600 leading-relaxed"
                  />
                </div>
              </>
            )}

            {activeTab === "experiences" && (
              <div className="space-y-6">
                <div className="flex items-center justify-between">
                  <p className="text-xs text-slate-500">
                    Privilégiez des réalisations chiffrées commençant par un verbe d'action.
                  </p>
                  <button
                    type="button"
                    onClick={addExperience}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Ajouter un poste
                  </button>
                </div>

                {cv.experiences.map((exp, index) => (
                  <div
                    key={exp.id}
                    className={`space-y-3 ${index > 0 ? "pt-6 border-t border-slate-200" : ""}`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-500 tabular-nums">
                        Expérience {index + 1}
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleImproveExperience(exp.id)}
                          disabled={loadingAction !== null}
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-md transition-colors whitespace-nowrap shrink-0"
                        >
                          {loadingAction === `exp-${exp.id}` ? (
                            <Loader2 className="w-3 h-3 animate-spin" />
                          ) : (
                            <Wand2 className="w-3 h-3" />
                          )}
                          Renforcer les puces
                        </button>
                        {cv.experiences.length > 1 && (
                          <button
                            type="button"
                            onClick={() => removeExperience(exp.id)}
                            className="p-1.5 text-slate-400 hover:text-rose-600 transition-colors"
                            aria-label="Supprimer cette expérience"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <input
                        type="text"
                        value={exp.role}
                        onChange={(e) => updateExperience(exp.id, { role: e.target.value })}
                        placeholder="Intitulé du poste"
                        className="px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600"
                      />
                      <input
                        type="text"
                        value={exp.company}
                        onChange={(e) => updateExperience(exp.id, { company: e.target.value })}
                        placeholder="Entreprise"
                        className="px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600"
                      />
                      <input
                        type="text"
                        value={exp.period}
                        onChange={(e) => updateExperience(exp.id, { period: e.target.value })}
                        placeholder="Ex. 2022 – Présent"
                        className="px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600"
                      />
                      <input
                        type="text"
                        value={exp.location}
                        onChange={(e) => updateExperience(exp.id, { location: e.target.value })}
                        placeholder="Ville"
                        className="px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600"
                      />
                    </div>

                    <div className="space-y-2">
                      <label className="block text-xs font-medium text-slate-600">
                        Réalisations et missions (une par ligne)
                      </label>
                      <textarea
                        rows={4}
                        value={exp.bullets.join("\n")}
                        onChange={(e) =>
                          updateExperience(exp.id, { bullets: e.target.value.split("\n") })
                        }
                        placeholder="Piloté le lancement de...&#10;Réduit les délais de..."
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600 leading-relaxed"
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}

            {activeTab === "formation" && (
              <div className="space-y-6">
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-semibold text-slate-900">Formation & Diplômes</h3>
                    <button
                      type="button"
                      onClick={() =>
                        onChangeCv({
                          ...cv,
                          education: [
                            ...cv.education,
                            { id: `edu-${Date.now()}`, degree: "", school: "", period: "" },
                          ],
                        })
                      }
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md whitespace-nowrap shrink-0"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Ajouter
                    </button>
                  </div>

                  {cv.education.map((edu) => (
                    <div key={edu.id} className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center">
                      <input
                        type="text"
                        value={edu.degree}
                        onChange={(e) =>
                          onChangeCv({
                            ...cv,
                            education: cv.education.map((x) =>
                              x.id === edu.id ? { ...x, degree: e.target.value } : x
                            ),
                          })
                        }
                        placeholder="Diplôme / Certification"
                        className="sm:col-span-5 px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600"
                      />
                      <input
                        type="text"
                        value={edu.school}
                        onChange={(e) =>
                          onChangeCv({
                            ...cv,
                            education: cv.education.map((x) =>
                              x.id === edu.id ? { ...x, school: e.target.value } : x
                            ),
                          })
                        }
                        placeholder="Établissement"
                        className="sm:col-span-4 px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600"
                      />
                      <input
                        type="text"
                        value={edu.period}
                        onChange={(e) =>
                          onChangeCv({
                            ...cv,
                            education: cv.education.map((x) =>
                              x.id === edu.id ? { ...x, period: e.target.value } : x
                            ),
                          })
                        }
                        placeholder="Années"
                        className="sm:col-span-2 px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          onChangeCv({
                            ...cv,
                            education: cv.education.filter((x) => x.id !== edu.id),
                          })
                        }
                        className="sm:col-span-1 p-2 text-slate-400 hover:text-rose-600"
                        aria-label="Supprimer formation"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>

                <div className="pt-5 border-t border-slate-200 space-y-3">
                  <h3 className="text-sm font-semibold text-slate-900">Compétences clés</h3>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={newSkill}
                      onChange={(e) => setNewSkill(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" && newSkill.trim()) {
                          e.preventDefault();
                          onChangeCv({ ...cv, skills: [...cv.skills, newSkill.trim()] });
                          setNewSkill("");
                        }
                      }}
                      placeholder="Ajouter une compétence (Entrée)"
                      className="flex-1 px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (newSkill.trim()) {
                          onChangeCv({ ...cv, skills: [...cv.skills, newSkill.trim()] });
                          setNewSkill("");
                        }
                      }}
                      className="px-3.5 py-2 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 whitespace-nowrap shrink-0"
                    >
                      Ajouter
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-2 pt-1">
                    {cv.skills.map((skill, idx) => (
                      <span
                        key={`${skill}-${idx}`}
                        className="inline-flex items-center gap-1.5 text-xs text-slate-700 bg-slate-100 px-2.5 py-1 rounded-md"
                      >
                        {skill}
                        <button
                          type="button"
                          onClick={() =>
                            onChangeCv({
                              ...cv,
                              skills: cv.skills.filter((_, i) => i !== idx),
                            })
                          }
                          className="text-slate-400 hover:text-slate-900"
                          aria-label={`Retirer ${skill}`}
                        >
                          ×
                        </button>
                      </span>
                    ))}
                  </div>
                </div>

                <div className="pt-5 border-t border-slate-200 space-y-3">
                  <h3 className="text-sm font-semibold text-slate-900">Langues</h3>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={newLanguage}
                      onChange={(e) => setNewLanguage(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" && newLanguage.trim()) {
                          e.preventDefault();
                          onChangeCv({ ...cv, languages: [...cv.languages, newLanguage.trim()] });
                          setNewLanguage("");
                        }
                      }}
                      placeholder="Ex. Anglais (C1 — courant)"
                      className="flex-1 px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (newLanguage.trim()) {
                          onChangeCv({ ...cv, languages: [...cv.languages, newLanguage.trim()] });
                          setNewLanguage("");
                        }
                      }}
                      className="px-3.5 py-2 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 whitespace-nowrap shrink-0"
                    >
                      Ajouter
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-2 pt-1">
                    {cv.languages.map((lang, idx) => (
                      <span
                        key={`${lang}-${idx}`}
                        className="inline-flex items-center gap-1.5 text-xs text-slate-700 bg-slate-100 px-2.5 py-1 rounded-md"
                      >
                        {lang}
                        <button
                          type="button"
                          onClick={() =>
                            onChangeCv({
                              ...cv,
                              languages: cv.languages.filter((_, i) => i !== idx),
                            })
                          }
                          className="text-slate-400 hover:text-slate-900"
                          aria-label={`Retirer ${lang}`}
                        >
                          ×
                        </button>
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right: Live A4 Preview */}
        <div className="xl:col-span-6 space-y-3">
          <div className="no-print flex items-center justify-between gap-3">
            <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
              <button
                type="button"
                onClick={() => setTemplate("moderne")}
                className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  template === "moderne" ? "bg-white text-slate-900" : "text-slate-600"
                }`}
              >
                Modèle Structuré
              </button>
              <button
                type="button"
                onClick={() => setTemplate("classique")}
                className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  template === "classique" ? "bg-white text-slate-900" : "text-slate-600"
                }`}
              >
                Modèle Classique
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleCopyText}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? "Copié" : "Copier le texte"}
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
              >
                <Printer className="w-3.5 h-3.5" />
                Imprimer / PDF
              </button>
            </div>
          </div>

          {/* Paper Sheet */}
          <div className="print-only-cv bg-white border border-slate-200 rounded-xl p-8 sm:p-10 min-h-[780px] text-slate-900">
            <header
              className={`pb-5 border-b ${
                template === "moderne" ? "border-blue-700" : "border-slate-900"
              }`}
            >
              <h2 className="text-2xl font-bold tracking-tight text-slate-900">
                {cv.fullName || "Votre Nom Prénom"}
              </h2>
              <p
                className={`text-sm font-medium mt-1 ${
                  template === "moderne" ? "text-blue-700" : "text-slate-700"
                }`}
              >
                {cv.headline || "Intitulé de votre poste cible"}
              </p>
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-600 mt-3">
                {[cv.location, cv.email, cv.phone, cv.linkedin]
                  .filter(Boolean)
                  .map((item, idx, arr) => (
                    <span key={`${item}-${idx}`} className="inline-flex items-center gap-2.5">
                      <span>{item}</span>
                      {idx < arr.length - 1 && <span aria-hidden="true">·</span>}
                    </span>
                  ))}
              </div>
            </header>

            {cv.summary && (
              <section className="py-4 border-b border-slate-100">
                <h3 className="text-xs font-bold tracking-wider uppercase text-slate-500 mb-2">
                  Profil
                </h3>
                <p className="text-xs sm:text-[13px] text-slate-700 leading-relaxed">{cv.summary}</p>
              </section>
            )}

            <section className="py-4 border-b border-slate-100 space-y-4">
              <h3 className="text-xs font-bold tracking-wider uppercase text-slate-500">
                Expériences professionnelles
              </h3>
              {cv.experiences.filter((e) => e.role || e.company).length === 0 ? (
                <p className="text-xs text-slate-400 italic">
                  Ajoutez vos expériences à gauche pour les voir apparaître ici.
                </p>
              ) : (
                cv.experiences
                  .filter((e) => e.role || e.company)
                  .map((exp) => (
                    <div key={exp.id} className="space-y-1.5">
                      <div className="flex items-baseline justify-between gap-4">
                        <h4 className="text-sm font-semibold text-slate-900">
                          {exp.role || "Poste"}
                          {exp.company ? (
                            <span className="font-normal text-slate-600"> — {exp.company}</span>
                          ) : null}
                        </h4>
                        <span className="text-xs text-slate-500 tabular-nums whitespace-nowrap shrink-0">
                          {exp.period}
                          {exp.location ? ` · ${exp.location}` : ""}
                        </span>
                      </div>
                      <ul className="list-disc pl-4 space-y-1">
                        {exp.bullets
                          .filter((b) => b.trim())
                          .map((bullet, i) => (
                            <li key={i} className="text-xs text-slate-700 leading-relaxed">
                              {bullet}
                            </li>
                          ))}
                      </ul>
                    </div>
                  ))
              )}
            </section>

            <div className="pt-4 grid grid-cols-1 sm:grid-cols-2 gap-6">
              <section className="space-y-2.5">
                <h3 className="text-xs font-bold tracking-wider uppercase text-slate-500">
                  Formation
                </h3>
                {cv.education
                  .filter((e) => e.degree || e.school)
                  .map((edu) => (
                    <div key={edu.id}>
                      <p className="text-xs font-semibold text-slate-900">{edu.degree}</p>
                      <p className="text-xs text-slate-600">
                        {edu.school}
                        {edu.period ? ` · ${edu.period}` : ""}
                      </p>
                    </div>
                  ))}
              </section>

              <section className="space-y-3">
                {cv.skills.length > 0 && (
                  <div>
                    <h3 className="text-xs font-bold tracking-wider uppercase text-slate-500 mb-1.5">
                      Compétences
                    </h3>
                    <p className="text-xs text-slate-700 leading-relaxed">
                      {cv.skills.join(" · ")}
                    </p>
                  </div>
                )}
                {cv.languages.length > 0 && (
                  <div>
                    <h3 className="text-xs font-bold tracking-wider uppercase text-slate-500 mb-1.5">
                      Langues
                    </h3>
                    <p className="text-xs text-slate-700 leading-relaxed">
                      {cv.languages.join(" · ")}
                    </p>
                  </div>
                )}
              </section>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
