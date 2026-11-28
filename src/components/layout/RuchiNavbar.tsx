import React, { useEffect, useState } from 'react';
import { Menu, X, ArrowUpRight, KeyRound, UserCheck, ShieldCheck } from 'lucide-react';
import { useTournament } from '../../context/TournamentContext';

/**
 * Rally-style top navigation with the signature dashed-seam cricket ball mark
 * and direct Captain Login -> Team Profile access.
 */
export const RuchiNavbar: React.FC = () => {
  const {
    activeTab,
    setActiveTab,
    setActiveTeamProfileId,
    openTeamProfile,
    currentUser,
    openAuthModal,
    matches,
    teams,
  } = useTournament();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const hasLive = matches.some(m => m.status === 'live' || m.status === 'innings_break');

  const links: { id: string; label: string; badge?: string }[] = [
    { id: 'overview', label: 'Home' },
    { id: 'fixtures', label: 'Schedule' },
    { id: 'teams', label: 'Teams', badge: String(teams.length) },
    { id: 'standings', label: 'Standings' },
    { id: 'stats', label: 'Stats' },
    { id: 'halloffame', label: 'Hall of Fame' },
  ];
  if (currentUser.role === 'admin') links.push({ id: 'organizer', label: 'Admin' });

  const go = (id: string) => {
    if (id === 'teams') {
      setActiveTeamProfileId(null);
    }
    setActiveTab(id);
    setMobileOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <header
      className={`sticky top-0 z-40 bg-[#0b0b0f]/95 backdrop-blur-xl text-[#f4efe6] transition-all duration-300 border-b-2 ${
        scrolled
          ? 'border-[#ff6a17] shadow-[0_10px_32px_rgba(11,11,15,0.55)]'
          : 'border-white/10'
      }`}
    >
      {/* Subtle Top Festival Accent Stripe */}
      <div className="h-[3px] w-full bg-gradient-to-r from-[#ff6a17] via-[#ff2e88] to-[#1d5bff]" />

      <div className="max-w-[1320px] mx-auto px-5 sm:px-8 h-[68px] flex items-center justify-between gap-4">
        {/* Immersive Stacked Athletic Brand Lockup + Presenting Sponsor Chip */}
        <div className="flex items-center gap-3.5 shrink-0">
          <button
            onClick={() => go('overview')}
            className="flex items-center gap-2.5 group cursor-pointer text-left"
            aria-label="Home"
          >
            <span className="relative w-9 h-9 rounded-full bg-[#ff6a17] shadow-[0_0_20px_rgba(255,106,23,0.45)] flex items-center justify-center group-hover:rotate-12 group-hover:scale-105 transition-transform">
              <span className="absolute inset-[5px] rounded-full border-2 border-[#0b0b0f] border-dashed opacity-85" />
            </span>
            <div className="leading-none">
              <div className="font-stadium text-[26px] tracking-[0.02em] text-white leading-[0.86]">
                Ruchi Masters
              </div>
              <div className="text-[9px] font-black uppercase tracking-[0.22em] text-[#ff6a17] mt-0.5">
                T20 · Frankfurt
              </div>
            </div>
          </button>

          <div className="hidden sm:flex items-center gap-2.5 pl-3.5 border-l border-white/15">
            <span className="text-[10px] font-black uppercase tracking-widest text-white/50">
              By
            </span>
            <span className="h-10 bg-white px-3 py-1 rounded-lg shadow-[0_0_16px_rgba(255,255,255,0.18)] flex items-center justify-center">
              <img
                src="/images/ruchi-sponsor.png"
                alt="Ruchi"
                className="h-7 w-auto object-contain"
              />
            </span>
          </div>
        </div>

        {/* Immersive Floating Pill Nav Rail */}
        <nav className="hidden lg:flex items-center gap-1 rounded-full bg-white/[0.06] border border-white/12 p-1 shadow-inner">
          {links.map(l => {
            const active = activeTab === l.id;
            return (
              <button
                key={l.id}
                onClick={() => go(l.id)}
                className={`relative px-4 py-1.5 rounded-full text-[13px] font-extrabold tracking-wide transition-all cursor-pointer inline-flex items-center gap-1.5 ${
                  active
                    ? 'bg-[#ff6a17] text-[#0b0b0f] shadow-[0_0_20px_rgba(255,106,23,0.45)]'
                    : 'text-[#f4efe6]/80 hover:text-white hover:bg-white/10'
                }`}
              >
                <span>{l.label}</span>
                {l.badge && (
                  <span
                    className={`px-1.5 py-0.5 rounded-full text-[10px] font-mono font-black leading-none ${
                      active
                        ? 'bg-[#0b0b0f] text-[#ff6a17]'
                        : 'bg-white/15 text-[#f4efe6]'
                    }`}
                  >
                    {l.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Right Actions: Auth + High-Energy Live Scores CTA */}
        <div className="hidden lg:flex items-center gap-2.5 shrink-0">
          {currentUser.role === 'admin' && (
            <button
              onClick={() => go('organizer')}
              className="h-9 px-3.5 rounded-full bg-[#1d5bff] hover:bg-[#3670ff] text-white text-[12px] font-black uppercase tracking-wider transition-colors cursor-pointer flex items-center gap-1.5 shadow-[0_0_16px_rgba(29,91,255,0.35)]"
              title="Open Admin Command Center"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Admin</span>
            </button>
          )}
          {currentUser.role === 'team' && currentUser.teamId && (
            <button
              onClick={() => openTeamProfile(currentUser.teamId!)}
              className="h-9 px-3.5 rounded-full bg-white/10 hover:bg-white/20 text-[12px] font-black text-[#ff6a17] border border-white/15 transition-colors cursor-pointer flex items-center gap-1.5"
              title="Go directly to your Team Profile"
            >
              <UserCheck className="w-3.5 h-3.5" />
              <span>My Club</span>
            </button>
          )}
          <button
            onClick={() => openAuthModal()}
            className="h-9 px-3.5 rounded-full bg-white/[0.06] hover:bg-white/15 border border-white/20 hover:border-[#ff6a17] text-[12px] font-bold text-[#f4efe6] transition-all cursor-pointer flex items-center gap-1.5"
          >
            <KeyRound className="w-3.5 h-3.5 text-[#ff6a17]" />
            <span>{currentUser.role === 'spectator' ? 'Team Login' : 'Switch'}</span>
          </button>
          <button
            onClick={() => go('live')}
            className="h-9 px-4 rounded-full bg-[#ff6a17] hover:bg-white text-[#0b0b0f] text-[12px] font-black uppercase tracking-wider inline-flex items-center gap-2 shadow-[0_0_24px_rgba(255,106,23,0.45)] transition-all cursor-pointer"
          >
            <span className="relative flex h-2 w-2">
              <span className={`${hasLive ? 'live-beacon' : ''} absolute inline-flex h-full w-full rounded-full bg-[#0b0b0f] opacity-60`} />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-[#0b0b0f]" />
            </span>
            <span>Live Scores</span>
          </button>
        </div>

        {/* Mobile toggle */}
        <button
          onClick={() => setMobileOpen(o => !o)}
          className="lg:hidden w-10 h-10 -mr-2 flex items-center justify-center"
          aria-label="Menu"
        >
          {mobileOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </button>
      </div>

      {/* Mobile sheet */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-x-0 top-[67px] bottom-0 bg-[#0b0b0f] px-5 pt-3 pb-8 overflow-y-auto border-t border-white/10">
          <div className="flex flex-col">
            {links.map(l => (
              <button
                key={l.id}
                onClick={() => go(l.id)}
                className={`flex items-center justify-between py-3.5 border-b border-white/10 text-left text-[24px] font-bold tracking-[-0.03em] ${
                  activeTab === l.id ? 'text-[#ff6a17]' : 'text-[#f6f4f4]'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <span>{l.label}</span>
                  {l.badge && (
                    <span className="px-2 py-0.5 rounded-full bg-white/10 text-xs font-mono font-bold text-[#ff6a17]">
                      {l.badge}
                    </span>
                  )}
                </span>
                <ArrowUpRight className="w-5 h-5 opacity-40" />
              </button>
            ))}
          </div>
          <div className="mt-6 flex flex-col gap-2.5">
            {currentUser.role === 'team' && currentUser.teamId && (
              <button
                onClick={() => {
                  setMobileOpen(false);
                  openTeamProfile(currentUser.teamId!);
                }}
                className="rally-btn rally-btn-primary w-full"
              >
                <UserCheck className="w-4 h-4" />
                My Team Profile
              </button>
            )}
            <button
              onClick={() => {
                setMobileOpen(false);
                openAuthModal();
              }}
              className="rally-btn rally-btn-ghost-light w-full"
            >
              <KeyRound className="w-4 h-4 text-[#ff6a17]" />
              Team Login
            </button>
            <button onClick={() => go('live')} className="rally-btn rally-btn-primary w-full">
              Live Scores
            </button>
          </div>
        </div>
      )}
    </header>
  );
};
