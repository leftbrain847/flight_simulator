// Everything over the picture: title, dials, lever, the arrow to the next ring, messages and the menu. Castle Wars' dark plastic cards.
import { UI } from '../config.js';

export const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const $ = (id) => document.getElementById(id);
export function createHud() {
  const E = Object.fromEntries(['title', 'bar', 'said', 'picks', 'fly', 'hud', 'speed', 'alt', 'rings', 'time', 'view', 'pause', 'lever', 'grip', 'arrow', 'dist', 'toast', 'warn', 'card', 'cardTitle', 'cardText', 'go', 'again', 'steady', 'invert', 'sound', 'opts'].map((k) => [k, $(k)])); let left = 0; const was = {};
  const text = (k, v) => { if (was[k] !== v) { was[k] = v; E[k].textContent = v; } };
  return {
    E, text,
    load(share, words) { E.bar.firstElementChild.style.transform = `scaleX(${share})`; E.said.textContent = words; },
    ready(color, choose) { E.title.classList.add('ready'); E.fly.disabled = false; E.picks.replaceChildren(...UI.colors.map(([name, hex]) => { const b = document.createElement('button'); b.type = 'button'; b.setAttribute('role', 'radio'); b.setAttribute('aria-label', name); b.setAttribute('aria-checked', String(hex === color)); b.style.setProperty('--c', hex); b.append(document.createElement('i')); b.onclick = () => { for (const q of E.picks.children) q.setAttribute('aria-checked', String(q === b)); choose(hex); }; return b; })); },
    toast(words, s = UI.toastS) { text('toast', words); E.toast.classList.add('on'); left = s; }, tick(dt) { if (left > 0 && (left -= dt) <= 0) E.toast.classList.remove('on'); },
    warn(words) { text('warn', words); E.warn.hidden = !words; }, card(title, body, go) { E.card.hidden = !title; if (!title) return; E.toast.classList.remove('on'); left = 0; E.cardTitle.textContent = title; E.cardText.textContent = body; E.go.textContent = go; E.go.focus({ preventScroll: true }); },
    lever(v) { E.grip.style.bottom = `calc(${v} * (100% - 52px))`; E.lever.style.setProperty('--v', v); },
    /** The way to the next goal: over it when it is in the picture, else at the edge pointing to it. at: { x, y: -1..1 on screen, behind } */
    guide(at, metres, w, h) {
      let x = at.x, y = at.y; if (at.behind) { x = -x; y = -y; } const mx = 1 - 74 / w, top = 1 - 230 / h, low = 1 - 250 / h, out = at.behind || Math.abs(x) > mx || y > top || y < -low; if (at.behind && Math.hypot(x, y) < 0.05) y = -1;
      if (out) { const k = Math.min(mx / Math.max(1e-6, Math.abs(x)), (y > 0 ? top : low) / Math.max(1e-6, Math.abs(y))); x *= k; y *= k; }
      E.arrow.style.transform = `translate(${((x + 1) / 2) * w}px,${((1 - y) / 2) * h}px)`; E.arrow.classList.toggle('out', out); E.arrow.firstElementChild.style.transform = out ? `rotate(${Math.atan2(x * w, y * h)}rad)` : ''; text('dist', metres >= 1000 ? `${(metres / 1000).toFixed(1)} km` : `${Math.round(metres / 10) * 10} m`);
    },
  };
}
