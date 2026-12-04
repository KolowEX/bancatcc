import type { ChangeEvent } from 'react';

interface TextAreaProps {
  label: string;
  name: string;
  value: string;
  onChange: (e: ChangeEvent<HTMLTextAreaElement>) => void;
  rows?: number;
  error?: string;
}

export default function TextArea({ label, name, rows = 3, error, ...props }: TextAreaProps) {
  return (
    <div className="mb-3">
      <label className="form-label" htmlFor={name}>{label}</label>
      <textarea id={name} name={name} rows={rows} className={`form-control ${error ? 'is-invalid' : ''}`} {...props} />
      {error && <div className="invalid-feedback">{error}</div>}
    </div>
  );
}
