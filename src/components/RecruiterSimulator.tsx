import { useEffect, useRef, useState } from "react";
import {
  Send,
  Loader2,
  AlertCircle,
  Flag,
  RotateCcw,
  Lightbulb,
  CheckCircle2,
  AlertTriangle,
  Mic,
  MicOff,
} from "lucide-react";
import type {
  CvData,
  InterviewDifficulty,
  RecruiterPersonaId,
  SimulatorDebrief,
  SimulatorMessage,
  TargetJob,
} from "../types/career";
import { RECRUITER_PERSONAS, formatCvAsPlainText } from "../data/presets";
import { generateSimulatorDebrief, runSimulatorTurn } from "../lib/api";

interface RecruiterSimulatorProps {
  cv: CvData;
  targetJob: TargetJob;
  onOpenTargetDrawer: () => void;
}

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  0: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onend: (() => void) | null;
  onerror: (() => void) | null;
  start: () => void;
  stop: () => void;
}

function getSpeechRecognitionConstructor(): (new () => SpeechRecognitionLike) | null {
  const win = window as unknown as Record<string, unknown>;
  const ctor = win.SpeechRecognition || win.webkitSpeechRecognition;
  return typeof ctor === "function" ? (ctor as new () => SpeechRecognitionLike) : null;
}

