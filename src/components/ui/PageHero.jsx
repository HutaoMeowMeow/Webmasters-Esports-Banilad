import { Link } from 'react-router-dom';

/**
 * Shared public-page hero. Keeps every new page on the same CESAFI-inspired
 * dark identity as the landing page and Match Center.
 */
export default function PageHero({ eyebrow, title, accent, description, actions, children }) {
  return (
    <header className="relative overflow-hidden border-b border-[rgba(77,205,255,0.22)] bg-[#050814]">
      <div className="wm-grid-overlay absolute inset-0 opacity-20" aria-hidden="true" />
      <div className="wm-glow-radial absolute inset-0" aria-hidden="true" />
      <div className="absolute -right-16 top-0 h-full w-64 -skew-x-12 bg-[rgba(30,99,255,0.07)]" aria-hidden="true" />
      <div className="relative mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-12 lg:px-8">
        {eyebrow && (
          <p className="font-display text-[10px] font-bold uppercase tracking-[0.32em] text-[color:var(--wm-cyan)]">
            {eyebrow}
          </p>
        )}
        <h1 className="mt-2 font-display text-3xl font-black tracking-tight text-white sm:text-4xl">
          {title} {accent && <span className="wm-hero-title">{accent}</span>}
        </h1>
        {description && (
          <p className="mt-3 max-w-2xl font-body-wm text-sm leading-relaxed text-[color:var(--wm-body)]">
            {description}
          </p>
        )}
        {actions && <div className="mt-6 flex flex-wrap gap-3">{actions}</div>}
        {children}
      </div>
    </header>
  );
}

export function HeroAction({ to, children, variant = 'primary' }) {
  const className =
    variant === 'primary'
      ? 'esports-btn inline-flex items-center gap-2 bg-[#1e63ff] px-6 py-3 text-white hover:bg-[#1d4ed8]'
      : 'esports-btn inline-flex items-center gap-2 border border-white/20 bg-white/[0.04] px-6 py-3 text-white hover:border-[#1e63ff]';
  return (
    <Link to={to} className={className}>
      {children}
    </Link>
  );
}
