import { useEffect, useState } from "react";

// Voice for the AI assistant, built on the browser's own Web Speech API (no extra service or key needed):
//  - push to talk: click the mic, allow the microphone, speak; the words appear live and are sent when you stop.
//  - wake word: with "Kiku" listening on, say "Kiku, show my low stock" (or "Kiku", then the question).
//  - replies are read aloud with speech synthesis.
// Works in Chrome and Edge (and other Chromium browsers) on https or localhost. Firefox has no speech recognition.

const SpeechRecognition = typeof window !== "undefined" ? window.SpeechRecognition || window.webkitSpeechRecognition : null;
const canSpeak = typeof window !== "undefined" && "speechSynthesis" in window && "SpeechSynthesisUtterance" in window;

// The wake word, plus the ways speech recognition commonly hears an unusual name like "Kiku".
const WAKE = /\b(kiku|kikku|kikoo|kiko|kiki|keeku|keku|kicku|kikuu|kikko|keeko|keekoo|cheeku|chiku|ki ku|kee koo|key koo|kick you|kick koo|kiku's)\b/i;
// Speech recognition rarely writes "Kiku" the same way twice, so besides the fixed spellings above, anything shaped
// like k/c/ch + i/e/ee/y + k/c/ck + u/o/i (kiku, keeku, kicku, cheeko, kiki ...) also counts, as do two short words
// that sound like it ("kee koo", "key coo", "kick you").
const SHAPE = /^(?:k|c|q|ch|kh)(?:i|e|ee|ea|ey|y)(?:k|c|ck|kk|q)(?:u|o|oo|i|ew|ou|y|ue)+$/;
const findKiku = (text) => {
  const direct = WAKE.exec(text);
  if (direct) return { index: direct.index, end: direct.index + direct[0].length };
  const words = [...text.matchAll(/[A-Za-z']+/g)];
  for (let i = 0; i < words.length; i += 1) {
    const word = words[i][0].toLowerCase();
    if (word.length >= 3 && SHAPE.test(word)) return { index: words[i].index, end: words[i].index + word.length };
    const next = words[i + 1];
    if (next && next[0].length <= 4 && SHAPE.test(word + next[0].toLowerCase())) return { index: words[i].index, end: next.index + next[0].length };
  }
  return null;
};
// ---- a wake phrase chosen by the workspace ("hey siri" style, "ok google" style, "hi bixby" style, or their own) ----
const GREETINGS = new Set(["hey", "hi", "hello", "ok", "okay", "yo", "hay", "he"]);
const letters = (word) => word.toLowerCase().replace(/[^\p{L}\p{M}]/gu, "");
// A rough "how it sounds" code (like Soundex), so spellings the recogniser picks for the same sound still match.
const soundCode = (word) => {
  const w = letters(word);
  if (!w) return "";
  const map = { b: 1, f: 1, p: 1, v: 1, c: 2, g: 2, j: 2, k: 2, q: 2, s: 2, x: 2, z: 2, d: 3, t: 3, l: 4, m: 5, n: 5, r: 6 };
  let code = String(map[w[0]] || w[0]); // c/s/k/g sound alike, so the first letter is grouped too
  let previous = map[w[0]] || 0;
  for (const ch of w.slice(1)) {
    const digit = map[ch] || 0;
    if (digit && digit !== previous) code += digit;
    previous = digit || (ch === "h" || ch === "w" ? previous : 0);
  }
  return code.slice(0, 4);
};
const distance = (a, b) => {
  const row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i += 1) {
    let diagonal = row[0];
    row[0] = i;
    for (let j = 1; j <= b.length; j += 1) {
      const above = row[j];
      row[j] = Math.min(row[j] + 1, row[j - 1] + 1, diagonal + (a[i - 1] === b[j - 1] ? 0 : 1));
      diagonal = above;
    }
  }
  return row[b.length];
};
const similar = (heard, wanted) => {
  const a = letters(heard);
  const b = letters(wanted);
  if (!a || !b) return false;
  if (a === b) return true;
  if (Math.min(a.length, b.length) < 4) return false;
  const apart = distance(a, b);
  return apart <= (b.length >= 7 ? 2 : 1) || (apart <= 2 && soundCode(a) === soundCode(b)); // sounds alike AND is spelt nearly the same
};
// Returns (text) => { index, end } | null. Only the name part of the phrase has to be heard ("hey" is optional).
export const makeWakeFinder = (phrase) => {
  const words = String(phrase || "").toLowerCase().split(/\s+/).map(letters).filter(Boolean);
  const keys = words.filter((word) => !GREETINGS.has(word));
  const target = keys.length ? keys : words;
  if (!target.length || (target.length === 1 && target[0] === "kiku")) return findKiku;
  return (text) => {
    const heard = [...String(text).matchAll(/[\p{L}\p{M}']+/gu)];
    for (let i = 0; i + target.length <= heard.length; i += 1) {
      if (target.every((word, k) => similar(heard[i + k][0], word))) {
        const last = heard[i + target.length - 1];
        return { index: heard[i].index, end: last.index + last[0].length };
      }
    }
    if (target.length === 1) { // one word split in two by the recogniser ("kee koo")
      for (let i = 0; i + 1 < heard.length; i += 1) {
        if (similar(heard[i][0] + heard[i + 1][0], target[0])) return { index: heard[i].index, end: heard[i + 1].index + heard[i + 1][0].length };
      }
    }
    return null;
  };
};
const AWAKE_MS = 12000; // how long to wait for the question after "Kiku" (restarted whenever you are still talking)
const STALE_MS = 45000; // restart the microphone session if it has been silent this long (browsers let them hang)

const speakable = (text) => {
  const plain = String(text || "")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1") // markdown links -> their text
    .replace(/[*_`#>|~]/g, "")
    .replace(/^\s*[-•]\s+/gm, "")
    .replace(/\n+/g, ". ")
    .replace(/\s{2,}/g, " ")
    .trim();
  if (plain.length <= 350) return plain;
  const cut = plain.slice(0, 350);
  const end = Math.max(cut.lastIndexOf(". "), cut.lastIndexOf("? "), cut.lastIndexOf("! "));
  return `${cut.slice(0, end > 120 ? end + 1 : 350)} The rest is on screen.`;
};

// Chrome stops reading long utterances part-way, so read in short sentences.
const chunks = (text) => {
  const parts = text.match(/[^.!?]+[.!?]*/g) || [];
  const out = [];
  for (const part of parts) {
    if (out.length && out.at(-1).length + part.length < 180) out[out.length - 1] += part;
    else out.push(part);
  }
  return out.map((part) => part.trim()).filter(Boolean);
};

const beep = () => {
  try {
    const context = new (window.AudioContext || window.webkitAudioContext)();
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.frequency.value = 880;
    gain.gain.value = 0.07;
    oscillator.connect(gain);
    gain.connect(context.destination);
    oscillator.start();
    oscillator.stop(context.currentTime + 0.12);
    setTimeout(() => context.close(), 400);
  } catch { /* no audio available */ }
};

// All the mutable voice state lives here, outside React renders, so the speech callbacks never go stale.
// The settings page borrows the microphone for a moment (to hear a wake phrase); the always-on listener steps aside.
let activeWake = null;
export const pauseWakeListening = () => activeWake?.suspend();
export const resumeWakeListening = () => activeWake?.resume();

// One-shot speech recognition for pages (setup, tests). Returns a stop() function.
export function listenOnce({ lang = "en-IN", onInterim, onFinal, onEnd, onError }) {
  if (!SpeechRecognition) { onError?.("Speech recognition isn't supported in this browser. Use Chrome or Edge."); onEnd?.(); return () => {}; }
  pauseWakeListening();
  const recognition = new SpeechRecognition();
  recognition.lang = lang;
  recognition.interimResults = true;
  recognition.continuous = false;
  recognition.maxAlternatives = 4;
  let ended = false;
  const finish = () => { if (ended) return; ended = true; resumeWakeListening(); onEnd?.(); };
  recognition.onresult = (event) => {
    const result = event.results[event.results.length - 1];
    const alternatives = Array.from({ length: Math.min(result.length || 1, 4) }, (_, k) => result[k]?.transcript || "").filter(Boolean);
    if (result.isFinal) onFinal?.(alternatives); else onInterim?.(alternatives[0] || "");
  };
  recognition.onerror = (event) => {
    if (event.error === "not-allowed" || event.error === "service-not-allowed") onError?.("Microphone permission is blocked. Allow the microphone in the address bar and try again.");
    else if (event.error === "audio-capture") onError?.("No microphone was found on this device.");
    else if (event.error === "no-speech") onError?.("I didn't hear anything. Try again a little louder.");
    else if (event.error === "network") onError?.("The speech service can't be reached. Check your internet connection.");
  };
  recognition.onend = finish;
  setTimeout(() => { try { recognition.start(); } catch { finish(); } }, 400); // let the always-on listener release the microphone first
  return () => { try { recognition.abort(); } catch { /* already stopped */ } finish(); };
}

export function createController({ patch }) {
  let onCommand = null; // latest callbacks, kept up to date by the hook after each render
  let language = "en-IN";
  let onWakeWord = null;
  let wakePhrase = "hey kiku";
  let findWake = makeWakeFinder(wakePhrase);
  let voiceSettings = { voiceName: "", rate: 1, pitch: 1 };
  const getCommand = () => onCommand;
  const getLang = () => language;
  let rec = null;
  let mode = "off"; // "off" | "ptt" (push to talk) | "wake"
  let wakeWanted = false; // the user turned the "Kiku" mode on
  let awake = false;
  let speaking = false;
  let speechToken = 0;
  let awakeTimer = null;
  let restartTimer = null;
  let heartbeat = null;
  let suspended = false; // another page is using the microphone for a moment
  let heardTimer = null;
  let startedAt = 0; // when the current recognition session was created
  let running = false; // the current session reported onstart
  let lastActivity = 0;
  let failDelay = 100;

  let lastStop = 0;
  const stopRecognition = () => {
    clearTimeout(restartTimer);
    const current = rec;
    if (current) lastStop = Date.now();
    restartTimer = null;
    rec = null; // its onend is ignored from now on
    try { current?.abort(); } catch { /* already stopped */ }
  };
  const sleep = () => { awake = false; clearTimeout(awakeTimer); patch({ awake: false, interim: "" }); };
  const wake = (silent) => {
    if (awake) return;
    awake = true;
    cancelSpeech(); // "Kiku" while it is talking: stop talking and listen
    onWakeWord?.();
    if (!silent) beep();
    patch({ awake: true });
    clearTimeout(awakeTimer);
    awakeTimer = setTimeout(sleep, AWAKE_MS);
  };
  const hardStop = (message = "") => {
    wakeWanted = false;
    clearInterval(heartbeat);
    suspended = false;
    if (activeWake === api) activeWake = null;
    mode = "off";
    stopRecognition();
    sleep();
    patch({ listening: false, wakeOn: false, interim: "", ...(message ? { error: message } : {}) });
  };
  const handler = (text) => getCommand()?.(text);

  const startRecognition = (nextMode) => {
    if (!SpeechRecognition) return;
    if (nextMode === "wake" && suspended) return;
    stopRecognition();
    mode = nextMode;
    startedAt = Date.now();
    lastActivity = startedAt;
    running = false;
    const recognition = new SpeechRecognition();
    recognition.lang = getLang();
    recognition.interimResults = true;
    recognition.continuous = nextMode === "wake";
    recognition.maxAlternatives = 4; // try every alternative the engine considered for the wake word

    recognition.onstart = () => { running = true; failDelay = 100; if (mode === "ptt") patch({ listening: true }); };
    recognition.onresult = (event) => {
      lastActivity = Date.now();
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        const result = event.results[i];
        const alternatives = Array.from({ length: Math.min(result.length || 1, 4) }, (_, k) => (result[k]?.transcript || "").trim()).filter(Boolean);
        let text = alternatives[0] || "";
        if (!text) continue;

        if (mode === "ptt") {
          if (!result.isFinal) { patch({ interim: text }); continue; }
          patch({ interim: "", listening: false });
          mode = "off";
          stopRecognition();
          if (wakeWanted) startRecognition("wake");
          handler(text);
          return;
        }

        // wake mode: ignore everything until the wake word is heard
        let match = findWake(text);
        if (!match && !awake) {
          const better = alternatives.find((alt) => findWake(alt));
          if (better) { text = better; match = findWake(better); }
        }
        if (!awake) { clearTimeout(heardTimer); patch({ heard: text }); heardTimer = setTimeout(() => patch({ heard: "" }), 5000); }
        const command = (match ? text.slice(match.end) : text).replace(/^[\s,.:;!?-]+/, "").trim();
        if (!awake && match) wake(result.isFinal && Boolean(command));
        if (!awake) continue;
        clearTimeout(awakeTimer);
        awakeTimer = setTimeout(sleep, AWAKE_MS); // still talking: don't fall asleep mid-sentence
        if (!result.isFinal) { patch({ interim: command }); continue; }
        if (command) { sleep(); handler(command); } else patch({ interim: "" }); // just "Kiku": wait for the question
      }
    };
    recognition.onerror = (event) => {
      if (event.error === "not-allowed" || event.error === "service-not-allowed") hardStop("Microphone permission is blocked. Click the lock icon in the address bar, allow the microphone, then try again.");
      else if (event.error === "audio-capture") hardStop("No microphone was found on this device.");
      else if (event.error === "network") failDelay = 3000; // keep retrying while the connection is down
      // "no-speech" and "aborted" are normal; onend restarts wake listening
    };
    recognition.onend = () => {
      if (recognition !== rec) return; // replaced or stopped on purpose
      rec = null;
      if (mode === "wake" && wakeWanted && !suspended) restartTimer = setTimeout(() => { restartTimer = null; startRecognition("wake"); }, failDelay);
      else if (mode === "ptt") { mode = "off"; patch({ listening: false, interim: "" }); if (wakeWanted) startRecognition("wake"); }
    };
    rec = recognition;
    // Starting right after abort() can fail silently in Chrome, so leave a short gap after stopping the old session.
    const go = () => { if (rec === recognition) { try { recognition.start(); } catch { /* start() throws if it is already running */ } } };
    const wait = 350 - (Date.now() - lastStop);
    if (wait > 0) setTimeout(go, wait); else go();
  };

  const cancelSpeech = () => {
    speechToken += 1;
    if (canSpeak) window.speechSynthesis.cancel();
    if (speaking) { speaking = false; patch({ speaking: false }); }
  };

  const api = {
    suspend() { suspended = true; clearTimeout(restartTimer); if (mode === "wake") stopRecognition(); },
    resume() { suspended = false; if (wakeWanted && mode === "wake" && rec === null) startRecognition("wake"); },
    configure(command, lang, wakeCallback, settings = {}) {
      onCommand = command; language = lang; onWakeWord = wakeCallback;
      voiceSettings = { voiceName: settings.voiceName || "", rate: settings.rate || 1, pitch: settings.pitch || 1 };
      const phrase = settings.wakePhrase || "hey kiku";
      if (phrase !== wakePhrase) { wakePhrase = phrase; findWake = makeWakeFinder(phrase); }
    },
    toggleListening() {
      patch({ error: "" });
      cancelSpeech();
      if (mode === "ptt") { mode = "off"; stopRecognition(); patch({ listening: false, interim: "" }); if (wakeWanted) startRecognition("wake"); return; }
      startRecognition("ptt");
    },
    toggleWake() {
      patch({ error: "" });
      if (wakeWanted) { hardStop(); return; }
      wakeWanted = true;
      activeWake = api;
      patch({ wakeOn: true });
      startRecognition("wake");
      // Watchdog: if listening silently died or hung, bring it back.
      clearInterval(heartbeat);
      heartbeat = setInterval(() => {
        if (!wakeWanted || mode !== "wake" || suspended) return;
        const now = Date.now();
        const dead = rec === null && !restartTimer;
        const neverStarted = rec !== null && !running && now - startedAt > 5000;
        const stale = now - lastActivity > STALE_MS && !awake;
        if (dead || neverStarted || stale) { restartTimer = null; startRecognition("wake"); }
      }, 3000);
    },
    speak(text) {
      if (!canSpeak) return;
      const parts = chunks(speakable(text));
      cancelSpeech();
      if (!parts.length) return;
      const token = speechToken;
      speaking = true;
      patch({ speaking: true });
      // The microphone stays on while the assistant talks, so saying "Kiku" interrupts it (see wake()).
      const finish = () => {
        if (token !== speechToken) return;
        speaking = false;
        patch({ speaking: false });
        if (wakeWanted && mode === "wake" && rec === null) startRecognition("wake");
      };
      let index = 0;
      let guard = null;
      const next = () => {
        clearTimeout(guard);
        if (token !== speechToken) return;
        if (index >= parts.length) { finish(); return; }
        const part = parts[index];
        const utterance = new SpeechSynthesisUtterance(part);
        index += 1;
        utterance.lang = getLang();
        utterance.rate = voiceSettings.rate;
        utterance.pitch = voiceSettings.pitch;
        const chosen = voiceSettings.voiceName && window.speechSynthesis.getVoices?.().find((v) => v.name === voiceSettings.voiceName);
        if (chosen) utterance.voice = chosen;
        utterance.onend = next;
        utterance.onerror = () => { clearTimeout(guard); finish(); };
        // Chrome sometimes never fires onend; don't stay "speaking" (deaf) forever.
        guard = setTimeout(() => { if (token === speechToken) { window.speechSynthesis.cancel(); next(); } }, 3000 + part.length * 110);
        window.speechSynthesis.speak(utterance);
      };
      next();
    },
    stopSpeaking() {
      cancelSpeech();
    },
    destroy() { cancelSpeech(); hardStop(); },
  };
  return api;
}

export default function useVoiceAssistant({ onCommand, onWake, lang = "en-IN", wakePhrase, voiceName, rate, pitch } = {}) {
  const [state, setState] = useState({ heard: "", listening: false, wakeOn: false, awake: false, interim: "", speaking: false, error: "" });
  const [controller] = useState(() => createController({ patch: (changes) => setState((previous) => ({ ...previous, ...changes })) }));
  useEffect(() => { controller.configure(onCommand, lang, onWake, { wakePhrase, voiceName, rate, pitch }); });
  useEffect(() => () => controller.destroy(), [controller]);

  return { supported: Boolean(SpeechRecognition), canSpeak, ...state, ...controller };
}
