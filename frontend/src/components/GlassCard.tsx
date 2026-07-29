import React from 'react';

interface GlassCardProps {
  children: React.ReactNode;
  className?: string;
  onClick?: () => void;
  title?: string;
  headerActions?: React.ReactNode;
  hoverEffect?: boolean;
}

export default function GlassCard({
  children,
  className = '',
  onClick,
  title,
  headerActions,
  hoverEffect = false,
}: GlassCardProps) {
  const cardClasses = `
    glass rounded-2xl shadow-xl border border-white/5 p-6 backdrop-blur-xl relative overflow-hidden transition-all duration-300
    ${hoverEffect ? 'hover:border-indigo-500/35 hover:-translate-y-0.5 hover:shadow-indigo-900/10' : ''}
    ${onClick ? 'cursor-pointer active:scale-[0.99]' : ''}
    ${className}
  `;

  return (
    <div className={cardClasses} onClick={onClick}>
      {/* Decorative top border overlay for slight premium glow */}
      <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-white/10 to-transparent pointer-events-none" />

      {title && (
        <div className="flex items-center justify-between mb-5 border-b border-white/5 pb-3">
          <h3 className="text-sm font-bold tracking-wider text-white uppercase m-0 flex items-center gap-2">
            {title}
          </h3>
          {headerActions && <div className="flex items-center gap-2">{headerActions}</div>}
        </div>
      )}

      {children}
    </div>
  );
}
