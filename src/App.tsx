import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  PhoneCall,
  PhoneOff,
  ShieldCheck,
  ClipboardPaste,
  Loader2,
  AlertTriangle,
  History,
  Volume2,
  VolumeX,
  Sparkles,
  ShieldAlert,
  Play,
  Mic,
  BadgeCheck,
  Landmark,
  Package,
  Banknote,
} from "lucide-react";
import { ResultCard } from "./ResultCard";
import { useVoiceListener } from "./hooks/useVoiceListener";
import { DEMOS } from "./lib/demos";
import { strengthenSafeTone } from "./lib/analyze";
import type { AnalysisResult } from "./lib/types";
import { supabase } from "./lib/supabase";
import { stopSpeaking, speakCaller, initVoices } from "./lib/speech";

const API_ENDPOINTS = [
  "/api/analyze",
  `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/analyze`,
];

const DEMO_ICONS = [Landmark, Package, Banknote];

/** Split transcript into sentences and mark scam-signal phrases. */
const FLAG_PATTERNS: { re: RegExp; label: string }[] = [
  {
    re: /digital arrest|arrest warrant|under arrest|non-?bailable|arrested?/i,
    label: "Fake Authority",
  },
  {
    re: /cbi|police|inspector|officer|crime branch|narcotics|customs|fedex|kyc|rbi/i,
    label: "Fake Authority",
  },
  {
    re: /don'?t tell|do not tell|confidential|do not disconnect|stay on (this |the )?(video )?call|do not hang up/i,
    label: "Secrecy",
  },
  {
    re: /immediately|right now|within (two|2) hours|few minutes|few hours|last warning|or else/i,
    label: "Urgency",
  },
  {
    re: /otp|one time password|\bpin\b|cvv|card number|card details|upi/i,
    label: "Money Trap",
  },
  {
    re: /verification (fee|deposit)|clearance fee|safe account|safety account|transfer your (balance|money)|pay|deposit|rupees/i,
    label: "Money Trap",
  },
  {
    re: /money laundering|drug|case (has been )?(registered|against)|fraud case/i,
    label: "Fake Case",
  },
];

interface TranscriptToken {
  text: string;
  flag: string | null;
}

function buildTokens(transcript: string): TranscriptToken[] {
  const sentences = transcript
    .split(/(?<=[.!?])\s+/)
    .filter((s) => s.trim().length > 0);

  return sentences.map((sentence) => {
    let flag: string | null = null;
    for (const p of FLAG_PATTERNS) {
      if (p.re.test(sentence)) {
        flag = p.label;
        break;
      }
    }
    return { text: sentence.trim(), flag };
  });
}

