// A field of the account forms (DS-007, DS-008), from the mocks' field(): label, input, then the error or the hint under it,
// tied with aria-describedby. A password field has "Arată" / "Ascunde" beside it, named after what it does now (Q-059).
import type { ReactNode } from 'react';
import { Icon } from './Icon';

export const showPwLabel = (shown: boolean) => shown ? 'Ascunde parola' : 'Arată parola';

type Props = {
  id: string; label: string; value: string; onChange: (v: string) => void; auto: string;
  type?: 'text' | 'email' | 'password'; hint?: ReactNode; error?: ReactNode; top?: ReactNode; disabled?: boolean;
  showPw?: boolean; onTogglePw?: () => void; maxLength?: number;
};

export function AuthField({ id, label, value, onChange, auto, type = 'text', hint, error, top, disabled, showPw, onTogglePw, maxLength }: Props) {
  const desc = error ? `${id}-err` : hint ? `${id}-h` : undefined;
  const pw = type === 'password';
  const input = (
    <input className="input" id={id} name={id} type={pw && showPw ? 'text' : type} value={value} autoComplete={auto} maxLength={maxLength}
      onChange={e => onChange(e.target.value)} disabled={disabled} aria-invalid={error ? true : undefined} aria-describedby={desc}
      {...(type === 'email' ? { inputMode: 'email' as const, spellCheck: false } : {})} />
  );
  return (
    <div className="field">
      <div className="field-top"><label htmlFor={id}>{label}</label>{top}</div>
      {pw ? (
        <div className="pw">{input}
          <button type="button" className="btn btn-secondary btn-sm" aria-pressed={!!showPw} aria-controls={id} aria-label={showPwLabel(!!showPw)}
            onClick={onTogglePw} disabled={disabled}><Icon id="i-confirmata" />{showPw ? 'Ascunde' : 'Arată'}</button>
        </div>
      ) : input}
      {error ? <p className="field-error" id={`${id}-err`}><Icon id="i-alert" /><span>{error}</span></p>
        : hint ? <p className="hint" id={`${id}-h`}>{hint}</p> : null}
    </div>
  );
}
