import { useState } from "react";
import {
  FileCheck2,
  Loader2,
  AlertCircle,
  Check,
  Copy,
  Import,
  CheckCircle2,
  AlertTriangle,
} from "lucide-react";
import type { CvData, ProofreadResult, TargetJob } from "../types/career";
import { formatCvAsPlainText } from "../data/presets";
import { proofreadDocument } from "../lib/api";

interface ProofreadStudioProps {
  cv: CvData;
  coverLetterDraft: string;
  targetJob: TargetJob;
}

export function ProofreadStudio({ cv, coverLetterDraft, targetJob }: ProofreadStudioProps) {
  const [docType, setDocType] = useState<"cv" | "lettre">("cv");
  const [content, setContent] = useState<string>(() => formatCvAsPlainText(cv));
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<ProofreadResult | null>(null);
  const [appliedIds, setAppliedIds] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  function handleImportFromDossier(type: "cv" | "lettre") {
    setDocType(type);
    if (type === "cv") {
      setContent(formatCvAsPlainText(cv));
    } else {
      setContent(coverLetterDraft || "");
    }
    setResult(null);
    setAppliedIds([]);
  }

  async function handleRunAudit() {
    setError(null);
    setLoading(true);
    setAppliedIds([]);
    try {
      const res = await proofreadDocument({
        documentType: docType,
        content,
        targetRole: targetJob.role,
        jobDescription: targetJob.jobDescription,
      });
      setResult(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erreur lors de la relecture.");
    } finally {
      setLoading(false);
    }
  }

  function applyCorrection(id: string, original: string, suggestion: string) {
    if (!original || !content.includes(original)) {
      return;
    }
    setContent((prev) => prev.replace(original, suggestion));
    setAppliedIds((prev) => [...prev, id]);
  }

  function applyFullImprovedText() {
    if (!result?.improvedText) return;
    setContent(result.improvedText);
    setAppliedIds(result.corrections.map((c) => c.id));
  }

  function handleCopy() {
    navigator.clipboard.writeText(result?.improvedText || content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-slate-200">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Relecture & Audit de candidature
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Correction orthographique, syntaxe, impact des verbes d'action et correspondance avec l'offre.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
            <button
              type="button"
              onClick={() => handleImportFromDossier("cv")}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                docType === "cv" ? "bg-white text-slate-900" : "text-slate-600"
              }`}
            >
              CV
            </button>
            <button
              type="button"
              onClick={() => handleImportFromDossier("lettre")}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                docType === "lettre" ? "bg-white text-slate-900" : "text-slate-600"
              }`}
            >
              Lettre de motivation
            </button>
          </div>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 flex items-start gap-2.5 text-sm text-rose-800">
          <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-8 items-start">
        {/* Left: Text Editor */}
        <div className="xl:col-span-6 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-sm font-semibold text-slate-900">
              Texte à relire ({docType === "cv" ? "CV" : "Lettre"})
            </h2>
            <button
              type="button"
              onClick={() => handleImportFromDossier(docType)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <Import className="w-3.5 h-3.5" />
              Synchroniser depuis le dossier
            </button>
          </div>

          <textarea
            rows={18}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder={
              docType === "cv"
                ? "Collez ici le texte de votre CV ou cliquez sur « Synchroniser depuis le dossier »..."
                : "Collez ici votre lettre de motivation à relire et améliorer..."
            }
            className="w-full px-3.5 py-3 text-sm bg-slate-50/70 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 leading-relaxed"
          />

          <div className="flex items-center justify-between gap-4 pt-1">
            <span className="text-xs text-slate-500 tabular-nums">
              {content.trim() ? `${content.trim().split(/\s+/).length} mots` : "0 mot"}
            </span>
            <button
              type="button"
              onClick={handleRunAudit}
              disabled={loading || content.trim().length < 30}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              {loading ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <FileCheck2 className="w-3.5 h-3.5" />
              )}
              Lancer la relecture complète
            </button>
          </div>
        </div>

        {/* Right: Diagnostic & Corrections */}
        <div className="xl:col-span-6 space-y-5">
          {!result && !loading && (
            <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-2">
              <FileCheck2 className="w-8 h-8 text-slate-400 mx-auto" />
              <h3 className="text-sm font-semibold text-slate-900">
                Aucun audit lancé pour ce texte
              </h3>
              <p className="text-xs text-slate-500 max-w-md mx-auto leading-relaxed">
                Lancez la relecture pour détecter les fautes d'orthographe, les tournures passives et les mots-clés manquants par rapport à votre offre cible.
              </p>
            </div>
          )}

          {loading && (
            <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-3">
              <Loader2 className="w-6 h-6 text-blue-700 animate-spin mx-auto" />
              <p className="text-sm font-medium text-slate-700">
                Analyse grammaticale, stylistique et ATS en cours…
              </p>
            </div>
          )}

          {result && !loading && (
            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-6">
              {/* Verdict */}
              <div className="space-y-2 pb-5 border-b border-slate-200">
                <div className="flex items-center justify-between gap-3">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-900">
                    {result.readabilityLevel === "Prêt à envoyer" ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    ) : (
                      <AlertTriangle className="w-4 h-4 text-amber-600" />
                    )}
                    Diagnostic : {result.readabilityLevel}
                  </span>
                  <button
                    type="button"
                    onClick={applyFullImprovedText}
                    className="px-3 py-1.5 text-xs font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors whitespace-nowrap shrink-0"
                  >
                    Appliquer la version corrigée
                  </button>
                </div>
                <p className="text-sm text-slate-700 leading-relaxed">{result.overallVerdict}</p>
              </div>

              {/* Keywords Comparison */}
              {(result.matchedKeywords.length > 0 || result.missingKeywords.length > 0) && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pb-5 border-b border-slate-200">
                  <div>
                    <h3 className="text-xs font-semibold text-emerald-800 mb-1.5">
                      Mots-clés présents
                    </h3>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      {result.matchedKeywords.length > 0
                        ? result.matchedKeywords.join(" · ")
                        : "Aucun mot-clé spécifique identifié."}
                    </p>
                  </div>
                  <div>
                    <h3 className="text-xs font-semibold text-amber-800 mb-1.5">
                      Notions à intégrer si pertinent
                    </h3>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      {result.missingKeywords.length > 0
                        ? result.missingKeywords.join(" · ")
                        : "Couverture satisfaisante."}
                    </p>
                  </div>
                </div>
              )}

              {/* Corrections List */}
              <div className="space-y-3">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Points d'amélioration ({result.corrections.length})
                </h3>
                {result.corrections.length === 0 ? (
                  <p className="text-sm text-emerald-700">
                    Aucune erreur majeure relevée sur ce texte.
                  </p>
                ) : (
                  <div className="divide-y divide-slate-200 border border-slate-200 rounded-lg">
                    {result.corrections.map((corr) => {
                      const isApplied = appliedIds.includes(corr.id);
                      const canApplyInline =
                        !isApplied && Boolean(corr.original && content.includes(corr.original));
                      return (
                        <div key={corr.id} className="p-4 space-y-2">
                          <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                            <span className="font-medium text-slate-700">
                              {corr.category} ·{" "}
                              <span
                                className={
                                  corr.severity === "critique" ? "text-rose-700" : "text-amber-700"
                                }
                              >
                                {corr.severity === "critique" ? "Prioritaire" : "Recommandation"}
                              </span>
                            </span>
                            {isApplied ? (
                              <span className="inline-flex items-center gap-1 text-emerald-700 font-medium">
                                <Check className="w-3.5 h-3.5" />
                                Appliqué
                              </span>
                            ) : canApplyInline ? (
                              <button
                                type="button"
                                onClick={() =>
                                  applyCorrection(corr.id, corr.original, corr.suggestion)
                                }
                                className="text-xs font-medium text-blue-700 hover:underline whitespace-nowrap shrink-0"
                              >
                                Remplacer
                              </button>
                            ) : null}
                          </div>
                          <p className="text-xs text-rose-700 line-through">{corr.original}</p>
                          <p className="text-xs font-medium text-emerald-800">{corr.suggestion}</p>
                          <p className="text-xs text-slate-600">{corr.explanation}</p>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Improved Full Copy */}
              <div className="pt-4 border-t border-slate-200 space-y-2">
                <div className="flex items-center justify-between gap-3">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Texte complet révisé
                  </h3>
                  <button
                    type="button"
                    onClick={handleCopy}
                    className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md whitespace-nowrap shrink-0"
                  >
                    {copied ? (
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                    {copied ? "Copié" : "Copier"}
                  </button>
                </div>
                <pre className="whitespace-pre-wrap font-sans text-xs text-slate-700 bg-slate-50 border border-slate-200 rounded-lg p-4 leading-relaxed max-h-64 overflow-y-auto">
                  {result.improvedText}
                </pre>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
