import type { AnalysisResult, RiskLevel, HookTactic } from "./types";

interface SignalRule {
  id: string;
  weight: number;
  keywords: string[];
  category: "authority" | "threat" | "money" | "secrecy" | "contact";
  tactic: string;
  explanation: string;
}

const SIGNALS: SignalRule[] = [
  // Authority claims
  {
    id: "authority-cbi",
    weight: 1,
    category: "authority",
    keywords: ["cbi", "central bureau", "enforcement directorate", "ed officer"],
    tactic: "Claims to be CBI or ED",
    explanation:
      "The caller says they are from the CBI or ED. Real CBI and ED officers never investigate anyone over a phone or video call — they visit in person and never ask for money.",
  },
  {
    id: "authority-police",
    weight: 1,
    category: "authority",
    keywords: [
      "police",
      "inspector",
      "officer",
      "crime branch",
      "narcotics",
      "cyber cell",
      "superintendent",
    ],
    tactic: "Claims to be Police",
    explanation:
      "The caller claims to be a police officer. Real police never threaten people on calls, never arrest over video, and never collect money by phone.",
  },
  {
    id: "authority-bank",
    weight: 1,
    category: "authority",
    keywords: [
      "bank manager",
      "from your bank",
      "bank kyc",
      "kyc department",
      "rbi",
      "reserve bank",
    ],
    tactic: "Claims to be your Bank or RBI",
    explanation:
      "The caller claims to be from your bank or the RBI. Banks and the RBI never ask for your OTP, PIN, or card details over a call.",
  },
  {
    id: "authority-courier",
    weight: 1,
    category: "authority",
    keywords: ["fedex", "dhl", "courier", "customs", "shipment", "parcel department"],
    tactic: "Claims to be a Courier Company",
    explanation:
      "The caller says they are from a courier company or customs. Real courier companies do not involve you in police cases or demand money.",
  },
  // Threats
  {
    id: "threat-arrest",
    weight: 2,
    category: "threat",
    keywords: [
      "digital arrest",
      "arrest",
      "arrest warrant",
      "warrant",
      "non-bailable",
      "non bailable",
      "police team will reach",
      "will reach your house",
      "reach your home",
    ],
    tactic: "Threatens Arrest",
    explanation:
      "The caller threatens arrest. Indian law has no concept of Digital Arrest — no one can be arrested over a phone or video call. This threat is always fake.",
  },
  {
    id: "threat-crime",
    weight: 2,
    category: "threat",
    keywords: [
      "money laundering",
      "drugs",
      "drug case",
      "drug trafficking",
      "illegal parcel",
      "illegal shipment",
      "case has been registered",
      "case against you",
      "fraud case",
      "accused",
    ],
    tactic: "Blames You for a Fake Crime",
    explanation:
      "The caller blames you for a serious crime you know nothing about. This is a scripted scare trick to make you panic and obey.",
  },
  {
    id: "threat-frozen",
    weight: 2,
    category: "threat",
    keywords: [
      "account freeze",
      "frozen",
      "freeze your account",
      "block your account",
      "account will be blocked",
      "money will be seized",
      "debit freeze",
    ],
    tactic: "Threatens to Freeze Your Account",
    explanation:
      "The caller threatens to freeze your bank account. Banks never do this over a quick call — hang up and call your bank's official number yourself.",
  },
  {
    id: "threat-urgent",
    weight: 1,
    category: "threat",
    keywords: [
      "immediately",
      "right now",
      "urgent",
      "within two hours",
      "within 2 hours",
      "few hours",
      "few minutes",
      "last warning",
      "or else",
      "act now",
      "today only",
    ],
    tactic: "Rushes You",
    explanation:
      "The caller rushes you with tight deadlines. Scammers create urgency so you have no time to think or ask your family.",
  },
  // Money / credentials
  {
    id: "money-demand",
    weight: 2,
    category: "money",
    keywords: [
      "pay",
      "payment",
      "transfer",
      "deposit",
      "rupees",
      " rs ",
      "lakh",
      "verification fee",
      "clearance fee",
      "clear your name",
      "fine",
    ],
    tactic: "Asks for Money",
    explanation:
      "The caller asks for money or a 'verification fee'. No real agency or bank ever collects money over a call. Anyone who does is a scammer.",
  },
  {
    id: "money-otp",
    weight: 3,
    category: "money",
    keywords: [
      "otp",
      "one time password",
      "pin",
      "cvv",
      "card number",
      "card details",
      "upi pin",
      "net banking password",
    ],
    tactic: "Asks for Secret Numbers",
    explanation:
      "The caller asks for your OTP, PIN, CVV, or card details. These are the keys to your money — no real official will ever ask for them.",
  },
  {
    id: "money-safe-account",
    weight: 3,
    category: "money",
    keywords: [
      "safe account",
      "safety account",
      "rbi account",
      "transfer your balance",
      "transfer your money",
      "send money to",
      "new account for",
      "verification deposit",
    ],
    tactic: "Asks You to Move Money",
    explanation:
      "The caller asks you to move money to a 'safe' account. There is no such thing — this is how scammers steal life savings.",
  },
  {
    id: "contact-app",
    weight: 2,
    category: "contact",
    keywords: [
      "download this app",
      "download the app",
      "anydesk",
      "screen share",
      "screen sharing",
      "remote app",
      "video call link",
      "join the video call",
      "stay on this video call",
      "skype",
    ],
    tactic: "Wants Control of Your Phone",
    explanation:
      "The caller wants you to download an app or share your screen. This gives them direct control of your phone and bank accounts.",
  },
  // Secrecy
  {
    id: "secrecy",
    weight: 3,
    category: "secrecy",
    keywords: [
      "don't tell",
      "do not tell",
      "dont tell",
      "not tell anyone",
      "confidential",
      "secret investigation",
      "stay on the call",
      "do not disconnect",
      "don't disconnect",
      "do not hang up",
      "keep this call secret",
      "alone in the room",
    ],
    tactic: "Tells You to Keep It Secret",
    explanation:
      "The caller tells you to stay on the call and tell no one. Real investigations never require secrecy — this trick isolates you from people who would protect you.",
  },
];

