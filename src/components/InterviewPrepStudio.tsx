import { useEffect, useState } from "react";
import {
  Compass,
  Loader2,
  AlertCircle,
  Play,
  Pause,
  RotateCcw,
  ChevronDown,
  ChevronUp,
  HelpCircle,
} from "lucide-react";
import type { CvData, InterviewPrepResult, TargetJob } from "../types/career";
import { prepareInterview } from "../lib/api";

interface InterviewPrepStudioProps {
  cv: CvData;
  targetJob: TargetJob;
  onStartSimulator: () => void;
}

type FocusArea = "mixte" | "technique" | "comportemental" | "direction";

export function InterviewPrepStudio({
  cv,
  targetJob,
  onStartSimulator,
}: InterviewPrepStudioProps) {
  const [focusArea, setFocusArea] = useState<FocusArea>("mixte");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [prep, setPrep] = useState<InterviewPrepResult | null>(null);
  const [categoryFilter, setCategoryFilter] = useState<string>("Toutes");
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [notesByQuestion, setNotesByQuestion] = useState<Record<string, string>>({});

  // 60-second pitch timer
  const [secondsLeft, setSecondsLeft] = useState(60);
  const [timerRunning, setTimerRunning] = useState(false);

  useEffect(() => {
    if (!timerRunning) return;
    if (secondsLeft <= 0) {
      setTimerRunning(false);
      return;
    }
    const id = window.setInterval(() => {
      setSecondsLeft((s) => Math.max(0, s - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning, secondsLeft]);

  async function handleGeneratePrep() {
    setError(null);
    setLoading(true);
    try {
      const res = await prepareInterview({
        cvData: cv,
        targetRole: targetJob.role,
        targetCompany: targetJob.company,
        jobDescription: targetJob.jobDescription,
        focusArea,
      });
      setPrep(res);
      setCategoryFilter("Toutes");
      setExpandedId(res.questions[0]?.id ?? null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erreur lors de la préparation.");
    } finally {
      setLoading(false);
    }
  }

  const categories = prep
    ? ["Toutes", ...Array.from(new Set(prep.questions.map((q) => q.category)))]
    : [];

  const filteredQuestions = prep
    ? categoryFilter === "Toutes"
      ? prep.questions
      : prep.questions.filter((q) => q.category === categoryFilter)
    : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-slate-200">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Préparation d'entretien
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Pitch de 60 secondes, questions probables et trames STAR adaptées à votre profil.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
            {(
              [
                { id: "mixte", label: "Équilibré" },
                { id: "technique", label: "Métier" },
                { id: "comportemental", label: "STAR" },
                { id: "direction", label: "Direction" },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setFocusArea(item.id)}
                className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  focusArea === item.id ? "bg-white text-slate-900" : "text-slate-600"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleGeneratePrep}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            {loading ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Compass className="w-3.5 h-3.5" />
            )}
            {prep ? "Régénérer le guide" : "Préparer mon entretien"}
          </button>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 flex items-start gap-2.5 text-sm text-rose-800">
          <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {!prep && !loading && (
        <div className="bg-white border border-slate-200 rounded-xl p-12 text-center space-y-3">
          <Compass className="w-8 h-8 text-slate-400 mx-auto" />
          <h2 className="text-base font-semibold text-slate-900">
            Construisez votre fiche de préparation sur mesure
          </h2>
          <p className="text-sm text-slate-600 max-w-lg mx-auto leading-relaxed">
            À partir de votre CV et du poste visé ({targetJob.role || "à renseigner dans Poste visé"}), l'atelier génère un pitch chronométré, 6 questions probables avec méthode STAR et les questions pertinentes à poser au recruteur.
          </p>
          <div className="pt-2">
            <button
              type="button"
              onClick={handleGeneratePrep}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors"
            >
              Générer ma fiche de préparation
            </button>
          </div>
        </div>
      )}

      {loading && (
        <div className="bg-white border border-slate-200 rounded-xl p-12 text-center space-y-3">
          <Loader2 className="w-6 h-6 text-blue-700 animate-spin mx-auto" />
          <p className="text-sm font-medium text-slate-700">
            Préparation des questions, des trames STAR et du pitch de 60 secondes…
          </p>
        </div>
      )}

      {prep && !loading && (
        <div className="space-y-6">
          {/* Top Split: 60s Pitch + Strategic Angles */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between space-y-4">
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h2 className="text-sm font-semibold text-slate-900">
                    Pitch de présentation (60 secondes)
                  </h2>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-sm font-semibold text-slate-900 tabular-nums">
                      00:{String(secondsLeft).padStart(2, "0")}
                    </span>
                    <button
                      type="button"
                      onClick={() => setTimerRunning((r) => !r)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md whitespace-nowrap shrink-0"
                    >
                      {timerRunning ? (
                        <>
                          <Pause className="w-3 h-3" /> Pause
                        </>
                      ) : (
                        <>
                          <Play className="w-3 h-3" /> Chronométrer
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setTimerRunning(false);
                        setSecondsLeft(60);
                      }}
                      className="p-1.5 text-slate-500 hover:text-slate-900 rounded-md hover:bg-slate-100"
                      aria-label="Réinitialiser le chronomètre"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                <p className="text-sm text-slate-700 leading-relaxed bg-slate-50 border border-slate-200 rounded-lg p-4">
                  {prep.pitch60s}
                </p>
              </div>
              <p className="text-xs text-slate-500">
                Astuce : répétez-le à voix haute devant le chronomètre pour garder un débit calme et posé.
              </p>
            </div>

            <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between space-y-4">
              <div className="space-y-3">
                <h2 className="text-sm font-semibold text-slate-900">
                  3 arguments clés à placer
                </h2>
                <ul className="space-y-2.5">
                  {prep.companyAngles.map((angle, idx) => (
                    <li
                      key={idx}
                      className="text-xs sm:text-[13px] text-slate-700 leading-relaxed flex items-start gap-2.5"
                    >
                      <span className="font-mono text-xs font-semibold text-blue-700 tabular-nums mt-0.5">
                        0{idx + 1}.
                      </span>
                      <span>{angle}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="pt-3 border-t border-slate-200 flex items-center justify-between gap-3">
                <span className="text-xs text-slate-500">Prêt pour la mise en pratique ?</span>
                <button
                  type="button"
                  onClick={onStartSimulator}
                  className="px-3 py-1.5 text-xs font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors whitespace-nowrap shrink-0"
                >
                  Passer au simulateur
                </button>
              </div>
            </div>
          </div>

          {/* Question Bank */}
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-sm font-semibold text-slate-900">
                Questions probables & Méthode STAR ({filteredQuestions.length})
              </h2>
              <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg overflow-x-auto">
                {categories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategoryFilter(cat)}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                      categoryFilter === cat
                        ? "bg-white text-slate-900"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            <div className="divide-y divide-slate-200">
              {filteredQuestions.map((q) => {
                const isOpen = expandedId === q.id;
                return (
                  <div key={q.id} className="p-6 space-y-4">
                    <button
                      type="button"
                      onClick={() => setExpandedId(isOpen ? null : q.id)}
                      className="w-full text-left flex items-start justify-between gap-4"
                    >
                      <div className="space-y-1">
                        <span className="text-xs font-medium text-slate-500">{q.category}</span>
                        <h3 className="text-base font-semibold text-slate-900">{q.question}</h3>
                      </div>
                      <span className="p-1 text-slate-400 shrink-0 mt-1">
                        {isOpen ? (
                          <ChevronUp className="w-4 h-4" />
                        ) : (
                          <ChevronDown className="w-4 h-4" />
                        )}
                      </span>
                    </button>

                    {isOpen && (
                      <div className="space-y-4 pt-2">
                        <p className="text-xs text-slate-600">
                          <span className="font-semibold text-slate-800">Ce que cherche le recruteur : </span>
                          {q.whyAsked}
                        </p>

                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                          {(
                            [
                              { label: "S · Situation", text: q.starGuide.situation },
                              { label: "T · Tâche", text: q.starGuide.task },
                              { label: "A · Action", text: q.starGuide.action },
                              { label: "R · Résultat", text: q.starGuide.result },
                            ] as const
                          ).map((step) => (
                            <div
                              key={step.label}
                              className="p-3 bg-slate-50 border border-slate-200 rounded-lg space-y-1"
                            >
                              <div className="text-xs font-semibold text-slate-900">{step.label}</div>
                              <p className="text-xs text-slate-600 leading-relaxed">{step.text}</p>
                            </div>
                          ))}
                        </div>

                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                          <div className="p-4 bg-blue-50/50 border border-blue-100 rounded-lg space-y-1.5">
                            <h4 className="text-xs font-semibold text-blue-900">
                              Exemple de réponse structurée
                            </h4>
                            <p className="text-xs sm:text-[13px] text-slate-700 leading-relaxed">
                              {q.sampleAnswer}
                            </p>
                          </div>

                          <div className="p-4 bg-amber-50/60 border border-amber-200/80 rounded-lg space-y-1.5">
                            <h4 className="text-xs font-semibold text-amber-900">Piège à éviter</h4>
                            <p className="text-xs sm:text-[13px] text-slate-700 leading-relaxed">
                              {q.trapToAvoid}
                            </p>
                          </div>
                        </div>

                        <div>
                          <label className="block text-xs font-medium text-slate-700 mb-1.5">
                            Vos notes personnelles pour cette question
                          </label>
                          <textarea
                            rows={2}
                            value={notesByQuestion[q.id] || ""}
                            onChange={(e) =>
                              setNotesByQuestion((prev) => ({ ...prev, [q.id]: e.target.value }))
                            }
                            placeholder="Notez votre exemple concret, vos chiffres clés..."
                            className="w-full px-3 py-2 text-xs sm:text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600"
                          />
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Questions to ask recruiter */}
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
            <div className="flex items-center gap-2">
              <HelpCircle className="w-4 h-4 text-blue-700" />
              <h2 className="text-sm font-semibold text-slate-900">
                Questions stratégiques à poser en fin d'entretien
              </h2>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {prep.questionsToAskRecruiter.map((item, idx) => (
                <div
                  key={idx}
                  className="p-3.5 bg-slate-50 border border-slate-200 rounded-lg text-xs sm:text-[13px] text-slate-700 leading-relaxed"
                >
                  {item}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
