import type { ReactNode } from 'react';

interface CardProps {
  title?: string;
  children: ReactNode;
  className?: string;
}

export default function Card({ title, children, className = '' }: CardProps) {
  return (
    <div className={`card ${className}`}>
      <div className="card-body p-4">
        {title && <h2 className="h6 fw-bold mb-3">{title}</h2>}
        {children}
      </div>
    </div>
  );
}
