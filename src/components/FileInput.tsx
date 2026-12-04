import { useState } from 'react';
import type { ChangeEvent, DragEvent } from 'react';

interface FileInputProps {
  label: string;
  accept: string;
  onChange: (arquivo: File) => void;
  hint?: string;
  error?: string;
}

/** Área de arrastar e soltar sobre um <input type="file">. */
export default function FileInput({ label, accept, onChange, hint, error }: FileInputProps) {
  const [arrastando, setArrastando] = useState(false);

  function aoSoltar(e: DragEvent<HTMLLabelElement>) {
    e.preventDefault();
    setArrastando(false);
    const arquivo = e.dataTransfer.files[0];
    if (arquivo) onChange(arquivo);
  }

  function aoSelecionar(e: ChangeEvent<HTMLInputElement>) {
    const arquivo = e.target.files?.[0];
    if (arquivo) onChange(arquivo);
    e.target.value = '';
  }

  return (
    <div className="mb-3">
      <label
        className={`dropzone d-block text-center rounded-3 p-4 ${arrastando ? 'arrastando' : ''}`}
        onDragOver={(e) => { e.preventDefault(); setArrastando(true); }}
        onDragLeave={() => setArrastando(false)}
        onDrop={aoSoltar}
      >
        <i className="bi bi-cloud-arrow-up fs-1 text-primary" />
        <span className="d-block fw-bold">{label}</span>
        {hint && <span className="d-block small text-secondary">{hint}</span>}
        <input type="file" accept={accept} className="visually-hidden" onChange={aoSelecionar} />
      </label>
      {error && <div className="invalid-feedback d-block">{error}</div>}
    </div>
  );
}
