export interface Demo {
  id: string;
  title: string;
  subtitle: string;
  lines: string[];
}

export const DEMOS: Demo[] = [
  {
    id: "cbi",
    title: "Fake CBI Digital Arrest",
    subtitle: "Caller claims you are under arrest over a video call",
    lines: [
      "Hello, Officer Rajesh Verma here, CBI Mumbai crime branch.",
      "A case against your Aadhaar has been registered. Money laundering.",
      "Join this video call now, or police reach your house in two hours.",
      "You are under digital arrest. Do not disconnect this call.",
      "Show me your Aadhaar card. How many bank accounts do you have?",
      "Pay a verification deposit of 50,000 rupees immediately.",
      "This investigation is confidential. Do not tell your family.",
      "Stay on this video call. A uniformed officer is watching you.",
    ],
  },
  {
    id: "fedex",
    title: "FedEx Illegal Parcel Threat",
    subtitle: "Caller says a parcel with drugs was caught in your name",
    lines: [
      "Hello, Michael from FedEx. Your parcel is stopped at Mumbai customs.",
      "Inside we found drugs, cash, and four passports. Very serious.",
      "The parcel was booked from your Aadhaar number. The case is against you.",
      "Transferring you to the Narcotics Police officer handling your case.",
      "Inspector Singh here. You are part of a drug trafficking case now.",
      "Cooperate with us on this video call to prove your innocence.",
      "Pay the clearance fee within two hours, or you will be arrested.",
      "Do not tell anyone. This is a confidential investigation.",
    ],
  },
  {
    id: "bank",
    title: "Bank Account Freeze Urgency",
    subtitle: "Caller threatens to freeze your account unless you act now",
    lines: [
      "Hello Sir, Rohan here from your bank's KYC department.",
      "Your account will be frozen within two hours. Suspicious activity found.",
      "To stop the freeze, tell me your Aadhaar and card number.",
      "You will get an OTP. Read it to me immediately.",
      "Also download this secure banking app and allow screen sharing.",
      "Transfer your balance to this safety account, or money is seized.",
      "Act immediately, sir. A few minutes left before permanent freeze.",
      "Do not call the branch. Only I can stop the freeze.",
    ],
  },
];
