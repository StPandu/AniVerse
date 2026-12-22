import { useId, useState, type InputHTMLAttributes } from 'react';
import { Eye, EyeOff } from 'lucide-react';

interface Props extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: string;
  hint?: string;
}

/** Label always sits above the input; the error is tied to the field with aria-describedby. */
export function Field({ label, error, hint, type = 'text', ...rest }: Props) {
  const id = useId();
  const [show, setShow] = useState(false);
  const isPw = type === 'password';
  const describedBy = [error ? `${id}-e` : null, hint ? `${id}-h` : null].filter(Boolean).join(' ') || undefined;
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <div className="relative">
        <input id={id} type={isPw && show ? 'text' : type} aria-invalid={!!error} aria-describedby={describedBy} {...rest} />
        {isPw && (
          <button type="button" className="absolute right-1 top-1/2 grid size-10 -translate-y-1/2 place-items-center rounded-lg text-muted hover:text-text"
            onClick={() => setShow((s) => !s)} aria-label={show ? 'Hide password' : 'Show password'} aria-pressed={show}>
            {show ? <EyeOff size={18} aria-hidden /> : <Eye size={18} aria-hidden />}
          </button>
        )}
      </div>
      {hint && !error && <p id={`${id}-h`} className="hint">{hint}</p>}
      {error && <p id={`${id}-e`} className="err" role="alert">{error}</p>}
    </div>
  );
}

export function PasswordStrength({ value }: { value: string }) {
  const checks = [
    { ok: value.length >= 10, label: '10+ characters' },
    { ok: /[a-z]/.test(value), label: 'lowercase letter' },
    { ok: /[A-Z]/.test(value), label: 'uppercase letter' },
    { ok: /[0-9]/.test(value), label: 'number' },
  ];
  return (
    <ul className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1 text-xs" aria-label="Password requirements">
      {checks.map((c) => (
        <li key={c.label} className={c.ok ? 'text-success' : 'text-muted'}>
          {c.ok ? '✓' : '○'} {c.label}<span className="sr-only">{c.ok ? ' met' : ' not met yet'}</span>
        </li>
      ))}
    </ul>
  );
}
