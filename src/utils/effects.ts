/**
 * Small celebrations for right answers: a three-note chime and pencil
 * stars that burst from the answer. Both stay quiet when the student turns
 * "Sons" off or the device asks for reduced motion.
 */
let audio: AudioContext | null = null;

const calm = () =>
  typeof window !== 'undefined' &&
  window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

export function chime(): void {
  if (typeof window === 'undefined') return;
  try {
    const Ctx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return;
    audio = audio ?? new Ctx();
    const t = audio.currentTime;
    [523.25, 659.25, 783.99].forEach((f, i) => {
      const o = audio!.createOscillator();
      const g = audio!.createGain();
      o.type = 'sine';
      o.frequency.value = f;
      const at = t + i * 0.11;
      g.gain.setValueAtTime(0.0001, at);
      g.gain.exponentialRampToValueAtTime(0.12, at + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, at + 0.24);
      o.connect(g);
      g.connect(audio!.destination);
      o.start(at);
      o.stop(at + 0.26);
    });
  } catch {
    // No audio on this device: the stars are enough.
  }
}

const STAR_COLOURS = [
  'var(--color-pencil)',
  'var(--color-pen)',
  'var(--color-eraser)',
  'var(--color-good)',
];

export function burst(el: Element | null): void {
  if (!el || calm()) return;
  const r = el.getBoundingClientRect();
  const layer = document.createElement('div');
  layer.className = 'fx-layer';
  layer.setAttribute('aria-hidden', 'true');
  layer.style.left = `${Math.min(Math.max(r.left + r.width / 2, 30), window.innerWidth - 30)}px`;
  layer.style.top = `${Math.min(Math.max(r.top + Math.min(r.height, 60) / 2, 30), window.innerHeight - 30)}px`;
  for (let i = 0; i < 8; i++) {
    const s = document.createElement('span');
    const a = (Math.PI * 2 * i) / 8 + Math.random() * 0.5;
    const d = 46 + Math.random() * 40;
    s.textContent = '★';
    s.style.color = STAR_COLOURS[i % STAR_COLOURS.length];
    s.style.setProperty('--dx', `${Math.round(Math.cos(a) * d)}px`);
    s.style.setProperty('--dy', `${Math.round(Math.sin(a) * d - 20)}px`);
    layer.appendChild(s);
  }
  document.body.appendChild(layer);
  setTimeout(() => layer.remove(), 1000);
}

export function shake(el: Element | null): void {
  if (!el || calm()) return;
  el.classList.remove('fx-shake');
  void (el as HTMLElement).offsetWidth; // restart the animation
  el.classList.add('fx-shake');
}

export function celebrate(el: Element | null, withSound: boolean): void {
  if (withSound) chime();
  burst(el);
}
