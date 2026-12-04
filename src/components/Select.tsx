import type { ChangeEvent } from 'react';

export interface Opcao {
  value: string | number;
  label: string;
}

interface SelectProps {
  label?: string;
  name: string;
  value: string | number;
  onChange: (e: ChangeEvent<HTMLSelectElement>) => void;
  options: Opcao[];
  placeholder?: string;
  error?: string;
  className?: string;
}

export default function Select({ label, name, options, placeholder, error, className = 'mb-3', ...props }: SelectProps) {
  return (
    <div className={className}>
      {label && <label className="form-label" htmlFor={name}>{label}</label>}
      <select id={name} name={name} aria-label={label ?? placeholder ?? name} className={`form-select ${error ? 'is-invalid' : ''}`} {...props}>
        {placeholder && <option value="">{placeholder}</option>}
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
      {error && <div className="invalid-feedback">{error}</div>}
    </div>
  );
}
