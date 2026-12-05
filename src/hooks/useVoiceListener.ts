import { useCallback, useEffect, useRef, useState } from "react";

interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((e: any) => void) | null;
  onerror: ((e: any) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type RecognitionCtor = new () => SpeechRecognitionLike;

function getRecognitionCtor(): RecognitionCtor | null {
  const w = window as any;
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export function useVoiceListener(onTranscript: (text: string) => void) {
  const [listening, setListening] = useState(false);
  const [supported, setSupported] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const finalRef = useRef<string>("");
  const callbackRef = useRef(onTranscript);
  callbackRef.current = onTranscript;

  useEffect(() => {
    setSupported(getRecognitionCtor() !== null);
    return () => {
      recognitionRef.current?.abort();
    };
  }, []);

  const stop = useCallback(() => {
    recognitionRef.current?.stop();
    setListening(false);
  }, []);

  const start = useCallback(() => {
    const Ctor = getRecognitionCtor();
    if (!Ctor) {
      setSupported(false);
      setError(
        "Live listening is not available in this browser. Please type or paste what the caller said instead."
      );
      return;
    }
    setError(null);
    const recognition = new Ctor();
    recognition.lang = "en-IN";
    recognition.continuous = true;
    recognition.interimResults = true;

    recognition.onresult = (e: any) => {
      let interim = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const chunk = e.results[i][0].transcript;
        if (e.results[i].isFinal) {
          finalRef.current += chunk + " ";
          callbackRef.current(finalRef.current.trim());
        } else {
          interim += chunk;
        }
      }
      if (interim) callbackRef.current((finalRef.current + interim).trim());
    };

    recognition.onerror = (e: any) => {
      if (e?.error === "not-allowed" || e?.error === "service-not-allowed") {
        setError(
          "Microphone access was blocked. Please allow the microphone, or type what the caller said below."
        );
      } else if (e?.error === "no-speech") {
        setError("I did not hear anything. Please speak a little louder.");
      } else if (e?.error !== "aborted") {
        setError("Listening stopped unexpectedly. You can try again or type instead.");
      }
      setListening(false);
    };

    recognition.onend = () => {
      setListening(false);
    };

    recognitionRef.current = recognition;
    finalRef.current = "";
    try {
      recognition.start();
      setListening(true);
    } catch {
      setError("Could not start listening. Please try again or type instead.");
      setListening(false);
    }
  }, []);

  const reset = useCallback(() => {
    finalRef.current = "";
  }, []);

  return { listening, supported, error, start, stop, reset };
}
