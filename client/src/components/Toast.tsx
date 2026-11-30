// The short message that closes by itself (Q-028, Q-036), from the mocks (DS-007 backView, shared.js signOutToast): it stays
// --duration-message (5 s), the countdown pauses while the pointer is over it or it has focus, × closes it at once. The
// message comes in history.state.toast (router.tsx navigate) and is removed from it when it closes, so Back or a reload
// does not show it again.
import { useEffect, useRef } from 'react';
import type { ToastMessage } from '../auth';
import { replaceHistoryState, useHistoryState } from '../router';
import { Icon } from './Icon';

const durationMs = () => parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--duration-message')) * 1000 || 5000;

export function Toast({ float = false }: { float?: boolean }) {
  // Read from history.state, so a message also shows when navigate() stays on the same view (signing out on the map)
  const msg = useHistoryState<{ toast?: ToastMessage }>()?.toast ?? null;
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!msg) return;
    const close = () => {
      const { toast: _t, ...rest } = (history.state ?? {}) as { toast?: ToastMessage };
      replaceHistoryState(Object.keys(rest).length ? rest : null);
    };
    let left = durationMs(), start = 0, timer: number | undefined;
    const run = () => { start = Date.now(); timer = window.setTimeout(close, left); };
    const pause = () => { if (timer !== undefined) { clearTimeout(timer); timer = undefined; left -= Date.now() - start; } };
    const el = box.current!;
    const busy = () => el.matches(':hover') || el.contains(document.activeElement);
    const onLeave = () => { if (!busy() && timer === undefined) run(); };
    const onFocusOut = (e: FocusEvent) => { if (!el.contains(e.relatedTarget as Node | null) && !el.matches(':hover') && timer === undefined) run(); };
    const onClick = (e: MouseEvent) => { if ((e.target as Element).closest('button')) { pause(); close(); } };
    el.addEventListener('mouseenter', pause); el.addEventListener('focusin', pause);
    el.addEventListener('mouseleave', onLeave); el.addEventListener('focusout', onFocusOut);
    el.addEventListener('click', onClick);
    run();
    return () => {
      clearTimeout(timer);
      el.removeEventListener('mouseenter', pause); el.removeEventListener('focusin', pause);
      el.removeEventListener('mouseleave', onLeave); el.removeEventListener('focusout', onFocusOut);
      el.removeEventListener('click', onClick);
    };
  }, [msg]);

  if (!msg) return null;
  return (
    <div ref={box} className={float ? 'toast toast-float' : 'toast'} role="status">
      <span className="toast-ico"><Icon id="i-rezolvata" /></span>
      <div className="toast-text"><strong>{msg.title}</strong>{msg.text && <span>{msg.text}</span>}</div>
      <button type="button" className="btn btn-ghost btn-icon" aria-label="Închide mesajul"><Icon id="i-x" /></button>
    </div>
  );
}
