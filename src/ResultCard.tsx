import { useCallback, useEffect, useState } from "react";
import {
  ShieldCheck,
  ShieldAlert,
  OctagonAlert,
  Volume2,
  PhoneCall,
  MessageCircle,
  MessageSquareQuote,
  ListChecks,
  SearchCheck,
} from "lucide-react";
import type { AnalysisResult, RiskLevel } from "./lib/types";
import { initVoices, speakCalm, stopSpeaking } from "./lib/speech";

const TONE = {
  SAFE: {
    frame: "bg-white border-mist",
    iconWrap: "bg-teal-light text-teal",
    pill: "bg-teal-light text-teal-dark",
    headline: "All Clear",
    Icon: ShieldCheck,
  },
  WARNING: {
    frame: "bg-white border-amberbrand/50",
    iconWrap: "bg-amberbrand-light text-amberbrand",
    pill: "bg-amberbrand-light text-amberbrand",
    headline: "Be Careful",
    Icon: ShieldAlert,
  },
  DANGER: {
    frame: "bg-crimson-tint border-crimson/60",
    iconWrap: "bg-crimson text-white",
    pill: "bg-crimson text-white",
    headline: "STOP — Likely Scam",
    Icon: OctagonAlert,
  },
} as const;

function shortTacticName(tactic: string): string {
  const t = tactic.toLowerCase();
  if (t.includes("police") || t.includes("cbi") || t.includes("bank") || t.includes("courier") || t.includes("authority")) {
    return "Fake Authority";
  }
  if (t.includes("secret") || t.includes("stay on")) return "Secrecy";
  if (t.includes("rush") || t.includes("urgent") || t.includes("urgency")) return "Urgency";
  if (t.includes("money") || t.includes("otp") || t.includes("secret numbers")) return "Money Trap";
  if (t.includes("control") || t.includes("app") || t.includes("screen")) return "App Trap";
  if (t.includes("arrest") || t.includes("crime") || t.includes("freeze")) return "Fake Threat";
  return tactic;
}

function warmSpokenScript(result: AnalysisResult): string {
  if (result.riskLevel === "DANGER") {
    return (
      "Hey, take a deep breath. You are completely safe. This call has classic signs of a scam. " +
      result.realityCheck +
      " Here is what to do. " +
      result.whatToSay +
      " The steps are: " +
      result.immediateSteps.join(". ") +
      " You are doing the right thing by checking. Now hang up and call your family."
    );
  }
  if (result.riskLevel === "WARNING") {
    return (
      "Please be careful. Something about this call does not feel right. " +
      result.realityCheck +
      " " +
      result.whatToSay +
      " Remember: " +
      result.immediateSteps.join(". ") +
      " Take your time. There is no rush."
    );
  }
  return (
    "Good news. This call looks safe so far. " +
    result.realityCheck +
    " Just remember one thing: never share your OTP, PIN, or bank details with anyone who calls you."
  );
}

