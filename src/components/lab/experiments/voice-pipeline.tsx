"use client";

import { useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import { Button, LogPanel, Panel, Slider, cx } from "@/components/ui/controls";
import { useReducedMotion } from "@/lib/prefs";
import { respond, type VoiceResult } from "@/lib/lab/voice-intent";

/* Minimal typings for the Web Speech recognition API (not in every TS DOM lib). */
type RecResultEvent = { resultIndex: number; results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> };
type Recognition = {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((e: RecResultEvent) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
};
type RecognitionCtor = new () => Recognition;

type Caps = { mic: boolean; stt: boolean; tts: boolean; secure: boolean };
let capsCache: Caps | null = null;
function getCaps(): Caps {
  if (!capsCache) {
    const w = window as unknown as { SpeechRecognition?: RecognitionCtor; webkitSpeechRecognition?: RecognitionCtor };
    capsCache = {
      mic: !!navigator.mediaDevices?.getUserMedia,
      stt: !!(w.SpeechRecognition || w.webkitSpeechRecognition),
      tts: "speechSynthesis" in window,
      secure: window.isSecureContext,
    };
  }
  return capsCache;
}
const noopSubscribe = () => () => {};

type StageId = "stt" | "reason" | "tts";
type Stage = { status: "idle" | "active" | "done" | "skipped" | "error"; ms: number | null; detail: string };
const IDLE: Record<StageId, Stage> = {
  stt: { status: "idle", ms: null, detail: "—" },
  reason: { status: "idle", ms: null, detail: "—" },
  tts: { status: "idle", ms: null, detail: "—" },
};
const STAGE_LABEL: Record<StageId, string> = { stt: "Speech → text", reason: "Reasoning (local rules)", tts: "Text → speech" };

const EXAMPLES = [
  "Can you book a plumber for tomorrow at 10am? The kitchen tap is leaking.",
  "A pipe has burst and the hallway is flooding.",
  "How much does an electrician cost?",
  "I need to reschedule my booking to Friday afternoon.",
];

export default function VoicePipeline() {
  const caps = useSyncExternalStore(noopSubscribe, getCaps, () => null);
  const reduced = useReducedMotion();
  const typedId = useId();
  const voiceId = useId();

  const [listening, setListening] = useState(false);
  const [micMsg, setMicMsg] = useState("Microphone is off. It is only requested when you press the button.");
  const [interim, setInterim] = useState("");
  const [typed, setTyped] = useState("");
  const [stages, setStages] = useState(IDLE);
  const [result, setResult] = useState<(VoiceResult & { transcript: string }) | null>(null);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [voiceName, setVoiceName] = useState("");
  const [rate, setRate] = useState(1);
  const [log, setLog] = useState<{ text: string; tone?: "ok" | "warn" | "fail" | "signal" | "dim" }[]>([]);

  const canvas = useRef<HTMLCanvasElement>(null);
  const stream = useRef<MediaStream | null>(null);
  const audioCtx = useRef<AudioContext | null>(null);
  const raf = useRef<number | null>(null);
  const rec = useRef<Recognition | null>(null);
  const sttStart = useRef(0);
  const finalText = useRef("");
  const reducedRef = useRef(reduced);

  useEffect(() => {
    reducedRef.current = reduced;
  }, [reduced]);

  // Voice list loads asynchronously in most browsers.
  useEffect(() => {
    if (!("speechSynthesis" in window)) return;
    const load = () => setVoices(window.speechSynthesis.getVoices().filter((v) => v.lang.toLowerCase().startsWith("en")));
    const t = window.setTimeout(load, 0);
    window.speechSynthesis.addEventListener("voiceschanged", load);
    return () => {
      window.clearTimeout(t);
      window.speechSynthesis.removeEventListener("voiceschanged", load);
      window.speechSynthesis.cancel();
    };
  }, []);

  // Release everything on unmount.
  useEffect(() => () => teardown(), []);

  function addLog(text: string, tone?: "ok" | "warn" | "fail" | "signal" | "dim") {
    setLog((l) => [...l, { text: `${new Date().toISOString().slice(11, 23)}  ${text}`, tone }].slice(-80));
  }

  function teardown() {
    if (raf.current !== null) cancelAnimationFrame(raf.current);
    raf.current = null;
    stream.current?.getTracks().forEach((t) => t.stop());
    stream.current = null;
    void audioCtx.current?.close().catch(() => {});
    audioCtx.current = null;
    if (rec.current) {
      rec.current.onend = null;
      rec.current.abort();
      rec.current = null;
    }
  }

  function draw(analyser: AnalyserNode) {
    const c = canvas.current;
    if (!c) return;
    const g = c.getContext("2d");
    if (!g) return;
    const css = getComputedStyle(document.documentElement);
    const signal = css.getPropertyValue("--signal").trim() || "#3fe3f2";
    const dim = css.getPropertyValue("--ink-3").trim() || "#66727f";
    const time = new Uint8Array(analyser.fftSize);
    const freq = new Uint8Array(analyser.frequencyBinCount);
    let last = 0;
    const frame = (ts: number) => {
      raf.current = requestAnimationFrame(frame);
      // Reduced motion: refresh ~4 times a second instead of every frame.
      if (reducedRef.current && ts - last < 250) return;
      last = ts;
      analyser.getByteTimeDomainData(time);
      analyser.getByteFrequencyData(freq);
      const W = c.width;
      const H = c.height;
      g.clearRect(0, 0, W, H);
      // Spectrum (lower half of bins, where speech energy is)
      const bins = 64;
      const bw = W / bins;
      g.fillStyle = dim;
      for (let i = 0; i < bins; i++) {
        const v = freq[i] / 255;
        g.fillRect(i * bw + 1, H - v * H * 0.9, bw - 2, v * H * 0.9);
      }
      // Waveform
      g.strokeStyle = signal;
      g.lineWidth = 2;
      g.beginPath();
      for (let i = 0; i < time.length; i++) {
        const x = (i / (time.length - 1)) * W;
        const y = (time[i] / 255) * H;
        if (i === 0) g.moveTo(x, y);
        else g.lineTo(x, y);
      }
      g.stroke();
    };
    raf.current = requestAnimationFrame(frame);
  }

  function clearCanvas() {
    const c = canvas.current;
    c?.getContext("2d")?.clearRect(0, 0, c.width, c.height);
  }

  async function startMic() {
    if (!caps?.mic) {
      setMicMsg(caps && !caps.secure ? "Microphone needs a secure (https) page. Use the text box instead." : "This browser has no microphone API. Use the text box instead.");
      return;
    }
    setMicMsg("Asking your browser for microphone permission…");
    try {
      const s = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.current = s;
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AC();
      audioCtx.current = ctx;
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 1024;
      ctx.createMediaStreamSource(s).connect(analyser);
      draw(analyser);
      setListening(true);
      setMicMsg(caps.stt ? "Listening. Speak a request, then pause or press Stop." : "Microphone on (waveform only). This browser has no speech recognition, so type what you would say below.");
      addLog("microphone opened (audio stays in this tab)", "signal");
      if (caps.stt) startRecognition();
    } catch (err) {
      const name = err instanceof DOMException ? err.name : "Error";
      setMicMsg(
        name === "NotAllowedError"
          ? "Microphone permission was denied. That's fine: type what you would say below."
          : name === "NotFoundError"
            ? "No microphone was found. Type what you would say below."
            : "The microphone could not be opened. Type what you would say below.",
      );
      addLog(`getUserMedia failed: ${name}`, "warn");
      teardown();
    }
  }

  function stopMic() {
    teardown();
    clearCanvas();
    setListening(false);
    setInterim("");
    setMicMsg("Microphone off. Tracks released.");
    addLog("microphone closed, tracks stopped", "dim");
  }

  function startRecognition() {
    const w = window as unknown as { SpeechRecognition?: RecognitionCtor; webkitSpeechRecognition?: RecognitionCtor };
    const Ctor = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!Ctor) return;
    const r = new Ctor();
    r.lang = "en-GB";
    r.interimResults = true;
    r.continuous = false;
    finalText.current = "";
    sttStart.current = performance.now();
    setStages({ ...IDLE, stt: { status: "active", ms: null, detail: "listening" } });
    r.onresult = (e) => {
      let interimText = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const res = e.results[i];
        if (res.isFinal) finalText.current += res[0].transcript;
        else interimText += res[0].transcript;
      }
      setInterim(finalText.current + interimText);
    };
    r.onerror = (e) => {
      addLog(`speech recognition error: ${e.error}`, "warn");
      setStages((s) => ({ ...s, stt: { status: "error", ms: null, detail: e.error === "not-allowed" ? "blocked by browser" : e.error } }));
    };
    r.onend = () => {
      rec.current = null;
      const text = finalText.current.trim();
      teardown();
      clearCanvas();
      setListening(false);
      setInterim("");
      if (text) {
        const ms = performance.now() - sttStart.current;
        setMicMsg("Microphone off. Transcript captured.");
        process(text, { status: "done", ms, detail: "browser speech recognition" });
      } else {
        setMicMsg("No speech recognised. Try again, or type below.");
        setStages((s) => (s.stt.status === "active" ? { ...s, stt: { status: "error", ms: null, detail: "no speech" } } : s));
      }
    };
    rec.current = r;
    try {
      r.start();
      addLog("speech recognition started", "dim");
    } catch {
      addLog("speech recognition could not start", "warn");
    }
  }

  function process(transcript: string, stt: Stage) {
    addLog(`STT  "${transcript}" (${stt.detail}${stt.ms !== null ? `, ${stt.ms.toFixed(0)} ms` : ""})`, "ok");
    const t0 = performance.now();
    const res = respond(transcript);
    const reasonMs = performance.now() - t0;
    addLog(`NLU  intent=${res.intent} matched=[${res.matched.join(", ")}] slots=${JSON.stringify(res.slots)}`, "ok");
    setResult({ ...res, transcript });
    const reason: Stage = { status: "done", ms: reasonMs, detail: `intent: ${res.intent}` };
    if (!caps?.tts) {
      setStages({ stt, reason, tts: { status: "skipped", ms: null, detail: "speechSynthesis not available" } });
      addLog("TTS  skipped: no speechSynthesis in this browser", "warn");
      return;
    }
    setStages({ stt, reason, tts: { status: "active", ms: null, detail: "speaking" } });
    speak(res.reply);
  }

  function speak(text: string) {
    const synth = window.speechSynthesis;
    synth.cancel();
    const u = new SpeechSynthesisUtterance(text);
    const v = voices.find((x) => x.name === voiceName);
    if (v) u.voice = v;
    u.lang = v?.lang ?? "en-GB";
    u.rate = rate;
    const t0 = performance.now();
    let firstAudio: number | null = null;
    u.onstart = () => {
      firstAudio = performance.now() - t0;
    };
    u.onend = () => {
      const total = performance.now() - t0;
      setStages((s) => ({ ...s, tts: { status: "done", ms: total, detail: `${v?.name ?? "default voice"}${firstAudio !== null ? `, first audio ${firstAudio.toFixed(0)} ms` : ""}` } }));
      addLog(`TTS  spoken in ${total.toFixed(0)} ms`, "ok");
    };
    u.onerror = (e) => {
      setStages((s) => ({ ...s, tts: { status: "error", ms: null, detail: e.error } }));
      addLog(`TTS  error: ${e.error}`, "warn");
    };
    synth.speak(u);
  }

  function submitTyped(text: string) {
    const t = text.trim();
    if (!t) return;
    process(t, { status: "skipped", ms: null, detail: "typed, no STT" });
  }

  return (
    <div className="flex flex-col gap-6">
      <p className="text-ink-2">Press the microphone button and ask Harbourline Home Services for a booking, or type what you would say.</p>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="flex min-w-0 flex-col gap-3">
          <div className="flex flex-wrap items-center gap-3">
            {listening ? (
              <Button variant="danger" onClick={stopMic}>
                Stop microphone
              </Button>
            ) : (
              <Button variant="primary" onClick={() => void startMic()}>
                Start microphone
              </Button>
            )}
            {listening && <span className="text-sm text-signal">Listening</span>}
          </div>
          <p aria-live="polite" className="text-sm text-ink-2">
            {micMsg}
          </p>
          <canvas
            ref={canvas}
            width={800}
            height={160}
            role="img"
            aria-label={listening ? "Microphone waveform and spectrum" : "Microphone visualiser, idle"}
            className="h-auto w-full rounded-md border border-rule bg-bg"
          />
          {interim && (
            <p className="text-sm text-ink" aria-live="polite">
              <span className="text-ink-3">Hearing: </span>
              {interim}
            </p>
          )}
          <ul className="text-xs text-ink-3">
            <li>
              Speech recognition: {caps === null ? "checking…" : caps.stt ? "available in this browser" : "not available here, use the text box"}
            </li>
            <li>Speech synthesis: {caps === null ? "checking…" : caps.tts ? "available" : "not available, reply shown as text"}</li>
            <li>
              Nothing is recorded or uploaded by this site. Note that some browsers (for example Chrome) run their built-in speech recognition on the vendor&apos;s servers.
            </li>
          </ul>
        </div>

        <div className="flex min-w-0 flex-col gap-4">
          <form
            className="flex flex-col gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              submitTyped(typed);
            }}
          >
            <label htmlFor={typedId} className="text-sm text-ink-2">
              Type what you would say
            </label>
            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                id={typedId}
                value={typed}
                onChange={(e) => setTyped(e.target.value)}
                className="min-h-10 w-full min-w-0 rounded-md border border-rule-strong bg-bg px-3 text-ink"
                placeholder="e.g. I need a plumber on Monday morning"
                autoComplete="off"
              />
              <Button type="submit" className="shrink-0">
                Send
              </Button>
            </div>
          </form>
          <ul className="flex flex-wrap gap-2" aria-label="Example requests">
            {EXAMPLES.map((ex) => (
              <li key={ex}>
                <button
                  type="button"
                  onClick={() => {
                    setTyped(ex);
                    submitTyped(ex);
                  }}
                  className="rounded-full border border-rule px-3 py-1 text-left text-sm text-ink-2 hover:text-ink"
                >
                  {ex}
                </button>
              </li>
            ))}
          </ul>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <label htmlFor={voiceId} className="text-sm text-ink-2">
                Voice
              </label>
              <select
                id={voiceId}
                value={voiceName}
                onChange={(e) => setVoiceName(e.target.value)}
                disabled={!voices.length}
                className="min-h-10 w-full min-w-0 rounded-md border border-rule-strong bg-bg px-2 text-sm text-ink disabled:opacity-40"
              >
                <option value="">Browser default</option>
                {voices.map((v) => (
                  <option key={v.name} value={v.name}>
                    {v.name} ({v.lang})
                  </option>
                ))}
              </select>
            </div>
            <Slider label="Speaking rate" value={rate} min={0.6} max={1.6} step={0.1} onChange={setRate} format={(v) => `${v.toFixed(1)}×`} />
          </div>
        </div>
      </div>

      <section aria-label="Pipeline stages">
        <ol className="grid grid-cols-1 gap-px overflow-hidden rounded-md border border-rule bg-rule sm:grid-cols-3">
          {(Object.keys(STAGE_LABEL) as StageId[]).map((id) => {
            const s = stages[id];
            return (
              <li key={id} className={cx("flex flex-col gap-1 bg-bg p-3", s.status === "active" && "bg-signal-dim")}>
                <span className="flex items-center gap-2 text-sm">
                  <span
                    aria-hidden
                    className={cx(
                      "size-2 shrink-0 rounded-full",
                      s.status === "idle" && "bg-rule-strong",
                      s.status === "active" && "bg-signal",
                      s.status === "done" && "bg-ok",
                      s.status === "skipped" && "bg-ink-3",
                      s.status === "error" && "bg-fail",
                    )}
                  />
                  <span className="text-ink">{STAGE_LABEL[id]}</span>
                </span>
                <span className="font-mono text-lg text-ink tabular-nums">{s.ms === null ? "—" : s.ms < 10 ? `${s.ms.toFixed(2)} ms` : `${s.ms.toFixed(0)} ms`}</span>
                <span className={cx("text-xs", s.status === "error" ? "text-fail" : "text-ink-3")}>
                  <span className="sr-only">{s.status}: </span>
                  {s.detail}
                </span>
              </li>
            );
          })}
        </ol>
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel label="Exchange" className="min-w-0">
          <div aria-live="polite">
            {result ? (
              <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-2 text-sm">
                <dt className="text-ink-3">Heard</dt>
                <dd className="text-ink">{result.transcript}</dd>
                <dt className="text-ink-3">Intent</dt>
                <dd className="text-ink">
                  {result.intent}
                  {result.matched.length > 0 && <span className="text-ink-3"> (matched: {result.matched.join(", ")})</span>}
                </dd>
                <dt className="text-ink-3">Slots</dt>
                <dd className="font-mono text-xs text-ink-2">{JSON.stringify(result.slots)}</dd>
                <dt className="text-ink-3">Reply</dt>
                <dd className="text-ink">{result.reply}</dd>
              </dl>
            ) : (
              <p className="text-sm text-ink-3">No exchange yet.</p>
            )}
          </div>
          {result && caps?.tts && (
            <Button className="mt-3 min-h-8 px-3 text-sm" onClick={() => speak(result.reply)}>
              Speak reply again
            </Button>
          )}
        </Panel>
        <LogPanel title="Pipeline log" lines={log} className="max-h-64" />
      </div>
    </div>
  );
}
