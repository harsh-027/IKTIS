import React, { useCallback, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';

const screens = [
  {
    title: 'Discover Smarter Property Management',
    description: 'Manage all your rental properties from one place. Keep everything organised and accessible.',
    position: 'center center',
    tint: 'from-[#101820]/85 via-[#101820]/15 to-transparent',
    action: 'Continue',
  },
  {
    title: 'Manage Tenants with Ease',
    description: 'Organise tenant details, room assignments and rental information effortlessly.',
    position: '42% center',
    tint: 'from-[#15212a]/90 via-[#15212a]/18 to-transparent',
    action: 'Next',
  },
  {
    title: 'Stay Ahead of Every Rent Payment',
    description: 'Track payments, manage outstanding dues and generate professional rent receipts.',
    position: '63% center',
    tint: 'from-[#171416]/92 via-[#171416]/20 to-transparent',
    action: 'Get Started',
  },
];

export default function OnboardingPage() {
  const navigate = useNavigate();
  const scrollerRef = useRef(null);

  const goTo = useCallback((index) => {
    const nextIndex = Math.min(screens.length - 1, Math.max(0, index));
    const scroller = scrollerRef.current;
    scroller?.scrollTo({ left: nextIndex * scroller.clientWidth, behavior: 'smooth' });
    setActiveIndex(nextIndex);
  }, []);

  useEffect(() => {
    const scroller = scrollerRef.current;
    if (!scroller) return undefined;

    const handleScroll = () => {
      const index = Math.round(scroller.scrollLeft / scroller.clientWidth);
    };
    scroller.addEventListener('scroll', handleScroll, { passive: true });
    return () => scroller.removeEventListener('scroll', handleScroll);
  }, []);

  const finish = () => navigate('/login');

  return (
    <main className="onboarding-shell relative min-h-[100svh] overflow-hidden bg-[#111518] text-white">
      <div
        ref={scrollerRef}
        className="onboarding-scroller flex h-[100svh] snap-x snap-mandatory overflow-x-auto overscroll-x-contain scroll-smooth touch-pan-x"
        aria-label="IKTIS onboarding"
      >
        {screens.map((screen, index) => (
          <section
            key={screen.title}
            className="relative h-[100svh] w-full shrink-0 snap-center overflow-hidden"
            aria-label={screen.title}
          >
            <img
              src="/iktis-app-launch.png"
              alt="IKTIS property management visual"
              className="absolute inset-0 h-full w-full object-cover"
              style={{ objectPosition: screen.position }}
            />
            <div className={`absolute inset-0 bg-gradient-to-b ${screen.tint}`} />
            <div className="absolute inset-0 bg-gradient-to-t from-[#101416]/95 via-[#101416]/35 to-transparent" />

            <div className="relative z-10 flex h-full flex-col px-6 pb-[calc(env(safe-area-inset-bottom)+1.25rem)] pt-[calc(env(safe-area-inset-top)+1.1rem)] sm:px-8">
              <header className="flex items-center justify-between gap-5">
                <div className="flex flex-1 items-center gap-1.5" aria-label={`Screen ${index + 1} of ${screens.length}`}>
                  {screens.map((item, indicatorIndex) => (
                    <span
                      key={item.title}
                      className={`h-1 flex-1 rounded-full transition-colors ${indicatorIndex === index ? 'bg-[#ffad69]' : 'bg-white/55'}`}
                    />
                  ))}
                </div>
                <button
                  type="button"
                  onClick={finish}
                  className="shrink-0 rounded-full px-1 py-2 text-sm font-medium text-white/90 transition hover:text-white"
                >
                  Skip
                </button>
              </header>

              <div className="mt-auto max-w-md pb-1">
                <div className="mb-4 flex items-center gap-2 text-xs font-semibold tracking-[0.14em] text-[#ffbd82]">
                  <span className="h-px w-7 bg-[#ffad69]" />
                  <span>IKTIS · {String(index + 1).padStart(2, '0')}</span>
                </div>
                <h1 className="max-w-[360px] font-display text-[2.45rem] font-medium leading-[1.02] tracking-[-0.05em] text-white sm:text-5xl">
                  {screen.title}
                </h1>
                <p className="mt-4 max-w-[350px] text-[15px] leading-6 text-white/78 sm:text-base">
                  {screen.description}
                </p>
                <button
                  type="button"
                  onClick={() => (index === screens.length - 1 ? finish() : goTo(index + 1))}
                  className="mt-7 flex min-h-14 w-full items-center justify-center rounded-2xl bg-[#ffad69] px-5 text-base font-bold text-[#21160e] shadow-[0_12px_30px_rgba(255,173,105,0.28)] transition hover:bg-[#ffc084] active:scale-[0.985]"
                >
                  {screen.action}
                </button>
              </div>
            </div>
          </section>
        ))}
      </div>
    </main>
  );
}