export function ResultCard({ result }: { result: AnalysisResult }) {
  const [speaking, setSpeaking] = useState(false);
  const [stepsDone, setStepsDone] = useState<number[]>([]);
  const tone = TONE[result.riskLevel];
  const isDanger = result.riskLevel === "DANGER";

  useEffect(() => {
    initVoices();
  }, []);

  const spokenText = warmSpokenScript(result);

  const handleReadAloud = useCallback(() => {
    if (!("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    if (speaking) {
      setSpeaking(false);
      return;
    }
    speakCalm(spokenText, {
      onend: () => setSpeaking(false),
      onerror: () => setSpeaking(false),
    });
    setSpeaking(true);
  }, [speaking, spokenText]);

  useEffect(() => {
    setStepsDone([]);
    return () => stopSpeaking();
  }, [result]);

  const whatsappText = encodeURIComponent(
    `CalmShield Alert: A call I checked was flagged ${result.riskLevel}.\n\nWhy: ${result.realityCheck}\n\nWhat I will say: ${result.whatToSay}\n\nStay safe. Never share OTP or bank details on calls.`
  );

  const toggleStep = (i: number) => {
    setStepsDone((prev) =>
      prev.includes(i) ? prev.filter((x) => x !== i) : [...prev, i]
    );
  };

  return (
    <section
      aria-live="polite"
      className={`rounded-2xl border-2 p-6 sm:p-8 shadow-raised threat-transition animate-pop-in ${tone.frame}`}
    >
      {/* Threat meter header */}
      <div className="flex items-center gap-4 mb-6">
        <span
          className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl threat-transition ${tone.iconWrap} ${
            isDanger ? "animate-pulse-ring-red" : ""
          }`}
        >
          <tone.Icon className="h-8 w-8" aria-hidden="true" />
        </span>
        <div>
          <p
            className={`text-2xl font-extrabold leading-tight threat-transition ${
              isDanger ? "text-crimson" : "text-navy"
            }`}
          >
            {tone.headline}
          </p>
          <span
            className={`inline-block rounded-full px-3 py-0.5 text-base font-bold mt-1 threat-transition ${tone.pill}`}
          >
            {result.riskLevel} · {Math.round(result.confidence)}% sure
          </span>
        </div>
      </div>

      {/* Tactic pills */}
      {result.hookTactics.length > 0 && (
        <div className="flex flex-wrap gap-2 mb-5">
          {result.hookTactics.map((t, i) => (
            <span
              key={i}
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-base font-bold ${
                isDanger
                  ? "bg-white text-crimson border-2 border-crimson/30"
                  : "bg-amberbrand-light text-amberbrand border-2 border-amberbrand/30"
              }`}
            >
              <OctagonAlert className="h-4 w-4" aria-hidden="true" />
              {shortTacticName(t.tactic)}
            </span>
          ))}
        </div>
      )}

      {/* Reality check */}
      <div className="rounded-2xl bg-white border-2 border-mist p-5 mb-5">
        <h3 className="text-lg font-bold mb-2 flex items-center gap-2">
          <SearchCheck
            className={`h-5 w-5 ${isDanger ? "text-crimson" : "text-teal"}`}
            aria-hidden="true"
          />
          Reality Check
        </h3>
        <p className="text-lg leading-relaxed text-navy">{result.realityCheck}</p>
        {result.hookTactics.map((t, i) => (
          <p key={i} className="text-base text-navy/60 mt-2 italic border-l-4 border-mist pl-3">
            "{t.quote}" — {t.explanation}
          </p>
        ))}
      </div>

      {/* What to say */}
      <div
        className={`rounded-2xl p-5 mb-5 text-white threat-transition ${
          isDanger ? "bg-crimson" : "bg-teal"
        }`}
      >
        <h3 className="text-lg font-bold mb-2 flex items-center gap-2">
          <MessageSquareQuote className="h-5 w-5" aria-hidden="true" />
          {isDanger ? "Say this & Hang Up" : "What to say"}
        </h3>
        <p className="text-xl sm:text-2xl leading-relaxed font-bold">
          "{result.whatToSay}"
        </p>
      </div>

      {/* Steps */}
      <div className="rounded-2xl bg-white border-2 border-mist p-5 mb-6">
        <h3 className="text-lg font-bold mb-3 flex items-center gap-2">
          <ListChecks
            className={`h-5 w-5 ${isDanger ? "text-crimson" : "text-teal"}`}
            aria-hidden="true"
          />
          Do these things now
        </h3>
        <ul className="space-y-2">
          {result.immediateSteps.map((step, i) => (
            <li key={i}>
              <button
                type="button"
                onClick={() => toggleStep(i)}
                className={`w-full text-left text-lg rounded-xl px-4 py-2.5 border-2 transition-colors ${
                  stepsDone.includes(i)
                    ? "border-teal bg-teal-light text-teal-dark line-through"
                    : "border-mist bg-white text-navy hover:border-teal"
                }`}
              >
                <span className="mr-2 font-bold" aria-hidden="true">
                  {stepsDone.includes(i) ? "✓" : `${i + 1}.`}
                </span>
                {step}
              </button>
            </li>
          ))}
        </ul>
      </div>

      {/* Primary actions */}
      <div className="flex flex-col sm:flex-row gap-3">
        <button
          type="button"
          onClick={handleReadAloud}
          className="flex-1 min-h-[60px] rounded-full bg-navy px-5 py-3.5 text-lg font-bold text-white hover:bg-navy/90 focus:outline-none focus-visible:ring-4 focus-visible:ring-navy/30 transition-colors flex items-center justify-center gap-2"
        >
          <Volume2 className="h-6 w-6" aria-hidden="true" />
          {speaking ? "Stop Reading" : "Read Aloud"}
        </button>
        {isDanger && (
          <>
            <a
              href="tel:1930"
              className="flex-1 min-h-[60px] rounded-full bg-amberbrand px-5 py-3.5 text-lg font-bold text-white hover:bg-amberbrand/90 focus:outline-none focus-visible:ring-4 focus-visible:ring-amberbrand/30 transition-colors flex items-center justify-center gap-2 text-center"
            >
              <PhoneCall className="h-6 w-6" aria-hidden="true" />
              Call 1930 Helpline
            </a>
            <a
              href={`https://wa.me/?text=${whatsappText}`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 min-h-[60px] rounded-full bg-teal px-5 py-3.5 text-lg font-bold text-white hover:bg-teal-dark focus:outline-none focus-visible:ring-4 focus-visible:ring-teal/30 transition-colors flex items-center justify-center gap-2 text-center"
            >
              <MessageCircle className="h-6 w-6" aria-hidden="true" />
              Alert Family on WhatsApp
            </a>
          </>
        )}
      </div>
      {isDanger && (
        <p className="mt-5 text-base text-navy/60 text-center">
          The 1930 helpline is free and open 24 hours. Call it if any money was
          shared — quick action can stop the loss.
        </p>
      )}
    </section>
  );
}

export function riskWeight(level: RiskLevel) {
  return level === "DANGER" ? 2 : level === "WARNING" ? 1 : 0;
}
