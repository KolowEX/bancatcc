import type { ButtonHTMLAttributes, ReactNode } from 'react';

export type ButtonVariant =
  | 'primary' | 'secondary' | 'success' | 'danger' | 'warning'
  | 'outline-primary' | 'outline-secondary' | 'outline-danger' | 'link';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  children: ReactNode;
  variant?: ButtonVariant;
  size?: 'sm' | 'lg';
}

export default function Button({ children, variant = 'primary', size, type = 'button', className = '', ...props }: ButtonProps) {
  const tamanho = size ? `btn-${size}` : '';
  return (
    <button type={type} className={`btn btn-${variant} ${tamanho} ${className}`} {...props}>
      {children}
    </button>
  );
}
