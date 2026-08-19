import { useState } from 'react';
import { formatInputDisplay } from '../engine/format';

interface NumberFieldProps {
  id: string;
  label: string;
  unit?: string;
  value: string;
  onChange: (v: string) => void;
  onBlur?: () => void;
  error?: string;
  warning?: string;
  hint?: string;
  /** 字段旁的说明文字，通过"说明"按钮展开 */
  info?: string;
  /** 金额类字段：失焦后给整数部分加千位分隔符 */
  group?: boolean;
  inputMode?: 'numeric' | 'decimal';
  autoComplete?: string;
}

export default function NumberField({
  id,
  label,
  unit,
  value,
  onChange,
  onBlur,
  error,
  warning,
  hint,
  info,
  group = false,
  inputMode = 'decimal',
  autoComplete = 'off',
}: NumberFieldProps) {
  const [focused, setFocused] = useState(false);
  const [infoOpen, setInfoOpen] = useState(false);

  const display = focused ? value : group ? formatInputDisplay(value) : value;
  const describedBy = [
    error && `${id}-error`,
    warning && `${id}-warning`,
    hint && `${id}-hint`,
    infoOpen && info && `${id}-info`,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div className={`field ${error ? 'has-error' : ''} ${warning && !error ? 'has-warning' : ''}`}>
      <div className="field-label-row">
        <label htmlFor={id}>{label}</label>
        {info && (
          <button
            type="button"
            className="info-toggle"
            aria-expanded={infoOpen}
            aria-controls={`${id}-info`}
            onClick={() => setInfoOpen((o) => !o)}
          >
            说明
          </button>
        )}
      </div>
      <div className="input-wrap">
        <input
          id={id}
          type="text"
          inputMode={inputMode}
          autoComplete={autoComplete}
          value={display}
          aria-invalid={!!error}
          aria-describedby={describedBy || undefined}
          onChange={(e) => onChange(e.target.value.replace(/[^\d.\-，,]/g, ''))}
          onFocus={() => setFocused(true)}
          onBlur={() => {
            setFocused(false);
            onBlur?.();
          }}
        />
        {unit && <span className="unit">{unit}</span>}
      </div>
      {infoOpen && info && (
        <p className="field-info" id={`${id}-info`}>
          {info}
        </p>
      )}
      {error && (
        <p className="field-msg error" id={`${id}-error`}>
          {error}
        </p>
      )}
      {!error && warning && (
        <p className="field-msg warning" id={`${id}-warning`}>
          {warning}
        </p>
      )}
      {hint && (
        <p className="field-msg hint" id={`${id}-hint`}>
          {hint}
        </p>
      )}
    </div>
  );
}
