import React, { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Plus,
  Minus,
  Play,
  KeyRound,
  UserCheck,
  Trophy,
  Award,
  Flame,
  Shield,
  Zap,
} from 'lucide-react';
import { useTournament } from '../../context/TournamentContext';
import { Match, Team } from '../../types/cricket';
import { ClubEngagementZone } from './ClubEngagementZone';

const CRICKET_BALL_HERO_IMG =
  'https://images.unsplash.com/photo-1531415074968-036ba1b575da?auto=format&fit=crop&w=2000&q=85';
const FALLBACK_IMG =
  'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?auto=format&fit=crop&w=1200&q=80';

const FAQS = [
  {
    q: "What's the format?",
    a: 'T20 cricket — 20 overs a side, 4 overs max per bowler and a 6-over powerplay. Clubs play a group stage followed by single-elimination knockouts.',
  },
  {
    q: 'Who can take part?',
    a: 'Registered clubs from Frankfurt and the wider Rhein-Main region. Every player is verified by their team captain before playing.',
  },
  {
    q: 'How do captains manage their squad?',
    a: 'Click Team Login in the top navigation bar, select your club and enter your 4-digit PIN to go directly to your team profile.',
  },
  {
    q: 'Where are matches played?',
    a: 'Fixtures are played at grounds across Frankfurt, Germany. The exact venue for each match is listed in the schedule.',
  },
  {
    q: 'How do I follow a match live?',
    a: 'Open Live Scores for ball-by-ball scoring, current partnerships and full scorecards. Standings and cap leaderboards update automatically.',
  },
  {
    q: 'Where can I watch match highlights?',
    a: 'Visit the Hall of Fame to watch Grand Final highlight reels, presentation ceremonies and browse championship galleries from 2022–2026.',
  },
];

