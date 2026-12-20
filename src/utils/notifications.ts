import { NotificationSound } from '../types';

export function playNotificationSound(preset: NotificationSound): void {
  if (preset === 'silent' || typeof window === 'undefined') return;
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    const tone = (freq: number, startOffset: number, duration: number, gainPeak: number, type: OscillatorType = 'sine') => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now + startOffset);
      gain.gain.setValueAtTime(0.0001, now + startOffset);
      gain.gain.exponentialRampToValueAtTime(gainPeak, now + startOffset + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + startOffset + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + startOffset);
      osc.stop(now + startOffset + duration + 0.02);
    };

    if (preset === 'soft') {
      tone(523.25, 0, 0.28, 0.08, 'sine');
      tone(659.25, 0.14, 0.35, 0.06, 'sine');
    } else if (preset === 'energetic') {
      tone(587.33, 0, 0.15, 0.11, 'triangle');
      tone(783.99, 0.13, 0.15, 0.11, 'triangle');
      tone(1046.5, 0.26, 0.28, 0.12, 'triangle');
    } else {
      tone(660, 0, 0.2, 0.1, 'sine');
      tone(880, 0.18, 0.3, 0.09, 'sine');
    }

    setTimeout(() => {
      ctx.close().catch(() => undefined);
    }, 900);
  } catch {
    // Ignore audio context autoplay errors silently
  }
}

export function getBrowserNotificationPermission(): NotificationPermission | 'unsupported' {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  return Notification.permission;
}

export async function requestBrowserNotificationPermission(): Promise<NotificationPermission | 'unsupported'> {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  try {
    return await Notification.requestPermission();
  } catch {
    return 'denied';
  }
}

export async function dispatchLocalNotification(params: {
  title: string;
  body: string;
  goalId: string;
  slotId: string;
  dateKey: string;
  sound: NotificationSound;
}): Promise<boolean> {
  playNotificationSound(params.sound);

  if (typeof window === 'undefined' || !('Notification' in window)) {
    return false;
  }
  if (Notification.permission !== 'granted') {
    return false;
  }

  const options: NotificationOptions = {
    body: params.body,
    icon: '/pwa-192x192.png',
    badge: '/pwa-192x192.png',
    tag: `60days-${params.dateKey}-${params.goalId}-${params.slotId}`,
    data: {
      goalId: params.goalId,
      slotId: params.slotId,
      dateKey: params.dateKey,
    },
  };

  try {
    if ('serviceWorker' in navigator) {
      const reg = await navigator.serviceWorker.ready;
      if (reg && typeof reg.showNotification === 'function') {
        await reg.showNotification(params.title, options);
        return true;
      }
    }
  } catch {
    // Fallback to window Notification constructor
  }

  try {
    new Notification(params.title, options);
    return true;
  } catch {
    return false;
  }
}

export const SOUND_OPTIONS: Array<{ value: NotificationSound; label: string; description: string }> = [
  { value: 'classic', label: 'Classique', description: 'Double bip clair et équilibré' },
  { value: 'soft', label: 'Discret', description: 'Carillon doux et minimaliste' },
  { value: 'energetic', label: 'Énergique', description: 'Signal ascendant dynamique' },
  { value: 'silent', label: 'Silencieux', description: 'Notification visuelle uniquement' },
];

export function getCommonTimezones(): string[] {
  const browserTz = (() => {
    try {
      return Intl.DateTimeFormat().resolvedOptions().timeZone || 'Europe/Paris';
    } catch {
      return 'Europe/Paris';
    }
  })();

  const base = [
    browserTz,
    'Europe/Paris',
    'Europe/Brussels',
    'Europe/Zurich',
    'Europe/London',
    'Africa/Abidjan',
    'Africa/Dakar',
    'Africa/Douala',
    'Africa/Kinshasa',
    'Africa/Casablanca',
    'Africa/Tunis',
    'Africa/Algiers',
    'America/Montreal',
    'America/New_York',
    'America/Los_Angeles',
    'Indian/Reunion',
    'UTC',
  ];
  return Array.from(new Set(base));
}