function findSentence(text: string, keyword: string): string {
  const lower = text.toLowerCase();
  const idx = lower.indexOf(keyword.toLowerCase());
  if (idx === -1) return keyword;
  const sentences = text.split(/(?<=[.!?])\s+/);
  const hit = sentences.find((s) => s.toLowerCase().includes(keyword.toLowerCase()));
  if (hit) return hit.trim().slice(0, 160);
  const start = Math.max(0, idx - 50);
  return ("…" + text.slice(start, idx + keyword.length + 50) + "…")
    .replace(/\s+/g, " ")
    .trim();
}

export function fallbackAnalyze(text: string): AnalysisResult {
  const lower = " " + text.toLowerCase().replace(/\s+/g, " ") + " ";

  const hits = SIGNALS.filter((rule) =>
    rule.keywords.some((k) => lower.includes(k.toLowerCase()))
  );

  const hasAuthority = hits.some((h) => h.category === "authority");
  const hasThreat = hits.some((h) => h.category === "threat" && h.id !== "threat-urgent");
  const hasMoney = hits.some((h) => h.category === "money");
  const hasSecrecy = hits.some((h) => h.category === "secrecy");
  const hasContact = hits.some((h) => h.category === "contact");
  const threatish = hasThreat || hasContact;

  let riskLevel: RiskLevel = "SAFE";
  let confidence = 5;

  if (hasAuthority && (threatish || hasMoney)) {
    riskLevel = "DANGER";
    confidence =
      hasSecrecy || (hasMoney && (hasThreat || hasContact)) ? 96 : 80;
  } else if (hasAuthority) {
    riskLevel = "WARNING";
    confidence = 45;
  } else if (hasMoney || threatish) {
    riskLevel = "WARNING";
    confidence = 55;
  }

  // Secrecy or OTP/safe-account on its own is already critical risk.
  if ((hasSecrecy || lower.includes(" otp ") || lower.includes("safe account")) &&
      (hasAuthority || hasMoney || threatish)) {
    riskLevel = "DANGER";
    confidence = 97;
  }

  const hookTactics: HookTactic[] = hits.map((h) => ({
    tactic: h.tactic,
    quote: findSentence(text, h.keywords.find((k) => lower.includes(k.toLowerCase())) ?? ""),
    explanation: h.explanation,
  }));

  const ordered = hookTactics.sort((a, b) => {
    const wa = SIGNALS.find((s) => s.tactic === a.tactic)?.weight ?? 0;
    const wb = SIGNALS.find((s) => s.tactic === b.tactic)?.weight ?? 0;
    return wb - wa;
  });

  let realityCheck: string;
  let whatToSay: string;
  let immediateSteps: string[];

  if (riskLevel === "SAFE") {
    realityCheck =
      "This conversation does not show the usual scam tricks. Still, stay careful: never share your OTP, PIN, or bank details with anyone who calls you.";
    whatToSay =
      "If anything feels wrong, just say: \"I will call back on the official number\" and hang up.";
    immediateSteps = [
      "Never share your OTP, PIN, or card details on a call.",
      "If unsure, hang up and ask a family member.",
    ];
  } else if (riskLevel === "WARNING") {
    realityCheck =
      "The caller claims to be an official — but real officers never investigate people over the phone. This could be a scam starting. Do not share any personal details yet.";
    whatToSay =
      "Say: \"Please give me your official badge number and police station. I will come to the office with my family.\" A real officer will never refuse.";
    immediateSteps = [
      "Do not share your Aadhaar, OTP, PIN, or bank details yet.",
      "Ask for the caller's name, badge number, and office.",
      "Hang up and tell a family member right away.",
    ];
  } else {
    realityCheck =
      "This call has classic signs of a scam. Real Indian police never arrest people over a phone or video call, and Indian law has no concept of Digital Arrest. Banks and courier companies never handle police cases by phone.";
    whatToSay =
      "Say calmly: \"I know this is a scam. I am hanging up and calling 1930.\" Then end the call. You do not need to explain anything.";
    immediateSteps = [
      "Hang up the call right away. Do not argue.",
      "Do not share your OTP, PIN, CVV, or bank details.",
      "Do not download any app or allow screen sharing.",
      "Call the Cyber Helpline 1930 or visit cybercrime.gov.in.",
      "Tell a family member what happened.",
    ];
  }

  return {
    riskLevel,
    confidence,
    hookTactics: ordered,
    realityCheck,
    whatToSay,
    immediateSteps,
  };
}

export function strengthenSafeTone(
  result: AnalysisResult,
  text: string
): AnalysisResult {
  if (
    result.riskLevel === "SAFE" &&
    /digital arrest|cbi|fedex|otp|account freeze|money laundering/i.test(text)
  ) {
    return {
      ...result,
      riskLevel: "WARNING",
      confidence: Math.max(result.confidence, 55),
    };
  }
  return result;
}
