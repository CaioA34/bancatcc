import type { ChangeEvent } from 'react';

interface FileInputProps {
  label: string;
  accept: string;
  onChange: (e: ChangeEvent<HTMLInputElement>) => void;
  error?: string;
}

export default function FileInput({ label, accept, onChange, error }: FileInputProps) {
  return (
    <div className="mb-3">
      <label htmlFor="arquivo" className="form-label">{label}</label>
      <input id="arquivo" type="file" accept={accept} onChange={onChange}
        className={`form-control ${error ? 'is-invalid' : ''}`} />
      {error && <div className="invalid-feedback">{error}</div>}
    </div>
  );
}
