let voicesLoaded = false;

const ROBOTIC = [
  "fred",
  "albert",
  "zarvox",
  "trinoids",
  "bad news",
  "bells",
  "whisper",
  "cellos",
  "organ",
  "superstar",
  "jester",
  "wobble",
  "sandwich",
  "grandma",
  "grandpa",
  "good",
  "bahh",
  "boing",
  "bubbles",
  "deranged",
  "hysterical",
  "junior",
  "kathy",
  "ralph",
];

function isRobotic(voice: SpeechSynthesisVoice): boolean {
  const name = voice.name.toLowerCase();
  return ROBOTIC.some((r) => name.includes(r));
}

function pickVoice(
  voices: SpeechSynthesisVoice[],
  preferred: string[]
): SpeechSynthesisVoice | null {
  if (voices.length === 0) return null;
  const usable = voices.filter((v) => !isRobotic(v) && v.lang.startsWith("en"));
  const pool = usable.length > 0 ? usable : voices.filter((v) => !isRobotic(v));
  if (pool.length === 0) return voices[0] ?? null;
  for (const name of preferred) {
    const hit = pool.find((v) => v.name.toLowerCase().includes(name.toLowerCase()));
    if (hit) return hit;
  }
  return pool[0];
}

type Listener = () => void;
const CALM_LISTENERS = new Set<Listener>();
const CALLER_LISTENERS = new Set<Listener>();

function listenOnce(set: Set<Listener>, cb: Listener) {
  set.add(cb);
  window.speechSynthesis.addEventListener("voiceschanged", () => {
    // Re-check every time the browser reports voices.
    const v = window.speechSynthesis.getVoices();
    if (v.length > 0) {
      voicesLoaded = true;
      set.delete(cb);
      window.speechSynthesis.removeEventListener("voiceschanged", cb as unknown as EventListener);
      cb();
    }
  });
}

function waitForVoices(set: Set<Listener>): Promise<void> {
  if (voicesLoaded && window.speechSynthesis.getVoices().length > 0) {
    return Promise.resolve();
  }
  const existing = window.speechSynthesis.getVoices();
  if (existing.length > 0) {
    voicesLoaded = true;
    return Promise.resolve();
  }
  return new Promise((resolve) => {
    listenOnce(set, resolve);
    // Safety: resolve after 1.5s even if voiceschanged never fires.
    window.setTimeout(resolve, 1500);
  });
}

export interface SpeakOptions {
  rate: number;
  pitch: number;
  preferredVoices: string[];
  onend?: () => void;
  onerror?: () => void;
}

export async function speak(
  text: string,
  opts: SpeakOptions
): Promise<boolean> {
  if (!("speechSynthesis" in window)) {
    opts.onerror?.();
    return false;
  }
  if (voicesLoaded) {
    window.speechSynthesis.onvoiceschanged = null;
  }
  await waitForVoices(CALM_LISTENERS);
  if (!("speechSynthesis" in window)) {
    opts.onerror?.();
    return false;
  }

  const voices = window.speechSynthesis.getVoices();
  const voice = pickVoice(voices, opts.preferredVoices);

  return new Promise<boolean>((resolve) => {
    // If something cancelled us immediately, report done.
    if (!("speechSynthesis" in window)) {
      resolve(false);
      return;
    }
    const utter = new SpeechSynthesisUtterance(text);
    utter.rate = opts.rate;
    utter.pitch = opts.pitch;
    if (voice) utter.voice = voice;
    let settled = false;
    const finish = (ok: boolean) => {
      if (!settled) {
        settled = true;
        resolve(ok);
        if (ok) opts.onend?.();
        else opts.onerror?.();
      }
    };
    utter.onend = () => finish(true);
    utter.onerror = () => finish(false);
    // Safety: if the engine stalls, don't hang forever (text length based).
    const guard = window.setTimeout(
      () => {
        if (!settled) {
          window.speechSynthesis.cancel();
          finish(false);
        }
      },
      Math.max(8000, text.length * 180)
    );
    const clearGuard = () => {
      window.clearTimeout(guard);
    };
    utter.onend = () => {
      clearGuard();
      finish(true);
    };
    utter.onerror = () => {
      clearGuard();
      finish(false);
    };
    window.speechSynthesis.speak(utter);
  });
}

export function stopSpeaking() {
  if ("speechSynthesis" in window) window.speechSynthesis.cancel();
}

// CalmShield narrator voice: warm, friendly, natural female-leaning voices.
export async function speakCalm(text: string, opts?: { onend?: () => void; onerror?: () => void }) {
  return speak(text, {
    rate: 0.94,
    pitch: 1.0,
    preferredVoices: [
      "Samantha",
      "Google US English",
      "Karen",
      "Moira",
      "Microsoft Aria",
      "Microsoft Jenny",
    ],
    onend: opts?.onend,
    onerror: opts?.onerror,
  });
}

// Demo scammer caller voice: distinct, slightly lower and brisker.
export async function speakCaller(text: string, opts?: { onend?: () => void; onerror?: () => void }) {
  return speak(text, {
    rate: 0.98,
    pitch: 0.92,
    preferredVoices: [
      "Daniel",
      "Google UK English Male",
      "Rishi",
      "Alex",
      "Google UK English Male",
    ],
    onend: opts?.onend,
    onerror: opts?.onerror,
  });
}

export function initVoices() {
  if (!("speechSynthesis" in window)) return;
  const voices = window.speechSynthesis.getVoices();
  if (voices.length > 0) {
    voicesLoaded = true;
  } else {
    window.speechSynthesis.onvoiceschanged = () => {
      if (window.speechSynthesis.getVoices().length > 0) {
        voicesLoaded = true;
        window.speechSynthesis.onvoiceschanged = null;
      }
    };
  }
}
