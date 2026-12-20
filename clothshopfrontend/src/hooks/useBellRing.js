import { useState } from "react";

// Short two-tone chime. Browsers block audio until the user has interacted with the page, so failures are ignored.
const chime = () => {
  try {
    const Ctx = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    const now = ctx.currentTime;
    [880, 1175].forEach((freq, index) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.0001, now + index * 0.16);
      gain.gain.exponentialRampToValueAtTime(0.12, now + index * 0.16 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + index * 0.16 + 0.35);
      osc.connect(gain).connect(ctx.destination);
      osc.start(now + index * 0.16);
      osc.stop(now + index * 0.16 + 0.4);
    });
    setTimeout(() => ctx.close().catch(() => {}), 1000);
  } catch { /* audio unavailable */ }
};

// Returns a key that changes every time the unread count goes UP after the first load.
// Put it on the bell/badge elements (key={ringKey}) and add `bell-ring` / `badge-blink` while ringKey > 0
// so the CSS animations replay for each new notification.
export default function useBellRing(unreadCount, ready = true) {
  const [previous, setPrevious] = useState(unreadCount);
  const [ringKey, setRingKey] = useState(0);
  if (unreadCount !== previous) {
    setPrevious(unreadCount);
    if (ready && unreadCount > previous) {
      setRingKey((value) => value + 1);
      chime();
    }
  }
  return ringKey;
}