export function RecruiterSimulator({
  cv,
  targetJob,
  onOpenTargetDrawer,
}: RecruiterSimulatorProps) {
  const [personaId, setPersonaId] = useState<RecruiterPersonaId>("claire");
  const [difficulty, setDifficulty] = useState<InterviewDifficulty>("standard");
  const [showCoach, setShowCoach] = useState(true);

  const [sessionActive, setSessionActive] = useState(false);
  const [messages, setMessages] = useState<SimulatorMessage[]>([]);
  const [stage, setStage] = useState("Accueil");
  const [coachingHint, setCoachingHint] = useState("");
  const [shouldConclude, setShouldConclude] = useState(false);

  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [debriefLoading, setDebriefLoading] = useState(false);
  const [debrief, setDebrief] = useState<SimulatorDebrief | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Elapsed session seconds
  const [elapsedSec, setElapsedSec] = useState(0);
  const [listening, setListening] = useState(false);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  const activePersona =
    RECRUITER_PERSONAS.find((p) => p.id === personaId) || RECRUITER_PERSONAS[0];

  useEffect(() => {
    if (!sessionActive || debrief) return;
    const id = window.setInterval(() => setElapsedSec((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [sessionActive, debrief]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, loading]);

  function formatDuration(sec: number) {
    const mins = Math.floor(sec / 60);
    const rem = sec % 60;
    return `${String(mins).padStart(2, "0")}:${String(rem).padStart(2, "0")}`;
  }

  async function handleStartSimulation() {
    setError(null);
    setDebrief(null);
    setMessages([]);
    setElapsedSec(0);
    setShouldConclude(false);
    setLoading(true);
    setSessionActive(true);

    try {
      const res = await runSimulatorTurn({
        action: "start",
        personaId,
        difficulty,
        targetRole: targetJob.role,
        targetCompany: targetJob.company,
        jobDescription: targetJob.jobDescription,
        cvSummary: formatCvAsPlainText(cv),
        history: [],
      });

      setMessages([
        {
          id: `msg-${Date.now()}`,
          role: "recruiter",
          text: res.recruiterMessage,
          stage: res.stage,
          coachingHint: res.coachingHint,
          timestamp: new Date().toLocaleTimeString("fr-FR", {
            hour: "2-digit",
            minute: "2-digit",
          }),
        },
      ]);
      setStage(res.stage);
      setCoachingHint(res.coachingHint);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Impossible de démarrer la simulation.");
      setSessionActive(false);
    } finally {
      setLoading(false);
    }
  }

  async function handleSendReply() {
    const trimmed = input.trim();
    if (!trimmed || loading) return;

    const userMsg: SimulatorMessage = {
      id: `msg-user-${Date.now()}`,
      role: "candidate",
      text: trimmed,
      timestamp: new Date().toLocaleTimeString("fr-FR", {
        hour: "2-digit",
        minute: "2-digit",
      }),
    };

    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput("");
    setError(null);
    setLoading(true);

    try {
      const res = await runSimulatorTurn({
        action: "reply",
        personaId,
        difficulty,
        targetRole: targetJob.role,
        targetCompany: targetJob.company,
        jobDescription: targetJob.jobDescription,
        cvSummary: formatCvAsPlainText(cv),
        history: nextHistory.map((m) => ({ role: m.role, text: m.text })),
        userMessage: trimmed,
      });

      setMessages((prev) => [
        ...prev,
        {
          id: `msg-rec-${Date.now()}`,
          role: "recruiter",
          text: res.recruiterMessage,
          stage: res.stage,
          coachingHint: res.coachingHint,
          timestamp: new Date().toLocaleTimeString("fr-FR", {
            hour: "2-digit",
            minute: "2-digit",
          }),
        },
      ]);
      setStage(res.stage);
      setCoachingHint(res.coachingHint);
      setShouldConclude(res.shouldConclude);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erreur lors de l'échange.");
    } finally {
      setLoading(false);
    }
  }

  async function handleFinishAndDebrief() {
    setError(null);
    setDebriefLoading(true);
    try {
      const res = await generateSimulatorDebrief({
        personaId,
        targetRole: targetJob.role,
        targetCompany: targetJob.company,
        history: messages.map((m) => ({ role: m.role, text: m.text })),
      });
      setDebrief(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Impossible de générer le bilan.");
    } finally {
      setDebriefLoading(false);
    }
  }

  function handleToggleDictation() {
    if (listening && recognitionRef.current) {
      recognitionRef.current.stop();
      setListening(false);
      return;
    }

    const Ctor = getSpeechRecognitionConstructor();
    if (!Ctor) {
      setError("La dictée vocale n'est pas prise en charge sur ce navigateur.");
      return;
    }

    const recognition = new Ctor();
    recognition.lang = "fr-FR";
    recognition.interimResults = false;
    recognition.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript;
      if (transcript) {
        setInput((prev) => (prev ? `${prev} ${transcript}` : transcript));
      }
    };
    recognition.onerror = () => setListening(false);
    recognition.onend = () => setListening(false);

    recognitionRef.current = recognition;
    setListening(true);
    recognition.start();
  }

  function handleReset() {
    setSessionActive(false);
    setMessages([]);
    setDebrief(null);
    setCoachingHint("");
    setElapsedSec(0);
    setError(null);
  }

  const candidateReplyCount = messages.filter((m) => m.role === "candidate").length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-slate-200">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Simulateur de recruteur
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Entraînez-vous en conditions réelles face à un recruteur et recevez un débriefing détaillé.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenTargetDrawer}
            className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
          >
            {targetJob.role ? `Poste : ${targetJob.role}` : "Définir le poste visé"}
          </button>
          {sessionActive && (
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Changer d'interlocuteur
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 flex items-start gap-2.5 text-sm text-rose-800">
          <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Setup Screen */}
      {!sessionActive && (
        <div className="space-y-6">
          <div className="space-y-3">
            <h2 className="text-sm font-semibold text-slate-900">
              1. Choisissez votre interlocuteur
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {RECRUITER_PERSONAS.map((persona) => {
                const selected = persona.id === personaId;
                return (
                  <button
                    key={persona.id}
                    type="button"
                    onClick={() => setPersonaId(persona.id)}
                    className={`text-left bg-white rounded-xl border p-5 transition-colors flex flex-col gap-4 ${
                      selected
                        ? "border-blue-700 ring-1 ring-blue-700"
                        : "border-slate-200 hover:border-slate-300"
                    }`}
                  >
                    <div className="flex items-center gap-3.5">
                      <div className="w-14 h-14 rounded-lg overflow-hidden bg-slate-100 shrink-0">
                        <img
                          src={persona.avatarUrl}
                          alt={persona.name}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-slate-900 truncate">
                          {persona.name}
                        </div>
                        <div className="text-xs text-blue-700 font-medium truncate">
                          {persona.role}
                        </div>
                        <div className="text-xs text-slate-500 truncate">
                          {persona.organization}
                        </div>
                      </div>
                    </div>
                    <p className="text-xs text-slate-600 leading-relaxed">{persona.focus}</p>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-wrap items-center justify-between gap-6">
            <div className="space-y-2">
              <span className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
                2. Niveau d'exigence
              </span>
              <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
                {(
                  [
                    { id: "decouverte", label: "Bienveillant" },
                    { id: "standard", label: "Réaliste" },
                    { id: "exigeant", label: "Sélectif" },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setDifficulty(item.id)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                      difficulty === item.id ? "bg-white text-slate-900" : "text-slate-600"
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            <label className="inline-flex items-center gap-2.5 text-xs font-medium text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={showCoach}
                onChange={(e) => setShowCoach(e.target.checked)}
                className="rounded border-slate-300 text-blue-700 focus:ring-blue-600"
              />
              Afficher les conseils discrets du coach pendant l'entretien
            </label>

            <button
              type="button"
              onClick={handleStartSimulation}
              disabled={loading}
              className="px-5 py-2.5 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              Démarrer l'entretien
            </button>
          </div>
        </div>
      )}

      {/* Active Simulation */}
      {sessionActive && !debrief && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* Chat Area */}
          <div className="xl:col-span-8 bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col h-[640px]">
            {/* Session Header */}
            <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-50/70 flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3 min-w-0">
                <img
                  src={activePersona.avatarUrl}
                  alt={activePersona.name}
                  referrerPolicy="no-referrer"
                  className="w-10 h-10 rounded-lg object-cover shrink-0"
                />
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-slate-900 truncate">
                    {activePersona.name}
                  </div>
                  <div className="text-xs text-slate-500 truncate">
                    {activePersona.role} · Phase : {stage}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-3 shrink-0">
                <span className="font-mono text-xs font-medium text-slate-600 tabular-nums">
                  {formatDuration(elapsedSec)}
                </span>
                <button
                  type="button"
                  onClick={handleFinishAndDebrief}
                  disabled={candidateReplyCount === 0 || debriefLoading}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 disabled:opacity-40 rounded-lg transition-colors whitespace-nowrap shrink-0"
                >
                  {debriefLoading ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Flag className="w-3.5 h-3.5" />
                  )}
                  Terminer & Bilan
                </button>
              </div>
            </div>

            {/* Transcript */}
            <div ref={scrollRef} className="flex-1 overflow-y-auto p-6 space-y-5 bg-white">
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex gap-3 ${
                    msg.role === "candidate" ? "justify-end" : "justify-start"
                  }`}
                >
                  {msg.role === "recruiter" && (
                    <img
                      src={activePersona.avatarUrl}
                      alt={activePersona.name}
                      referrerPolicy="no-referrer"
                      className="w-8 h-8 rounded-lg object-cover shrink-0 mt-0.5"
                    />
                  )}
                  <div
                    className={`max-w-[80%] rounded-xl px-4 py-3 text-sm leading-relaxed ${
                      msg.role === "candidate"
                        ? "bg-blue-700 text-white"
                        : "bg-slate-100 text-slate-800"
                    }`}
                  >
                    <p className="whitespace-pre-wrap">{msg.text}</p>
                    <div
                      className={`text-[11px] mt-1.5 tabular-nums ${
                        msg.role === "candidate" ? "text-blue-200" : "text-slate-400"
                      }`}
                    >
                      {msg.timestamp}
                    </div>
                  </div>
                </div>
              ))}

              {loading && (
                <div className="flex items-center gap-3 text-xs text-slate-500">
                  <img
                    src={activePersona.avatarUrl}
                    alt={activePersona.name}
                    referrerPolicy="no-referrer"
                    className="w-8 h-8 rounded-lg object-cover shrink-0"
                  />
                  <span className="inline-flex items-center gap-2 bg-slate-100 px-3.5 py-2.5 rounded-xl">
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    {activePersona.name} formule sa question…
                  </span>
                </div>
              )}
            </div>

            {/* Composer */}
            <div className="p-4 border-t border-slate-200 bg-slate-50/70 space-y-2">
              {shouldConclude && (
                <div className="flex items-center justify-between gap-2 text-xs text-blue-800 bg-blue-50 px-3 py-2 rounded-lg">
                  <span>L'entretien arrive à son terme naturel. Vous pouvez conclure ou demander le bilan.</span>
                  <button
                    type="button"
                    onClick={handleFinishAndDebrief}
                    className="font-semibold underline whitespace-nowrap shrink-0"
                  >
                    Voir le bilan
                  </button>
                </div>
              )}

              <div className="flex items-end gap-2">
                <textarea
                  rows={2}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      handleSendReply();
                    }
                  }}
                  placeholder="Rédigez votre réponse comme à l'oral (Entrée pour envoyer)..."
                  className="flex-1 px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600 resize-none leading-relaxed"
                />
                <button
                  type="button"
                  onClick={handleToggleDictation}
                  className={`p-2.5 rounded-lg border transition-colors shrink-0 ${
                    listening
                      ? "bg-rose-50 border-rose-300 text-rose-700"
                      : "bg-white border-slate-300 text-slate-600 hover:text-slate-900"
                  }`}
                  title={listening ? "Arrêter la dictée vocale" : "Dicter ma réponse"}
                  aria-label="Dictée vocale"
                >
                  {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                </button>
                <button
                  type="button"
                  onClick={handleSendReply}
                  disabled={loading || !input.trim()}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap shrink-0"
                >
                  <Send className="w-4 h-4" />
                  Répondre
                </button>
              </div>
            </div>
          </div>

          {/* Right: Live Coach & Context */}
          <div className="xl:col-span-4 space-y-4">
            {showCoach && (
              <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-2.5">
                <div className="flex items-center gap-2 text-xs font-semibold text-blue-800">
                  <Lightbulb className="w-4 h-4" />
                  Conseil discret pour votre réponse
                </div>
                <p className="text-xs sm:text-[13px] text-slate-700 leading-relaxed">
                  {coachingHint ||
                    "Structurez votre réponse en 3 temps : contexte, action personnelle et résultat concret."}
                </p>
              </div>
            )}

            <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Repères de séance
              </h3>
              <div className="space-y-2 text-xs text-slate-600">
                <div className="flex justify-between gap-2">
                  <span>Poste visé</span>
                  <span className="font-medium text-slate-900 text-right truncate max-w-[180px]">
                    {targetJob.role || "Général"}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span>Échanges complétés</span>
                  <span className="font-mono font-medium text-slate-900 tabular-nums">
                    {candidateReplyCount}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span>Mode</span>
                  <span className="font-medium text-slate-900 capitalize">{difficulty}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Debrief Report */}
      {debrief && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6">
          <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-slate-200">
            <div className="space-y-1.5 max-w-2xl">
              <div className="inline-flex items-center gap-2 text-sm font-semibold text-slate-900">
                {debrief.recommendation === "Favorable" ? (
                  <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                ) : (
                  <AlertTriangle className="w-5 h-5 text-amber-600" />
                )}
                Avis d'entretien : {debrief.recommendation}
              </div>
              <p className="text-sm text-slate-700 leading-relaxed">{debrief.summary}</p>
            </div>

            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Nouvel entretien
            </button>
          </div>

          {/* Evaluation Grid */}
          <div className="divide-y divide-slate-200 border border-slate-200 rounded-lg">
            {debrief.criteria.map((c, idx) => (
              <div key={idx} className="p-4 grid grid-cols-1 md:grid-cols-12 gap-3 items-start">
                <div className="md:col-span-3">
                  <div className="text-sm font-semibold text-slate-900">{c.label}</div>
                  <div
                    className={`text-xs font-medium mt-0.5 ${
                      c.rating === "Solide"
                        ? "text-emerald-700"
                        : c.rating === "Correct"
                        ? "text-blue-700"
                        : "text-amber-700"
                    }`}
                  >
                    Niveau : {c.rating}
                  </div>
                </div>
                <div className="md:col-span-5 text-xs sm:text-[13px] text-slate-700 leading-relaxed">
                  {c.observation}
                </div>
                <div className="md:col-span-4 text-xs text-slate-600 leading-relaxed">
                  <span className="font-semibold text-slate-800">Conseil : </span>
                  {c.concreteAdvice}
                </div>
              </div>
            ))}
          </div>

          {/* Strengths vs Improvements */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-emerald-800">
                Points forts observés
              </h3>
              <ul className="space-y-1.5 list-disc pl-4 text-sm text-slate-700">
                {debrief.strengths.map((s, i) => (
                  <li key={i}>{s}</li>
                ))}
              </ul>
            </div>
            <div className="space-y-2">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-amber-800">
                Axes à travailler
              </h3>
              <ul className="space-y-1.5 list-disc pl-4 text-sm text-slate-700">
                {debrief.improvements.map((imp, i) => (
                  <li key={i}>{imp}</li>
                ))}
              </ul>
            </div>
          </div>

          {/* Rewrite Example */}
          <div className="pt-5 border-t border-slate-200 space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Exemple de réponse reformulée
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg space-y-1">
                <div className="text-xs font-semibold text-slate-500">Votre formulation</div>
                <p className="text-xs sm:text-[13px] text-slate-700 leading-relaxed">
                  « {debrief.rewriteExample.userQuote} »
                </p>
              </div>
              <div className="p-4 bg-blue-50/60 border border-blue-200 rounded-lg space-y-1">
                <div className="text-xs font-semibold text-blue-900">Formulation à plus fort impact</div>
                <p className="text-xs sm:text-[13px] text-slate-800 leading-relaxed">
                  « {debrief.rewriteExample.betterVersion} »
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
