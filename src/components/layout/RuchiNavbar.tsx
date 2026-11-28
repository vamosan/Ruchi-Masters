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

  const links: { id: string; label: string }[] = [
    { id: 'overview', label: 'Home' },
    { id: 'fixtures', label: 'Schedule' },
    { id: 'teams', label: `Teams (${teams.length})` },
    { id: 'standings', label: 'Standings' },
    { id: 'stats', label: 'Stats' },
    { id: 'playoffs', label: 'Bracket' },
    { id: 'halloffame', label: 'Hall of Fame' },
    { id: 'pickem', label: "Pick'Em" },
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
      className={`sticky top-0 z-40 bg-[#07070a]/85 backdrop-blur-xl text-[#f6f4f4] transition-all duration-300 border-b ${
        scrolled ? 'border-white/12 shadow-[0_8px_30px_rgba(0,0,0,0.6)]' : 'border-white/[0.06]'
      }`}
    >
      <div className="max-w-[1320px] mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-4">
        {/* Floodlight Stitched Cricket Ball Wordmark */}
        <button
          onClick={() => go('overview')}
          className="flex items-center gap-2.5 shrink-0 group cursor-pointer"
          aria-label="Home"
        >
          <span className="relative w-8 h-8 rounded-full bg-[#ff6a17] shadow-[0_0_20px_rgba(255,106,23,0.55)] flex items-center justify-center group-hover:scale-105 transition-transform">
            <span className="absolute inset-[5px] rounded-full border-2 border-[#07070a] border-dashed opacity-80" />
          </span>
          <span className="font-stadium text-[24px] tracking-[0.01em] text-white leading-none">
            Ruchi Masters
          </span>
        </button>

        {/* Desktop Glass Pill Nav Rail (Floodlight Signature) */}
        <nav className="hidden lg:flex items-center gap-0.5 rounded-full bg-white/[0.04] border border-white/[0.09] px-1.5 py-1">
          {links.map(l => {
            const active = activeTab === l.id;
            return (
              <button
                key={l.id}
                onClick={() => go(l.id)}
                className={`relative px-3.5 py-1.5 rounded-full text-[13px] font-semibold transition-all cursor-pointer ${
                  active
                    ? 'bg-white/12 text-white shadow-inner'
                    : 'text-[#f6f4f4]/60 hover:text-white hover:bg-white/[0.05]'
                }`}
              >
                {l.label}
              </button>
            );
          })}
        </nav>

        {/* Right actions: Direct Admin Panel / Team Login / My Profile + Glowing Live Scores */}
        <div className="hidden lg:flex items-center gap-2.5 shrink-0">
          {currentUser.role === 'admin' && (
            <button
              onClick={() => go('organizer')}
              className="h-9 px-3.5 rounded-full bg-[#c8ff3d]/15 hover:bg-[#c8ff3d] text-[#c8ff3d] hover:text-[#07070a] border border-[#c8ff3d]/30 text-[12px] font-bold transition-colors cursor-pointer flex items-center gap-1.5"
              title="Open Admin Command Center (Edit Fixtures, Standings & Stats)"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Admin</span>
            </button>
          )}
          {currentUser.role === 'team' && currentUser.teamId && (
            <button
              onClick={() => openTeamProfile(currentUser.teamId!)}
              className="h-9 px-3.5 rounded-full bg-white/10 hover:bg-white/20 text-[12px] font-bold text-[#ff6a17] transition-colors cursor-pointer flex items-center gap-1.5"
              title="Go directly to your Team Profile"
            >
              <UserCheck className="w-3.5 h-3.5" />
              <span>My Profile</span>
            </button>
          )}
          <button
            onClick={() => openAuthModal()}
            className="h-9 px-3.5 rounded-full border border-white/15 hover:border-[#ff6a17] hover:text-[#ff6a17] text-[13px] font-medium text-[#f6f4f4]/85 transition-colors cursor-pointer flex items-center gap-1.5"
          >
            <KeyRound className="w-3.5 h-3.5 text-[#ff6a17]" />
            <span>{currentUser.role === 'spectator' ? 'Team Login' : 'Switch Login'}</span>
          </button>
          <button
            onClick={() => go('live')}
            className="rally-btn rally-btn-primary !h-9 !px-4 !text-[13px] shadow-[0_0_24px_rgba(255,106,23,0.45)] hover:shadow-[0_0_32px_rgba(255,106,23,0.65)]"
          >
            <span>Live Scores</span>
            <span className="relative flex h-2 w-2">
              <span className={`${hasLive ? 'live-beacon' : ''} absolute inline-flex h-full w-full rounded-full bg-[#07070a] opacity-60`} />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-[#07070a]" />
            </span>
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
        <div className="lg:hidden fixed inset-x-0 top-16 bottom-0 bg-[#090909] px-5 pt-3 pb-8 overflow-y-auto border-t border-white/10">
          <div className="flex flex-col">
            {links.map(l => (
              <button
                key={l.id}
                onClick={() => go(l.id)}
                className={`flex items-center justify-between py-3.5 border-b border-white/10 text-left text-[24px] font-bold tracking-[-0.03em] ${
                  activeTab === l.id ? 'text-[#ff6a17]' : 'text-[#f6f4f4]'
                }`}
              >
                {l.label}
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
