import { useState } from "react";
import {
  Mail,
  Wand2,
  Loader2,
  Copy,
  Check,
  Download,
  AlertCircle,
  RefreshCw,
} from "lucide-react";
import type {
  CoverLetterResult,
  CoverLetterTone,
  CvData,
  TargetJob,
} from "../types/career";
import { generateCoverLetter } from "../lib/api";

interface CoverLetterStudioProps {
  cv: CvData;
  targetJob: TargetJob;
  draft: string;
  meta: CoverLetterResult | null;
  onChangeDraft: (draft: string, meta: CoverLetterResult | null) => void;
  onOpenTargetDrawer: () => void;
}

const TONES: { id: CoverLetterTone; label: string; hint: string }[] = [
  { id: "Moderne", label: "Moderne & Directe", hint: "Fluide, structurée Vous / Moi / Nous" },
  { id: "Formel", label: "Classique & Institutionnelle", hint: "Soutenu, adapté aux grands groupes" },
  { id: "Dynamique", label: "Engagée & Impact", hint: "Orientée résultats, start-up / scale-up" },
];

export function CoverLetterStudio({
  cv,
  targetJob,
  draft,
  meta,
  onChangeDraft,
  onOpenTargetDrawer,
}: CoverLetterStudioProps) {
  const [tone, setTone] = useState<CoverLetterTone>("Moderne");
  const [highlights, setHighlights] = useState("");
  const [refineInstruction, setRefineInstruction] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  async function handleGenerate(customInstruction?: string) {
    setError(null);
    setLoading(true);
    try {
      const res = await generateCoverLetter({
        cvData: cv,
        targetRole: targetJob.role,
        targetCompany: targetJob.company,
        jobDescription: targetJob.jobDescription,
        tone,
        keyHighlights: highlights,
        currentDraft: customInstruction ? draft : undefined,
        instruction: customInstruction,
      });
      onChangeDraft(res.fullText, res);
      if (customInstruction) setRefineInstruction("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erreur lors de la rédaction.");
    } finally {
      setLoading(false);
    }
  }

  function handleCopy() {
    if (!draft) return;
    navigator.clipboard.writeText(draft);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  function handleDownload() {
    if (!draft) return;
    const blob = new Blob([draft], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `lettre-motivation-${(targetJob.company || "candidature")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-slate-200">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Lettre de motivation ciblée
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Rédigée à partir de votre parcours réel et structurée autour des enjeux de l'entreprise.
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenTargetDrawer}
          className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
        >
          Modifier l'offre visée
        </button>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 flex items-start gap-2.5 text-sm text-rose-800">
          <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-8 items-start">
        {/* Left: Configuration */}
        <div className="xl:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <div className="space-y-2">
            <span className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
              Registre rédactionnel
            </span>
            <div className="space-y-2">
              {TONES.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTone(item.id)}
                  className={`w-full text-left px-4 py-3 rounded-lg border transition-colors ${
                    tone === item.id
                      ? "bg-blue-50/70 border-blue-600 text-slate-900"
                      : "bg-white border-slate-200 text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  <div className="text-sm font-medium">{item.label}</div>
                  <div className="text-xs text-slate-500 mt-0.5">{item.hint}</div>
                </button>
              ))}
            </div>
          </div>

          <div>
            <label htmlFor="letter-highlights" className="block text-sm font-medium text-slate-800 mb-1.5">
              Éléments spécifiques à valoriser (optionnel)
            </label>
            <textarea
              id="letter-highlights"
              rows={4}
              value={highlights}
              onChange={(e) => setHighlights(e.target.value)}
              placeholder="Ex. Disponibilité immédiate, double compétence produit & data, recommandation interne, passion pour le secteur de la mobilité..."
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600 leading-relaxed"
            />
          </div>

          <button
            type="button"
            onClick={() => handleGenerate()}
            disabled={loading}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap"
          >
            {loading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Wand2 className="w-4 h-4" />
            )}
            {draft ? "Générer une nouvelle version" : "Rédiger la lettre de motivation"}
          </button>

          {meta?.rationale && (
            <div className="pt-4 border-t border-slate-200 space-y-1.5">
              <h3 className="text-xs font-semibold text-slate-700">Angle éditorial retenu</h3>
              <p className="text-xs text-slate-600 leading-relaxed">{meta.rationale}</p>
            </div>
          )}
        </div>

        {/* Right: Editable Letter */}
        <div className="xl:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-200">
            <div className="min-w-0">
              <h2 className="text-sm font-semibold text-slate-900">
                {meta?.subject ? `Objet : ${meta.subject}` : "Éditeur de lettre"}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                {draft.trim() ? `${draft.trim().split(/\s+/).length} mots` : "Prêt pour la rédaction"}
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleCopy}
                disabled={!draft}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 disabled:opacity-40 rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? "Copié" : "Copier"}
              </button>
              <button
                type="button"
                onClick={handleDownload}
                disabled={!draft}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 disabled:opacity-40 rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                <Download className="w-3.5 h-3.5" />
                Exporter .txt
              </button>
            </div>
          </div>

          {!draft && !loading ? (
            <div className="py-16 text-center space-y-2">
              <Mail className="w-8 h-8 text-slate-400 mx-auto" />
              <p className="text-sm font-medium text-slate-800">
                Votre lettre apparaîtra ici
              </p>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                Choisissez le registre souhaité à gauche et cliquez sur « Rédiger la lettre de motivation ».
              </p>
            </div>
          ) : (
            <textarea
              rows={16}
              value={draft}
              onChange={(e) => onChangeDraft(e.target.value, meta)}
              className="w-full px-4 py-3 text-sm text-slate-800 bg-slate-50/50 border border-slate-200 rounded-lg focus:outline-none focus:border-blue-600 leading-relaxed"
            />
          )}

          {draft && (
            <div className="pt-2 space-y-2.5">
              <div className="flex flex-wrap items-center gap-2">
                {[
                  "Rendre plus concise (250 mots max)",
                  "Renforcer l'accroche sur l'entreprise",
                  "Mettre davantage en avant les résultats chiffrés",
                ].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    disabled={loading}
                    onClick={() => handleGenerate(preset)}
                    className="px-2.5 py-1 text-xs text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors whitespace-nowrap shrink-0"
                  >
                    {preset}
                  </button>
                ))}
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={refineInstruction}
                  onChange={(e) => setRefineInstruction(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && refineInstruction.trim()) {
                      e.preventDefault();
                      handleGenerate(refineInstruction.trim());
                    }
                  }}
                  placeholder="Ou demandez un ajustement précis (ex. mentionner ma mobilité à Paris)..."
                  className="flex-1 px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600"
                />
                <button
                  type="button"
                  disabled={loading || !refineInstruction.trim()}
                  onClick={() => handleGenerate(refineInstruction.trim())}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap shrink-0"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  Affiner
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