export const HomePage: React.FC = () => {
  const {
    tournament,
    teams,
    matches,
    hallOfFame,
    setActiveTab,
    setActiveTeamProfileId,
    openTeamProfile,
    openAuthModal,
    currentUser,
  } = useTournament();

  const [teamGroupFilter, setTeamGroupFilter] = useState<string>('all');
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const go = (tab: string) => {
    if (tab === 'teams') {
      setActiveTeamProfileId(null);
    }
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const groups = useMemo(() => {
    const g = Array.from(new Set(teams.map(t => t.group).filter(Boolean))).sort() as string[];
    return g.length > 0 ? g : ['Group A', 'Group B'];
  }, [teams]);

  // Aggregate live player stats from match scorecards + player records
  const { orangeLeader, purpleLeader, mvpLeader } = useMemo(() => {
    const batMap = new Map<string, { runs: number; balls: number; sixes: number }>();
    const bowlMap = new Map<string, { wickets: number; runsConceded: number }>();

    matches.forEach(m => {
      if (['m-101', 'm-102', 'm-103'].includes(m.id)) return;
      [m.innings1, m.innings2].forEach(inn => {
        if (!inn) return;
        inn.battingScorecard?.forEach(b => {
          const cur = batMap.get(b.playerId) || { runs: 0, balls: 0, sixes: 0 };
          batMap.set(b.playerId, {
            runs: cur.runs + (b.runs || 0),
            balls: cur.balls + (b.balls || 0),
            sixes: cur.sixes + (b.sixes || 0),
          });
        });
        inn.bowlingScorecard?.forEach(bw => {
          const cur = bowlMap.get(bw.playerId) || { wickets: 0, runsConceded: 0 };
          bowlMap.set(bw.playerId, {
            wickets: cur.wickets + (bw.wickets || 0),
            runsConceded: cur.runsConceded + (bw.runsConceded || 0),
          });
        });
      });
    });

    const allPlayers = teams.flatMap(t =>
      t.players.map(p => {
        const b = batMap.get(p.id);
        const bw = bowlMap.get(p.id);
        const runs = Math.max(p.runsScored || 0, b?.runs || 0);
        const wickets = Math.max(p.wicketsTaken || 0, bw?.wickets || 0);
        return {
          ...p,
          teamName: t.name,
          teamCode: t.code,
          runsScored: runs,
          wicketsTaken: wickets,
          mvpPoints: p.mvpPoints || 0,
        };
      })
    );

    const byRuns = [...allPlayers].sort((a, b) => b.runsScored - a.runsScored);
    const byWickets = [...allPlayers].sort((a, b) => b.wicketsTaken - a.wicketsTaken);
    const byMvp = [...allPlayers].sort((a, b) => b.mvpPoints - a.mvpPoints || b.runsScored - a.runsScored);

    return {
      orangeLeader: byRuns[0],
      purpleLeader: byWickets[0],
      mvpLeader: byMvp[0],
    };
  }, [teams, matches]);

  const seasons = useMemo(() => [...hallOfFame].sort((a, b) => a.year - b.year), [hallOfFame]);
  const latest = useMemo(() => [...hallOfFame].sort((a, b) => b.year - a.year)[0], [hallOfFame]);

  // Featured 8 teams (always 8 for a symmetric 4x2 grid without empty slots)
  const featuredTeams = useMemo(() => {
    const pool = teamGroupFilter === 'all' ? teams : teams.filter(t => t.group === teamGroupFilter);
    const myTeam = currentUser.teamId ? pool.find(t => t.id === currentUser.teamId) : undefined;
    const champ = latest ? pool.find(t => t.id === latest.championTeamId || t.name === latest.championTeamName) : undefined;
    const rest = pool.filter(t => t.id !== myTeam?.id && t.id !== champ?.id);
    const withPhoto = rest.filter(t => t.teamPhotoUrl || t.bannerUrl);
    const withoutPhoto = rest.filter(t => !(t.teamPhotoUrl || t.bannerUrl));
    return [myTeam, champ, ...withPhoto, ...withoutPhoto].filter(Boolean).slice(0, 8) as Team[];
  }, [teams, latest, currentUser.teamId, teamGroupFilter]);

  // Gallery (4 uniform items so the 4-column row never has an empty hole)
  const gallery = useMemo(() => {
    if (!latest) return [];
    const imgs = (latest.media || []).filter(m => m.type === 'image').map(m => ({ url: m.url, title: m.title, type: 'image' as const }));
    const lead = latest.trophyPhotoUrl ? [{ url: latest.trophyPhotoUrl, title: latest.editionName, type: 'image' as const }] : [];
    const vid = (latest.media || []).find(m => m.type === 'video' && /youtu/.test(m.url));
    const all = [...lead, ...imgs];
    const seen = new Set<string>();
    const uniqueImgs = all.filter(i => (seen.has(i.url) ? false : (seen.add(i.url), true)));
    if (vid) {
      return [...uniqueImgs.slice(0, 3), { url: vid.url, title: vid.title, type: 'video' as const }];
    }
    return uniqueImgs.slice(0, 4);
  }, [latest]);

  const totalPlayers = teams.reduce((n, t) => n + (t.players?.length || 0), 0);
  const editionNo = hallOfFame.length || 5;
  const myClub = currentUser.teamId ? teams.find(t => t.id === currentUser.teamId) : null;

  const tickerItems = [
    `SEASON ${String(editionNo).padStart(2, '0')} FRANKFURT`,
    `${teams.length} CLUBS`,
    `${totalPlayers ? totalPlayers.toLocaleString() : '1,100+'} PLAYERS`,
    '96 MATCHES',
    'PRESENTED BY RUCHI RESTAURANT & CATERING',
    latest ? `2026 CHAMPIONS: ${latest.championTeamName.toUpperCase()}` : 'RUCHI MASTERS T20',
  ];

  return (
    <div className="bg-[#07070a] text-[#f6f4f4] overflow-x-hidden">
      {/* ───────────── BAND 1: FLOODLIGHT STADIUM HERO + BROADCAST LOWER-THIRD SPONSOR ───────────── */}
      <section className="relative bg-[#07070a] text-[#f6f4f4] overflow-hidden floodlight-beams">
        <img
          src={CRICKET_BALL_HERO_IMG}
          alt="Floodlit Cricket Stadium"
          className="absolute inset-0 w-full h-full object-cover object-center opacity-45 mix-blend-luminosity"
          onError={e => {
            e.currentTarget.onerror = null;
            e.currentTarget.src = FALLBACK_IMG;
          }}
        />
        {/* Stadium Volumetric Vignette & Floodlight Cones */}
        <div className="pointer-events-none absolute inset-0 floodlight-beams opacity-95" />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#07070a] via-[#07070a]/70 to-[#07070a]/30" />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#07070a] via-transparent to-[#07070a]/60" />

        <div className="relative z-10 max-w-[1320px] mx-auto px-5 sm:px-8 pt-10 sm:pt-14 pb-10 sm:pb-12">
          <div className="max-w-[820px]">
            <div className="flex flex-wrap items-center gap-2.5 rally-rise">
              <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#ff6a17] text-[#07070a] text-[11px] font-black uppercase tracking-wider shadow-[0_0_24px_rgba(255,106,23,0.45)]">
                <span className="w-2 h-2 rounded-full bg-[#07070a] live-beacon" />
                Season {String(editionNo).padStart(2, '0')} · {tournament.format || 'T20'}
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/[0.06] border border-white/12 text-[11px] font-bold uppercase tracking-wider text-[#c8ff3d]">
                <Zap className="w-3 h-3" />
                Frankfurt, Germany · {teams.length} Clubs
              </span>
            </div>

            <h1 className="font-stadium mt-5 text-[60px] sm:text-[92px] lg:text-[118px] text-white drop-shadow-[0_12px_36px_rgba(0,0,0,0.85)] rally-rise rally-rise-1">
              Where every run
              <span className="block text-transparent bg-clip-text bg-gradient-to-r from-white via-[#f6f4f4] to-[#ff6a17]">
                is a fight
              </span>
            </h1>

            <p className="mt-4 max-w-[540px] text-[15px] sm:text-[16px] leading-relaxed text-slate-300/85 rally-rise rally-rise-2">
              Frankfurt’s premier floodlit T20 championship — {teams.length} clubs, 96 matches, one trophy.
              Follow live scorecards, explore dark-foil squad cards, and vote every matchday.
            </p>

            <div className="mt-6 flex flex-wrap items-center gap-3 rally-rise rally-rise-3">
              <button
                onClick={() => go('fixtures')}
                className="rally-btn rally-btn-primary shadow-[0_0_28px_rgba(255,106,23,0.45)]"
              >
                View Schedule
              </button>
              {myClub ? (
                <button
                  onClick={() => openTeamProfile(myClub.id)}
                  className="rally-btn rally-btn-ghost-light bg-white/[0.05] backdrop-blur-md"
                >
                  <UserCheck className="w-4 h-4 text-[#c8ff3d]" />
                  {myClub.name}
                </button>
              ) : (
                <button
                  onClick={() => openAuthModal()}
                  className="rally-btn rally-btn-ghost-light bg-white/[0.05] backdrop-blur-md"
                >
                  <KeyRound className="w-4 h-4 text-[#ff6a17]" />
                  Team Login
                </button>
              )}
              <button
                onClick={() => go('teams')}
                className="rally-btn rally-btn-ghost-light bg-white/[0.05] backdrop-blur-md"
              >
                Explore {teams.length} Clubs
              </button>
            </div>
          </div>

          {/* Broadcast Lower-Third Title Sponsor Bar (Concept C Hybrid) */}
          <div className="mt-9 broadcast-lower-third rounded-2xl px-4 sm:px-6 py-3.5 flex flex-col sm:flex-row items-center justify-between gap-4 shadow-[0_20px_50px_rgba(0,0,0,0.65)]">
            <div className="flex flex-col sm:flex-row items-center gap-3 text-center sm:text-left">
              <span className="px-2.5 py-1 rounded-md bg-[#ff6a17]/15 border border-[#ff6a17]/40 text-[#ff6a17] text-[10px] font-black uppercase tracking-[0.14em] shrink-0">
                Official Title Sponsor
              </span>
              <div>
                <div className="text-[15px] sm:text-[17px] font-extrabold tracking-tight text-white">
                  Ruchi Restaurant &amp; Catering <span className="text-white/40 font-normal">· Frankfurt</span>
                </div>
                <div className="text-[11px] text-slate-400">
                  Presenting Partner of Season {String(editionNo).padStart(2, '0')} Ruchi Masters T20
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3 px-4 py-2 rounded-xl bg-white shadow-lg shrink-0">
              <img
                src="/images/ruchi-sponsor.png"
                alt="Ruchi Restaurant & Catering — Official Title Sponsor"
                className="h-8 sm:h-10 w-auto object-contain"
              />
            </div>
          </div>
        </div>
      </section>

      {/* ───────────── BAND 2: DIAGONAL KINETIC LIVE TICKER BAND (CONCEPT B HYBRID) ───────────── */}
      <div className="relative py-3 overflow-hidden select-none">
        <div className="-rotate-[1.1deg] scale-[1.03] bg-[#ff6a17] text-[#07070a] py-2.5 border-y-2 border-[#07070a] shadow-[0_12px_36px_rgba(255,106,23,0.28)]">
          <div className="ticker-track">
            {[0, 1].map(dup => (
              <div key={dup} className="flex items-center shrink-0">
                {tickerItems.map((item, idx) => (
                  <span
                    key={`${dup}-${idx}`}
                    className="font-stadium text-[20px] sm:text-[24px] tracking-[0.04em] px-5 inline-flex items-center gap-5 whitespace-nowrap"
                  >
                    <span>{item}</span>
                    <span className="w-2 h-2 rounded-full bg-[#07070a]" />
                  </span>
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ───────────── BAND 3: FLOODLIGHT ASYMMETRIC BENTO GRID (SEASON TOPPERS & LEAGUE STATS) ───────────── */}
      <section className="max-w-[1320px] mx-auto px-5 sm:px-8 pt-8 sm:pt-10 pb-8">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-5">
          <div>
            <div className="inline-flex items-center gap-2 text-[11px] font-black uppercase tracking-[0.16em] text-[#c8ff3d]">
              <span className="w-1.5 h-1.5 rounded-full bg-[#c8ff3d]" />
              {latest ? `${latest.year} Roll of Honour` : '2026 Roll of Honour'}
            </div>
            <h2 className="font-stadium text-[38px] sm:text-[50px] text-white mt-1">
              Season Toppers
            </h2>
          </div>
          <button
            onClick={() => go('stats')}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white/[0.05] hover:bg-[#ff6a17] text-slate-200 hover:text-[#07070a] border border-white/12 text-xs font-bold transition-all cursor-pointer"
          >
            <span>Full Leaderboards &amp; Standings</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
          {/* LEFT BENTO HERO TILE (4 Cols, Full Height): 2026 CHAMPIONS + RUNNERS-UP */}
          {latest && (
            <button
              onClick={() => go('halloffame')}
              className="lg:col-span-4 bento-tile relative overflow-hidden p-6 flex flex-col justify-between text-left group cursor-pointer min-h-[300px]"
            >
              {/* Gold Floodlight Spotlight Glow */}
              <div
                className="pointer-events-none absolute -top-16 -right-16 w-64 h-64 rounded-full opacity-35"
                style={{ background: 'radial-gradient(circle, #e6b85c 0%, rgba(255,106,23,0.25) 45%, transparent 72%)' }}
              />
              <img
                src="/cricket-action/batter-outline.png"
                alt=""
                aria-hidden="true"
                className="pointer-events-none select-none absolute -right-4 bottom-2 h-44 w-auto object-contain opacity-15 group-hover:scale-105 transition-transform duration-500"
              />

              <div className="relative z-10 flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#e6b85c]/15 border border-[#e6b85c]/40 text-[#e6b85c] text-[10px] font-black uppercase tracking-widest">
                  <Trophy className="w-3.5 h-3.5" />
                  {latest.year} Champions
                </span>
                <span className="w-8 h-8 rounded-full bg-white/[0.08] group-hover:bg-[#ff6a17] text-white group-hover:text-[#07070a] flex items-center justify-center transition-colors">
                  <ArrowUpRight className="w-4 h-4" />
                </span>
              </div>

              <div className="relative z-10 my-5">
                <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-[#e6b85c] via-[#ff6a17] to-[#b33d00] flex items-center justify-center shadow-[0_0_32px_rgba(230,184,92,0.4)] mb-4">
                  <Trophy className="w-8 h-8 text-[#07070a]" />
                </div>
                <div className="font-stadium text-[32px] sm:text-[38px] text-white group-hover:text-[#e6b85c] transition-colors leading-[0.94]">
                  {latest.championTeamName}
                </div>
              </div>

              <div className="relative z-10 pt-3.5 border-t border-white/10 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
                    Runners-Up
                  </div>
                  <div className="text-sm font-bold text-slate-100 truncate flex items-center gap-1.5 mt-0.5">
                    <Award className="w-3.5 h-3.5 text-[#ff6a17] shrink-0" />
                    <span className="truncate">{latest.runnerUpTeamName}</span>
                  </div>
                </div>
                <span className="text-[11px] font-bold text-[#ff6a17] shrink-0">Hall of Fame</span>
              </div>
            </button>
          )}

          {/* MIDDLE COLUMN (4 Cols, 2 Stacked Bento Tiles): ORANGE CAP + PURPLE CAP */}
          <div className="lg:col-span-4 flex flex-col gap-4">
            {orangeLeader && (
              <button
                onClick={() => go('stats')}
                className="bento-tile flex-1 relative overflow-hidden p-5 flex items-center justify-between gap-3 text-left group cursor-pointer"
              >
                <div
                  className="pointer-events-none absolute -top-10 -right-10 w-40 h-40 rounded-full opacity-25"
                  style={{ background: 'radial-gradient(circle, #ff6a17 0%, transparent 72%)' }}
                />
                <img
                  src="/cricket-action/batter-lofted.png"
                  alt=""
                  aria-hidden="true"
                  className="pointer-events-none select-none absolute right-20 -bottom-2 h-24 w-auto object-contain opacity-[0.09] invert group-hover:opacity-20 transition-opacity"
                />
                <div className="relative z-10 min-w-0">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#ff6a17]/15 border border-[#ff6a17]/40 text-[#ff6a17] text-[10px] font-black uppercase tracking-widest">
                    Orange Cap · Runs
                  </span>
                  <div className="font-stadium text-[28px] sm:text-[32px] text-white truncate mt-2">
                    {orangeLeader.name}
                  </div>
                  <div className="text-xs font-medium text-slate-400 truncate mt-0.5">
                    {orangeLeader.teamName}
                  </div>
                </div>
                <div className="relative z-10 text-right shrink-0">
                  <div className="font-stadium text-[44px] sm:text-[50px] text-[#ff6a17] leading-none">
                    {orangeLeader.runsScored}
                  </div>
                  <div className="text-[10px] font-mono font-bold uppercase tracking-widest text-slate-400 mt-1">
                    Runs
                  </div>
                </div>
              </button>
            )}

            {purpleLeader && (
              <button
                onClick={() => go('stats')}
                className="bento-tile flex-1 relative overflow-hidden p-5 flex items-center justify-between gap-3 text-left group cursor-pointer"
              >
                <div
                  className="pointer-events-none absolute -top-10 -right-10 w-40 h-40 rounded-full opacity-25"
                  style={{ background: 'radial-gradient(circle, #a855f7 0%, transparent 72%)' }}
                />
                <img
                  src="/cricket-action/bowler-action.png"
                  alt=""
                  aria-hidden="true"
                  className="pointer-events-none select-none absolute right-20 -bottom-2 h-24 w-auto object-contain opacity-[0.1] invert group-hover:opacity-20 transition-opacity"
                />
                <div className="relative z-10 min-w-0">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-purple-500/15 border border-purple-400/40 text-purple-300 text-[10px] font-black uppercase tracking-widest">
                    Purple Cap · Wickets
                  </span>
                  <div className="font-stadium text-[28px] sm:text-[32px] text-white truncate mt-2">
                    {purpleLeader.name}
                  </div>
                  <div className="text-xs font-medium text-slate-400 truncate mt-0.5">
                    {purpleLeader.teamName}
                  </div>
                </div>
                <div className="relative z-10 text-right shrink-0">
                  <div className="font-stadium text-[44px] sm:text-[50px] text-purple-300 leading-none">
                    {purpleLeader.wicketsTaken}
                  </div>
                  <div className="text-[10px] font-mono font-bold uppercase tracking-widest text-slate-400 mt-1">
                    Wickets
                  </div>
                </div>
              </button>
            )}
          </div>

          {/* RIGHT COLUMN (4 Cols, 2 Stacked Bento Tiles): TOURNAMENT MVP + LEAGUE NUMBERS */}
          <div className="lg:col-span-4 flex flex-col gap-4">
            {mvpLeader && (
              <button
                onClick={() => go('stats')}
                className="bento-tile flex-1 relative overflow-hidden p-5 flex items-center justify-between gap-3 text-left group cursor-pointer"
              >
                <div
                  className="pointer-events-none absolute -top-10 -right-10 w-44 h-44 rounded-full opacity-20"
                  style={{ background: 'radial-gradient(circle, #c8ff3d 0%, transparent 72%)' }}
                />
                <div className="relative z-10 min-w-0">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#c8ff3d] text-[#07070a] text-[10px] font-black uppercase tracking-widest">
                    <Flame className="w-3 h-3" />
                    Tournament MVP
                  </span>
                  <div className="font-stadium text-[28px] sm:text-[32px] text-white truncate mt-2">
                    {mvpLeader.name}
                  </div>
                  <div className="text-xs font-medium text-slate-400 truncate mt-0.5">
                    {mvpLeader.teamName}
                  </div>
                </div>
                <div className="relative z-10 text-right shrink-0">
                  <div className="font-stadium text-[44px] sm:text-[50px] text-[#c8ff3d] leading-none">
                    {Math.round(mvpLeader.mvpPoints)}
                  </div>
                  <div className="text-[10px] font-mono font-bold uppercase tracking-widest text-slate-400 mt-1">
                    MVP Pts
                  </div>
                </div>
              </button>
            )}

            {/* League Scale Bento Tile */}
            <div className="bento-tile flex-1 p-5 flex flex-col justify-between">
              <div className="text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">
                Frankfurt T20 Championship Scale
              </div>
              <div className="grid grid-cols-3 gap-2 my-3">
                <div className="rounded-xl bg-white/[0.04] border border-white/[0.08] p-2.5 text-center">
                  <div className="font-stadium text-[32px] text-white leading-none">{teams.length}</div>
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mt-1">Clubs</div>
                </div>
                <div className="rounded-xl bg-white/[0.04] border border-white/[0.08] p-2.5 text-center">
                  <div className="font-stadium text-[32px] text-[#ff6a17] leading-none">
                    {totalPlayers ? totalPlayers : '900+'}
                  </div>
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mt-1">Players</div>
                </div>
                <div className="rounded-xl bg-white/[0.04] border border-white/[0.08] p-2.5 text-center">
                  <div className="font-stadium text-[32px] text-[#c8ff3d] leading-none">96</div>
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mt-1">Matches</div>
                </div>
              </div>
              <div className="flex items-center justify-between text-[11px] text-slate-400 pt-2 border-t border-white/10">
                <span>{tournament.rules?.oversPerInnings || 20} Overs · ICC Playing Conditions</span>
                <button
                  onClick={() => go('teams')}
                  className="font-bold text-[#ff6a17] hover:text-[#c8ff3d] transition-colors cursor-pointer"
                >
                  All Squads →
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ───────────── BAND 4: INSTAGRAM FEED & FAN PREDICTIONS ───────────── */}
      <ClubEngagementZone />

      {/* ───────────── BAND 5: MEET THE COMPETITION (DARK FLOODLIGHT 4×2 GRID) ───────────── */}
      <section className="max-w-[1320px] mx-auto px-5 sm:px-8 pb-10 sm:pb-12">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-5 border-t border-white/10 pt-8">
          <div>
            <div className="text-[11px] font-black uppercase tracking-[0.16em] text-[#ff6a17]">Club Directory</div>
            <h2 className="font-stadium text-[36px] sm:text-[48px] text-white mt-1">Meet the competition</h2>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              onClick={() => setTeamGroupFilter('all')}
              className={`h-8 px-3 rounded-full text-[12px] font-bold transition-colors cursor-pointer ${
                teamGroupFilter === 'all'
                  ? 'bg-[#ff6a17] text-[#07070a]'
                  : 'bg-white/[0.05] border border-white/12 text-slate-300 hover:border-[#ff6a17]'
              }`}
            >
              All ({teams.length})
            </button>
            {groups.map(g => (
              <button
                key={g}
                onClick={() => setTeamGroupFilter(g)}
                className={`h-8 px-3 rounded-full text-[12px] font-bold transition-colors cursor-pointer ${
                  teamGroupFilter === g
                    ? 'bg-[#ff6a17] text-[#07070a]'
                    : 'bg-white/[0.05] border border-white/12 text-slate-300 hover:border-[#ff6a17]'
                }`}
              >
                {g}
              </button>
            ))}
            <button
              onClick={() => go('teams')}
              className="ml-2 inline-flex items-center gap-1 text-[13px] font-bold text-[#c8ff3d] hover:underline cursor-pointer"
            >
              All {teams.length} clubs <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {featuredTeams.map(t => {
            const img = t.teamPhotoUrl || t.bannerUrl;
            const isChamp = latest && (t.id === latest.championTeamId || t.name === latest.championTeamName);
            const isMine = currentUser.teamId === t.id;
            return (
              <button
                key={t.id}
                onClick={() => openTeamProfile(t.id)}
                className="group text-left cursor-pointer bento-tile !rounded-2xl p-2.5 flex flex-col justify-between"
              >
                <div className="relative aspect-[16/10] rounded-xl overflow-hidden bg-[#14161f]">
                  {img ? (
                    <img
                      src={img}
                      alt={t.name}
                      style={{
                        objectPosition: `${t.teamPhotoPosX ?? 50}% ${t.teamPhotoPosY ?? 35}%`,
                      }}
                      className="w-full h-full object-cover group-hover:scale-[1.05] transition-transform duration-500"
                      onError={e => {
                        e.currentTarget.onerror = null;
                        e.currentTarget.src = FALLBACK_IMG;
                      }}
                    />
                  ) : (
                    <div
                      className="relative w-full h-full flex items-center justify-center overflow-hidden"
                      style={{
                        background: `linear-gradient(160deg, ${t.primaryColor || '#2c2727'} 0%, #07070a 85%)`,
                      }}
                    >
                      <img
                        src="/cricket-action/batter-outline.png"
                        alt=""
                        aria-hidden="true"
                        className="pointer-events-none select-none absolute -right-2 -bottom-2 h-32 w-auto object-contain opacity-20 group-hover:scale-105 transition-transform"
                      />
                      <Shield className="relative z-10 w-10 h-10 text-white/30" />
                    </div>
                  )}
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#07070a]/75 via-transparent to-transparent" />
                  {(isChamp || isMine) && (
                    <span className="absolute top-2 left-2 px-2.5 py-0.5 rounded-full bg-[#c8ff3d] text-[#07070a] text-[10px] font-black uppercase">
                      {isMine ? 'Your Club' : 'Champions'}
                    </span>
                  )}
                  <span className="absolute bottom-2 right-2 w-7 h-7 rounded-full bg-[#ff6a17] text-[#07070a] flex items-center justify-center opacity-0 translate-y-1 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-200">
                    <ArrowUpRight className="w-4 h-4" />
                  </span>
                </div>
                <div className="pt-2.5 px-1 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-[14px] sm:text-[15px] font-bold tracking-tight text-white truncate group-hover:text-[#ff6a17] transition-colors">
                      {t.name}
                    </div>
                    <div className="text-[11px] text-slate-400">
                      {t.players?.length || 0} registered players
                    </div>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* ───────────── BAND 6: ROLL OF HONOUR & GALLERY (FLOODLIGHT ARCHIVE) ───────────── */}
      {seasons.length > 0 && (
        <section className="relative overflow-hidden bg-[#0b0c12] text-[#f6f4f4] border-y border-white/10">
          <img
            src="/cricket-action/batter-outline.png"
            alt=""
            aria-hidden="true"
            className="pointer-events-none select-none absolute right-6 top-6 h-80 w-auto object-contain opacity-[0.1]"
          />
          <div className="relative z-10 max-w-[1320px] mx-auto px-5 sm:px-8 py-10 sm:py-12 space-y-8">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <div className="text-[11px] font-black uppercase tracking-[0.16em] text-[#e6b85c]">2022 – 2026 Archive</div>
                <h2 className="font-stadium text-[36px] sm:text-[48px] text-white mt-1">
                  The road to the trophy
                </h2>
              </div>
              <button
                onClick={() => go('halloffame')}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white/[0.06] hover:bg-[#ff6a17] text-white hover:text-[#07070a] border border-white/12 text-xs font-bold transition-colors cursor-pointer"
              >
                Hall of Fame &amp; Videos <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* 5-Season Strip */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 border-t border-b border-white/12">
              {seasons.map((s, i) => {
                const isLatest = s.year === latest?.year;
                return (
                  <button
                    key={s.id}
                    onClick={() => go('halloffame')}
                    className={`text-left p-4 sm:p-5 border-b lg:border-b-0 border-white/12 ${
                      i > 0 ? 'lg:border-l' : ''
                    } ${i % 2 === 1 ? 'sm:border-l' : ''} hover:bg-white/[0.04] transition-colors flex flex-col justify-between gap-4 cursor-pointer`}
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] text-slate-400">
                          Season {String(i + 1).padStart(2, '0')}
                        </span>
                        {isLatest && (
                          <span className="text-[10px] font-black uppercase tracking-wider text-[#c8ff3d]">
                            Latest
                          </span>
                        )}
                      </div>
                      <div
                        className={`font-stadium mt-1.5 text-[42px] leading-none ${
                          isLatest ? 'text-[#ff6a17]' : 'text-white'
                        }`}
                      >
                        {s.year}
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] uppercase tracking-wider text-slate-400">
                        Champion
                      </div>
                      <div className="mt-0.5 text-[15px] font-bold tracking-tight text-white leading-tight">
                        {s.championTeamName}
                      </div>
                      <div className="mt-1 text-[12px] text-slate-400 leading-snug">
                        Beat {s.runnerUpTeamName}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Uniform 4-Column Gallery Strip */}
            {gallery.length > 0 && (
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
                {gallery.map((g, i) => (
                  <button
                    key={g.url + i}
                    onClick={() => go('halloffame')}
                    className="group relative aspect-[16/10] rounded-2xl overflow-hidden bg-[#14161f] border border-white/10 text-left cursor-pointer"
                  >
                    {g.type === 'video' ? (
                      <div className="w-full h-full bg-[#13151d] p-4 flex flex-col justify-between">
                        <span className="text-[10px] font-black uppercase tracking-widest text-[#c8ff3d]">Video Highlights</span>
                        <div>
                          <span className="w-9 h-9 rounded-full bg-[#ff6a17] text-[#07070a] flex items-center justify-center group-hover:scale-110 transition-transform">
                            <Play className="w-4 h-4 fill-current translate-x-0.5" />
                          </span>
                          <div className="mt-2 text-[14px] font-bold text-white line-clamp-1">
                            {g.title}
                          </div>
                        </div>
                      </div>
                    ) : (
                      <>
                        <img
                          src={g.url}
                          alt={g.title}
                          className="absolute inset-0 w-full h-full object-cover group-hover:scale-[1.05] transition-transform duration-500"
                          onError={e => {
                            e.currentTarget.onerror = null;
                            e.currentTarget.src = FALLBACK_IMG;
                          }}
                        />
                        <div className="absolute inset-x-0 bottom-0 p-3 bg-gradient-to-t from-[#07070a]/90 to-transparent">
                          <span className="text-[12px] font-semibold text-white line-clamp-1">
                            {g.title}
                          </span>
                        </div>
                      </>
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      {/* ───────────── BAND 7: DARK FLOODLIGHT FAQ ACCORDION ───────────── */}
      <section className="max-w-[1320px] mx-auto px-5 sm:px-8 py-10 sm:py-12">
        <div className="flex items-end justify-between gap-4 mb-5">
          <div>
            <div className="text-[11px] font-black uppercase tracking-[0.16em] text-[#ff6a17]">League Info</div>
            <h2 className="font-stadium text-[36px] sm:text-[48px] text-white mt-1">Frequently asked</h2>
          </div>
          <button
            onClick={() => (myClub ? openTeamProfile(myClub.id) : openAuthModal())}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#c8ff3d] hover:underline cursor-pointer"
          >
            {myClub ? 'My Team Profile' : 'Team Login'}{' '}
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 border-t border-white/12">
          {FAQS.map((f, i) => {
            const open = openFaq === i;
            return (
              <div key={f.q} className="border-b border-white/12">
                <button
                  onClick={() => setOpenFaq(open ? null : i)}
                  className="w-full flex items-center justify-between gap-4 py-4 text-left cursor-pointer"
                >
                  <span className="text-[15px] sm:text-[16px] font-bold tracking-tight text-white">{f.q}</span>
                  <span
                    className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 transition-colors ${
                      open ? 'bg-[#ff6a17] text-[#07070a]' : 'bg-white/[0.08] text-slate-300'
                    }`}
                  >
                    {open ? <Minus className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
                  </span>
                </button>
                {open && (
                  <p className="pb-4 pr-10 text-[14px] leading-relaxed text-slate-400">{f.a}</p>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