function App() {
  const [transcript, setTranscript] = useState("");
  const [manualDraft, setManualDraft] = useState("");
  const [analyzing, setAnalyzing] = useState(false);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [analyzeError, setAnalyzeError] = useState<string | null>(null);
  const [activeDemo, setActiveDemo] = useState<string | null>(null);
  const [recentCount, setRecentCount] = useState(0);
  const [soundOn, setSoundOn] = useState(true);
  const [backendLive, setBackendLive] = useState<boolean | null>(null);

  const transcriptRef = useRef("");
  const analyzedRef = useRef<string | null>(null);
  const soundOnRef = useRef(true);
  soundOnRef.current = soundOn;
  const activeDemoRef = useRef<string | null>(null);
  const demoRunIdRef = useRef(0);

  useEffect(() => {
    initVoices();
  }, []);

  const { listening, supported, error: listenError, start, stop } =
    useVoiceListener((text) => {
      transcriptRef.current = text;
      setTranscript(text);
    });

  useEffect(() => {
    return () => {
      demoRunIdRef.current += 1;
      stopSpeaking();
    };
  }, []);

  const analyze = useCallback(async (text: string, source: string) => {
    const trimmed = text.trim();
    if (trimmed.length < 5) {
      setAnalyzeError(
        "There is not enough call text yet. Wait a few more seconds, or type what the caller said."
      );
      return;
    }
    if (analyzedRef.current === trimmed) return; // already checked this text
    analyzedRef.current = trimmed;
    setAnalyzeError(null);
    setAnalyzing(true);
    try {
      let data: any = null;
      let lastError: unknown = null;
      for (const endpoint of API_ENDPOINTS) {
        try {
          const headers: Record<string, string> = {
            "Content-Type": "application/json",
          };
          if (endpoint.includes("functions/v1")) {
            headers.Authorization = `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`;
          }
          const res = await fetch(endpoint, {
            method: "POST",
            headers,
            body: JSON.stringify({ transcript: trimmed }),
          });
          if (!res.ok) throw new Error(`Request failed (${res.status})`);
          const json = await res.json();
          if (json?.error) throw new Error(json.error);
          data = json;
          setBackendLive(true);
          break;
        } catch (e) {
          lastError = e;
        }
      }
      if (!data) {
        setBackendLive(false);
        throw lastError ?? new Error("All analysis endpoints failed");
      }

      const analysis: AnalysisResult = strengthenSafeTone(
        {
          riskLevel: data.riskLevel,
          confidence: data.confidence,
          hookTactics: data.hookTactics ?? [],
          realityCheck: data.realityCheck,
          whatToSay: data.whatToSay,
          immediateSteps: data.immediateSteps ?? [],
        },
        trimmed
      );
      setResult(analysis);

      supabase
        .from("scam_checks")
        .insert({
          transcript: trimmed.slice(0, 6000),
          source,
          risk_level: analysis.riskLevel,
          confidence: Math.round(analysis.confidence),
          result: analysis,
        })
        .then(({ error: dbError }) => {
          if (!dbError) setRecentCount((c) => c + 1);
        });
    } catch (err) {
      analyzedRef.current = null;
      setAnalyzeError(
        "We could not check this call right now. Please try again in a moment."
      );
      console.error(err);
    } finally {
      setAnalyzing(false);
    }
  }, []);

  const clearDemo = useCallback(() => {
    demoRunIdRef.current += 1; // cancels any running sequential demo loop
    activeDemoRef.current = null;
    setActiveDemo(null);
    stopSpeaking();
  }, []);

  const toggleListening = () => {
    if (listening) {
      stop();
      analyze(transcriptRef.current, "voice");
    } else {
      clearDemo();
      stopSpeaking();
      setResult(null);
      analyzedRef.current = null;
      start();
    }
  };

  const stopAndCheck = () => {
    if (listening) stop();
    analyze(transcriptRef.current, "voice");
  };

  const runDemo = (demoId: string) => {
    const demo = DEMOS.find((d) => d.id === demoId);
    if (!demo) return;
    demoRunIdRef.current += 1;
    stopSpeaking();
    if (listening) stop();
    setResult(null);
    setAnalyzeError(null);
    analyzedRef.current = null;
    activeDemoRef.current = demoId;
    setActiveDemo(demoId);
    setTranscript("");

    const runId = demoRunIdRef.current;
    const isCancelled = () => demoRunIdRef.current !== runId;
    const pause = (ms: number) =>
      new Promise<void>((resolve) => window.setTimeout(resolve, ms));

    const loop = async () => {
      let accumulated = "";
      for (let i = 0; i < demo.lines.length; i++) {
        if (isCancelled()) return;
        const line = demo.lines[i];
        accumulated += (accumulated ? " " : "") + line;
        transcriptRef.current = accumulated;
        setTranscript(accumulated);

        if (soundOnRef.current) {
          await speakCaller(line);
          if (isCancelled()) return;
          await pause(700);
        } else {
          await pause(2500);
        }
        if (isCancelled()) return;
        if (i === 3) analyze(accumulated, "demo");
      }
      if (isCancelled()) return;
      activeDemoRef.current = null;
      setActiveDemo(null);
      stopSpeaking();
      analyze(accumulated, "demo");
    };
    loop();
  };

  const analyzeManual = () => {
    clearDemo();
    if (listening) stop();
    const text = manualDraft.trim() || transcript.trim();
    if (manualDraft.trim()) {
      transcriptRef.current = manualDraft.trim();
      setTranscript(manualDraft.trim());
    }
    analyze(text, "manual");
  };

  const hasTranscript = transcript.trim().length > 0;
  const tokens = useMemo(() => buildTokens(transcript), [transcript]);
  const flaggedCount = tokens.filter((t) => t.flag).length;

  return (
    <div className="min-h-screen bg-surface text-navy">
      {/* ---------- Trust Header ---------- */}
      <header className="sticky top-0 z-20 bg-white/90 backdrop-blur border-b border-mist shadow-card">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-navy text-white shadow-card shrink-0">
              <ShieldCheck className="h-6 w-6" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h1 className="text-xl font-extrabold leading-tight">
                CalmShield
              </h1>
              <p className="text-sm sm:text-base text-navy/60 leading-tight truncate">
                Scam call protector
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            {backendLive !== null && (
              <span
                role="status"
                className={`hidden sm:inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-sm font-bold animate-pop-in ${
                  backendLive
                    ? "bg-teal-light text-teal-dark"
                    : "bg-amberbrand-light text-amberbrand"
                }`}
              >
                {backendLive ? (
                  <>
                    <Sparkles className="h-4 w-4" aria-hidden="true" />
                    Gemini AI Live
                  </>
                ) : (
                  <>
                    <ShieldAlert className="h-4 w-4" aria-hidden="true" />
                    Offline Shield Active
                  </>
                )}
              </span>
            )}
            <a
              href="tel:1930"
              className="inline-flex items-center gap-2 rounded-full bg-crimson px-3.5 sm:px-4 py-2 text-sm sm:text-base font-bold text-white hover:bg-crimson/90 transition-colors shadow-card"
            >
              <PhoneCall className="h-4 w-4" aria-hidden="true" />
              <span className="hidden md:inline">1930 Cyber Helpline</span>
              <span className="md:hidden">1930</span>
            </a>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 sm:px-6 py-6 sm:py-8 pb-20 space-y-6">
        {/* ---------- Hero Command Card ---------- */}
        <section className="rounded-2xl bg-white border border-mist shadow-card p-6 sm:p-8">
          <div className="text-center max-w-2xl mx-auto">
            <p className="text-base sm:text-lg font-semibold text-teal uppercase tracking-wide mb-2">
              On a scary call? Put it on speaker.
            </p>
            <h2 className="text-3xl sm:text-4xl font-extrabold leading-tight mb-6">
              We'll tell you if it's a scam.
            </h2>

            {/* Primary pulsing pill button */}
            <button
              type="button"
              onClick={toggleListening}
              aria-pressed={listening}
              className={`mx-auto flex items-center justify-center gap-4 rounded-full px-8 sm:px-12 py-5 sm:py-6 text-xl sm:text-2xl font-extrabold text-white shadow-raised transition-all focus:outline-none focus-visible:ring-4 focus-visible:ring-teal/40 ${
                listening
                  ? "bg-crimson hover:bg-crimson/90 animate-pulse-ring-red"
                  : "bg-teal hover:bg-teal-dark animate-pulse-ring"
              }`}
            >
              {listening ? (
                <>
                  <PhoneOff className="h-8 w-8" aria-hidden="true" />
                  Stop & Check Call
                </>
              ) : (
                <>
                  <PhoneCall className="h-8 w-8" aria-hidden="true" />
                  Start Listening to Call
                </>
              )}
            </button>

            {/* Animated audio waveform while listening */}
            <div className="h-10 mt-5 flex items-end justify-center gap-1.5" aria-hidden="true">
              {listening
                ? [0, 1, 2, 3, 4, 5, 6].map((i) => (
                    <span
                      key={i}
                      className="wave-bar w-2 rounded-full bg-teal"
                      style={{
                        height: `${18 + ((i * 7) % 22)}px`,
                        animationDelay: `${i * 0.12}s`,
                      }}
                    />
                  ))
                : [18, 26, 34, 26, 18].map((h, i) => (
                    <span
                      key={i}
                      className="w-2 rounded-full bg-mist"
                      style={{ height: `${h}px` }}
                    />
                  ))}
            </div>

            {listening && (
              <p className="mt-2 text-lg text-teal-dark font-semibold animate-fade-in">
                Listening... keep the phone on speaker. Press again to stop and
                get your answer.
              </p>
            )}
            {!supported && (
              <p className="mt-2 text-base text-amberbrand bg-amberbrand-light rounded-xl px-4 py-3">
                Live listening is not available in this browser. Please type or
                paste what the caller said below.
              </p>
            )}
            {listenError && (
              <p className="mt-2 text-base text-crimson bg-crimson-tint rounded-xl px-4 py-3">
                {listenError}
              </p>
            )}

            <button
              type="button"
              onClick={stopAndCheck}
              disabled={!hasTranscript || analyzing}
              className="mt-4 rounded-full border-2 border-mist bg-white px-6 py-3 text-lg font-bold text-navy hover:border-teal hover:text-teal-dark disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              Check What Was Heard So Far
            </button>
          </div>

          {/* Demo bar */}
          <div className="mt-8 pt-6 border-t border-mist">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
              <p className="text-lg font-bold flex items-center gap-2">
                <Play className="h-5 w-5 text-teal" aria-hidden="true" />
                Try a Live Scam Demo
              </p>
              <button
                type="button"
                onClick={() => {
                  const next = !soundOn;
                  setSoundOn(next);
                  if (!next) stopSpeaking();
                }}
                aria-pressed={soundOn}
                className={`self-start inline-flex items-center gap-2 rounded-full border-2 px-4 py-1.5 text-base font-bold transition-colors ${
                  soundOn
                    ? "border-teal bg-teal-light text-teal-dark"
                    : "border-mist bg-surface text-navy/60"
                }`}
              >
                {soundOn ? (
                  <>
                    <Volume2 className="h-4 w-4" aria-hidden="true" />
                    Sound On
                  </>
                ) : (
                  <>
                    <VolumeX className="h-4 w-4" aria-hidden="true" />
                    Sound Off
                  </>
                )}
              </button>
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              {DEMOS.map((demo, idx) => {
                const Icon = DEMO_ICONS[idx] ?? Play;
                return (
                  <button
                    key={demo.id}
                    type="button"
                    onClick={() =>
                      activeDemo === demo.id ? clearDemo() : runDemo(demo.id)
                    }
                    disabled={activeDemo !== null && activeDemo !== demo.id}
                    className={`flex items-center gap-3 rounded-full px-5 py-3.5 text-left transition-all disabled:opacity-40 border-2 ${
                      activeDemo === demo.id
                        ? "border-teal bg-teal-light"
                        : "border-mist bg-white hover:border-teal hover:bg-teal-light/40"
                    }`}
                  >
                    <Icon className="h-6 w-6 text-teal shrink-0" aria-hidden="true" />
                    <span className="min-w-0">
                      <span className="block text-base font-bold leading-tight">
                        {demo.title}
                      </span>
                      {activeDemo === demo.id && (
                        <span className="block text-sm text-teal-dark font-semibold mt-0.5">
                          Playing... tap to stop
                        </span>
                      )}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* ---------- Two-column workspace ---------- */}
        <div className="grid gap-6 lg:grid-cols-2 items-start">
          {/* Left: live transcript with speech bubbles */}
          <section className="rounded-2xl bg-white border border-mist shadow-card p-6 sm:p-8 min-h-[320px]">
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-xl font-bold">Live Call Transcript</h2>
              {listening && (
                <span className="inline-flex items-center gap-2 text-base font-bold text-crimson animate-fade-in">
                  <span className="h-2.5 w-2.5 rounded-full bg-crimson animate-pulse" />
                  Live
                </span>
              )}
            </div>

            {hasTranscript ? (
              <div className="space-y-3 max-h-[460px] overflow-y-auto pr-1">
                {tokens.map((token, i) => (
                  <div
                    key={i}
                    className={`flex ${i % 2 === 0 ? "justify-start" : "justify-end"}`}
                  >
                    <div
                      className={`relative max-w-[85%] rounded-2xl px-4 py-3 text-lg leading-relaxed animate-fade-in ${
                        i % 2 === 0
                          ? "bg-surface border border-mist rounded-tl-md"
                          : "bg-teal-light/60 border border-teal/30 rounded-tr-md"
                      }`}
                    >
                      {token.flag && (
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold uppercase tracking-wide mr-2 align-middle ${
                            token.flag === "Fake Authority" ||
                            token.flag === "Fake Case"
                              ? "bg-crimson text-white"
                              : "bg-amberbrand text-white"
                          }`}
                        >
                          <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                          {token.flag}
                        </span>
                      )}
                      {token.text}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center text-center py-14 text-navy/50">
                <Mic className="h-10 w-10 mb-3" aria-hidden="true" />
                <p className="text-lg max-w-xs">
                  Press "Start Listening" above, or run a scam demo. The caller's
                  words will appear here.
                </p>
              </div>
            )}

            {/* Manual paste fallback */}
            <div className="mt-6 pt-6 border-t border-mist">
              <p className="text-lg font-bold mb-3 flex items-center gap-2">
                <ClipboardPaste className="h-5 w-5 text-teal" aria-hidden="true" />
                Or paste what the caller said
              </p>
              <textarea
                value={manualDraft}
                onChange={(e) => setManualDraft(e.target.value)}
                rows={4}
                placeholder="Example: Sir, this is CBI officer. Your Aadhaar card is linked to a money laundering case. Pay 50,000 rupees immediately..."
                className="w-full rounded-2xl border-2 border-mist focus:border-teal focus:outline-none p-4 text-lg leading-relaxed transition-colors"
              />
              <button
                type="button"
                onClick={analyzeManual}
                disabled={analyzing}
                className="mt-3 w-full rounded-full bg-navy px-6 py-3.5 text-lg font-bold text-white hover:bg-navy/90 disabled:opacity-50 transition-colors flex items-center justify-center gap-2"
              >
                {analyzing ? (
                  <>
                    <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
                    Checking the call...
                  </>
                ) : (
                  "Check This Text for Scam"
                )}
              </button>
            </div>
          </section>

          {/* Right: threat meter / result column */}
          <section className="space-y-6 lg:sticky lg:top-24">
            {analyzing && (
              <div className="rounded-2xl bg-white border border-mist shadow-card p-8 text-center animate-fade-in">
                <Loader2
                  className="h-10 w-10 animate-spin text-teal mx-auto mb-3"
                  aria-hidden="true"
                />
                <p className="text-xl font-bold">
                  Checking the call carefully...
                </p>
                <p className="text-lg text-navy/60">
                  This takes only a few seconds.
                </p>
              </div>
            )}

            {analyzeError && (
              <div className="rounded-2xl bg-crimson-tint border-2 border-crimson/40 p-6 flex items-start gap-3 animate-fade-in">
                <AlertTriangle
                  className="h-8 w-8 text-crimson shrink-0"
                  aria-hidden="true"
                />
                <p className="text-lg text-crimson">{analyzeError}</p>
              </div>
            )}

            {result && !analyzing ? (
              <ResultCard result={result} />
            ) : (
              !analyzing &&
              !analyzeError && (
                <div className="rounded-2xl bg-white border border-mist shadow-card p-6 sm:p-8 text-center threat-transition">
                  <span
                    className={`mx-auto flex h-16 w-16 items-center justify-center rounded-full mb-4 threat-transition ${
                      flaggedCount > 0 ? "bg-amberbrand-light" : "bg-teal-light"
                    }`}
                  >
                    <ShieldCheck
                      className={`h-8 w-8 threat-transition ${
                        flaggedCount > 0 ? "text-amberbrand" : "text-teal"
                      }`}
                      aria-hidden="true"
                    />
                  </span>
                  <p className="text-xl font-bold mb-1">
                    {flaggedCount > 0
                      ? `${flaggedCount} suspicious line${flaggedCount > 1 ? "s" : ""} heard`
                      : "No threats detected yet"}
                  </p>
                  <p className="text-lg text-navy/60">
                    {flaggedCount > 0
                      ? "Keep the call running. CalmShield is watching every word."
                      : "CalmShield is quietly watching every word for you."}
                  </p>
                  <div className="mt-4 flex items-center justify-center gap-2 text-base text-navy/50">
                    <BadgeCheck className="h-4 w-4 text-teal" aria-hidden="true" />
                    Checks run automatically as words arrive
                  </div>
                </div>
              )
            )}

            {recentCount > 0 && (
              <p className="text-base text-navy/50 flex items-center justify-center gap-2">
                <History className="h-4 w-4" aria-hidden="true" />
                {recentCount} check{recentCount > 1 ? "s" : ""} saved safely in
                this session.
              </p>
            )}
          </section>
        </div>
      </main>

      <footer className="bg-white border-t border-mist py-6">
        <p className="text-center text-base text-navy/60 px-4">
          CalmShield never asks for your bank details. In trouble? Call the
          Cyber Helpline <strong>1930</strong> or visit cybercrime.gov.in
        </p>
      </footer>
    </div>
  );
}

export default App;
