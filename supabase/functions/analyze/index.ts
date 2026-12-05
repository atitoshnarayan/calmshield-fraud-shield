const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers":
    "Content-Type, Authorization, X-Client-Info, Apikey",
};

interface HookTactic {
  tactic: string;
  quote: string;
  explanation: string;
}

interface AnalysisResult {
  riskLevel: "SAFE" | "WARNING" | "DANGER";
  confidence: number;
  hookTactics: HookTactic[];
  realityCheck: string;
  whatToSay: string;
  immediateSteps: string[];
}

interface SignalRule {
  keywords: string[];
  category: "authority" | "threat" | "money" | "secrecy" | "contact";
  tactic: string;
  explanation: string;
}

const SIGNALS: SignalRule[] = [
  {
    category: "authority",
    keywords: ["cbi", "central bureau", "enforcement directorate", "ed officer"],
    tactic: "Claims to be CBI or ED",
    explanation:
      "The caller says they are from the CBI or ED. Real CBI and ED officers never investigate anyone over a phone or video call — they visit in person and never ask for money.",
  },
  {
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
    category: "authority",
    keywords: ["fedex", "dhl", "courier", "customs", "shipment", "parcel department"],
    tactic: "Claims to be a Courier Company",
    explanation:
      "The caller says they are from a courier company or customs. Real courier companies do not involve you in police cases or demand money.",
  },
  {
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
  {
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
  {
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

function fallbackAnalyze(text: string): AnalysisResult {
  const lower = " " + text.toLowerCase().replace(/\s+/g, " ") + " ";

  const hits = SIGNALS.filter((rule) =>
    rule.keywords.some((k) => lower.includes(k.toLowerCase()))
  );

  const hasAuthority = hits.some((h) => h.category === "authority");
  const hasThreat = hits.some(
    (h) => h.category === "threat" && !h.tactic.includes("Rushes")
  );
  const hasMoney = hits.some((h) => h.category === "money");
  const hasSecrecy = hits.some((h) => h.category === "secrecy");
  const hasContact = hits.some((h) => h.category === "contact");
  const threatish = hasThreat || hasContact;

  let riskLevel: "SAFE" | "WARNING" | "DANGER" = "SAFE";
  let confidence = 5;

  if (hasAuthority && (threatish || hasMoney)) {
    riskLevel = "DANGER";
    confidence = hasSecrecy || (hasMoney && (hasThreat || hasContact)) ? 96 : 80;
  } else if (hasAuthority) {
    riskLevel = "WARNING";
    confidence = 45;
  } else if (hasMoney || threatish) {
    riskLevel = "WARNING";
    confidence = 55;
  }

  if (
    (hasSecrecy || lower.includes(" otp ") || lower.includes("safe account")) &&
    (hasAuthority || hasMoney || threatish)
  ) {
    riskLevel = "DANGER";
    confidence = 97;
  }

  const hookTactics: HookTactic[] = hits.map((h) => ({
    tactic: h.tactic,
    quote: findSentence(
      text,
      h.keywords.find((k) => lower.includes(k.toLowerCase())) ?? ""
    ),
    explanation: h.explanation,
  }));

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
    hookTactics,
    realityCheck,
    whatToSay,
    immediateSteps,
  };
}

function extractJson(raw: string): AnalysisResult | null {
  const match = raw.match(/\{[\s\S]*\}/);
  if (!match) return null;
  try {
    const parsed = JSON.parse(match[0]);
    if (
      (parsed.riskLevel === "SAFE" ||
        parsed.riskLevel === "WARNING" ||
        parsed.riskLevel === "DANGER") &&
      typeof parsed.confidence === "number" &&
      Array.isArray(parsed.hookTactics) &&
      typeof parsed.realityCheck === "string" &&
      typeof parsed.whatToSay === "string" &&
      Array.isArray(parsed.immediateSteps)
    ) {
      return parsed as AnalysisResult;
    }
    return null;
  } catch {
    return null;
  }
}

const PROMPT = `You are CalmShield, a scam-call protector for elderly Indians and non-tech-savvy users. You analyze ANY text the user submits — a phone call transcript, a WhatsApp message, an SMS, an email, or a claim someone made.

Evaluate the FULL meaning, tone, and psychological intent of the text, not just keywords. Consider:
- Who the sender claims to be and whether that claim is plausible for the channel (real police, banks, RBI, courier firms never operate this way in India).
- Pressure tactics: deadlines, threats of arrest or account freeze, demands to stay on the call, instructions to keep secret.
- Financial traps: OTP/PIN/CVV requests, "safe account" transfers, verification or clearance fees, UPI requests from a "cloned voice" of a relative.
- Social engineering: fear, authority, urgency, isolation, greed (job offers, prizes, refunds).
- Benign content: ordinary everyday messages with none of the above.

Calibration (use the full range, be decisive but fair):
- SAFE (confidence 0-15): everyday benign content. Example: "Hi mom, coming home for dinner."
- WARNING (confidence 30-65): ambiguous, unsolicited authority claims, or mildly suspicious but no money/secrecy trap yet. Advise asking for badge/station/official numbers and not sharing details.
- DANGER (confidence 75-99): manipulative pressure, secrecy demands, threats, or any request for money, OTP, or account moves. This includes fake police/digital arrest, fake bank KYC, cloned-voice relative asking for UPI, job/prize scams, and fake courier threats.

Rules:
- Write ALL text in simple 5th-grade English. Short sentences.
- NEVER reuse boilerplate. Reason specifically about what the user actually wrote and tailor realityCheck and whatToSay to that exact scenario (fake police, fake bank KYC, cloned-voice relative, job offer scam, harmless text, etc.).
- Quote the exact words from the user's text in each hookTactic "quote" field. Never invent quotes that are not present.
- If it is a scam, mention that Indian law has no concept of Digital Arrest when relevant.
- whatToSay must be a short, calm script the user can say and then hang up or ignore.
- immediateSteps: 3 to 5 short, tailored steps for THIS scenario.
- hookTactics: 0 for safe text, 1 to 4 for suspicious text.

Respond with ONLY this JSON, no markdown:
{"riskLevel":"SAFE|WARNING|DANGER","confidence":0-100,"hookTactics":[{"tactic":"","quote":"","explanation":""}],"realityCheck":"","whatToSay":"","immediateSteps":[""]}

Text to analyze:
`;

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const { transcript } = await req.json();

    if (
      !transcript ||
      typeof transcript !== "string" ||
      transcript.trim().length < 5
    ) {
      return new Response(
        JSON.stringify({ error: "Please provide the call text to analyze." }),
        {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    const apiKey = Deno.env.get("GEMINI_API_KEY");

    if (!apiKey) {
      return new Response(JSON.stringify(fallbackAnalyze(transcript)), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    try {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${apiKey}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [
              {
                parts: [{ text: PROMPT + transcript.slice(0, 6000) }],
              },
            ],
            generationConfig: {
              temperature: 0.3,
              maxOutputTokens: 2048,
              responseMimeType: "application/json",
            },
          }),
        }
      );

      if (!res.ok) throw new Error(`Gemini API error ${res.status}`);

      const data = await res.json();
      const raw: string | undefined =
        data?.candidates?.[0]?.content?.parts?.[0]?.text;
      const parsed = raw ? extractJson(raw) : null;

      if (!parsed) throw new Error("Could not parse Gemini response");

      return new Response(JSON.stringify(parsed), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    } catch {
      return new Response(JSON.stringify(fallbackAnalyze(transcript)), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
  } catch {
    return new Response(
      JSON.stringify({ error: "Something went wrong. Please try again." }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});
