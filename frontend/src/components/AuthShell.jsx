import React from 'react';
import { Link } from 'react-router-dom';
import authring from '../assets/authring.png';

export default function AuthShell({
  title,
  description,
  children,
  footer,
  maxWidth = 'max-w-md',
}) {
  return (
    <div className="auth-shell flex min-h-screen items-center justify-center bg-[#e8eaed] p-4 sm:p-8">
      <div className="grid w-full max-w-6xl overflow-hidden rounded-[1.5rem] bg-white shadow-[0_24px_80px_rgba(6,17,28,0.12)] lg:grid-cols-[minmax(21rem,0.78fr)_minmax(30rem,1.22fr)]">
        <div className="flex min-w-0 flex-col px-6 py-7 sm:px-10 sm:py-10 lg:px-14 lg:py-12">
          <Link to="/" className="inline-flex w-fit items-center gap-2.5 text-[#06111c] lg:hidden" aria-label="IKTIS home">
            <img src="/icons.svg" alt="" aria-hidden="true" className="h-8 w-8 object-contain" />
            <span className="font-display text-xl font-medium tracking-tight">IKTIS</span>
          </Link>

          <main className={`mt-16 w-full ${maxWidth}`}>
            <header className="mb-7">
              <h1 className="font-display text-2xl font-medium tracking-tight text-ink">{title}</h1>
              {description && <p className="mt-2 text-sm leading-5 text-ink-muted">{description}</p>}
            </header>
            {children}
            {footer && <div className="mt-7 border-t border-border/60 pt-5 text-center">{footer}</div>}
          </main>

          <div className="mt-10 text-xs text-ink-muted">
            <p>
              <span className="material-symbols-outlined mr-1 align-[-3px] text-[14px]" aria-hidden="true">shield</span>
              Secure session and private landlord data
            </p>
            <nav aria-label="Legal" className="mt-3">
              <Link to="/privacy" className="transition-colors hover:text-ink hover:underline">Privacy Policy</Link>
              <span className="mx-2" aria-hidden="true">·</span>
              <Link to="/terms" className="transition-colors hover:text-ink hover:underline">Terms of Service</Link>
            </nav>
          </div>
        </div>

        <aside className="relative hidden min-h-[42rem] overflow-hidden lg:block" aria-label="IKTIS visual">
          <img src={authring} alt="" aria-hidden="true" className="absolute inset-0 h-full w-full object-contain" />
          <div className="absolute inset-0 bg-[#06111c]/5" aria-hidden="true" />
          <Link to="/" className="absolute inset-0 z-10 flex items-center justify-center gap-3 text-white" aria-label="IKTIS home">
            <img src="/icons.svg" alt="" aria-hidden="true" className="h-12 w-12 object-contain brightness-0 invert" />
            <span className="font-display text-4xl font-medium tracking-tight">IKTIS</span>
          </Link>
        </aside>
      </div>
    </div>
  );
}
