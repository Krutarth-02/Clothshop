import { useState } from "react";

// Returns a key that changes every time the unread count goes UP after the first load.
// Put it on the bell/badge elements (key={ringKey}) and add `badge-blink` while ringKey > 0
// so the unread-dot blink replays for each new notification. No sound, no shaking.
export default function useBellRing(unreadCount, ready = true) {
  const [previous, setPrevious] = useState(unreadCount);
  const [ringKey, setRingKey] = useState(0);
  if (unreadCount !== previous) {
    setPrevious(unreadCount);
    if (ready && unreadCount > previous) {
      setRingKey((value) => value + 1);
    }
  }
  return ringKey;
}
