import type { ChangeEvent } from 'react';

interface CheckboxProps {
  label: string;
  name: string;
  checked: boolean;
  onChange: (e: ChangeEvent<HTMLInputElement>) => void;
}

export default function Checkbox({ label, name, ...props }: CheckboxProps) {
  return (
    <div className="form-check mb-3">
      <input id={name} name={name} type="checkbox" className="form-check-input" {...props} />
      <label className="form-check-label" htmlFor={name}>{label}</label>
    </div>
  );
}
