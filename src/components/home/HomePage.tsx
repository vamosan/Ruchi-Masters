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
} from 'lucide-react';
import { useTournament } from '../../context/TournamentContext';
import { Team } from '../../types/cricket';
import { ClubEngagementZone } from './ClubEngagementZone';

const FALLBACK_IMG =
  'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?auto=format&fit=crop&w=1200&q=80';

const POSTER_CLUB_PALETTE = [
  '#ff6a17',
  '#1d5bff',
  '#7c2ae8',
  '#ff2e88',
  '#0d9488',
  '#e11d48',
  '#2563eb',
  '#d97706',
];

const isCustomUploadedPhoto = (url?: string) =>
  Boolean(url && !url.includes('unsplash.com/photo-1540747913346'));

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

  // Featured 8 teams (prioritize user's club, champions, and teams with real uploaded squad photos)
  const featuredTeams = useMemo(() => {
    const pool = teamGroupFilter === 'all' ? teams : teams.filter(t => t.group === teamGroupFilter);
    const myTeam = currentUser.teamId ? pool.find(t => t.id === currentUser.teamId) : undefined;
    const champ = latest ? pool.find(t => t.id === latest.championTeamId || t.name === latest.championTeamName) : undefined;
    const rest = pool.filter(t => t.id !== myTeam?.id && t.id !== champ?.id);
    const withCustomPhoto = rest.filter(t => isCustomUploadedPhoto(t.teamPhotoUrl));
    const withoutCustomPhoto = rest.filter(t => !isCustomUploadedPhoto(t.teamPhotoUrl));
    return [myTeam, champ, ...withCustomPhoto, ...withoutCustomPhoto].filter(Boolean).slice(0, 8) as Team[];
  }, [teams, latest, currentUser.teamId, teamGroupFilter]);

  // Gallery (4 uniform items)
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
    'LIVE',
    'FRANKFURT',
    `${teams.length} CLUBS`,
    '96 MATCHES',
    `${totalPlayers ? totalPlayers.toLocaleString() : '1,100+'} PLAYERS`,
    `SEASON ${String(editionNo).padStart(2, '0')}`,
    'PRESENTED BY RUCHI',
  ];

  return (
    <div className="bg-[#f4efe6] text-[#0b0b0f] overflow-x-hidden">
      {/* ───────────── BAND 1: MATCHDAY POSTER HERO (SIGNAL ORANGE HALFTONE + DIE-CUT STICKERS) ───────────── */}
      <section className="relative pt-8 sm:pt-12 pb-6 sm:pb-8">
        <div className="max-w-[1320px] mx-auto px-5 sm:px-8">
          <div className="relative rounded-2xl bg-[#ff6a17] poster-halftone border-[3px] border-[#0b0b0f] shadow-[8px_8px_0px_#0b0b0f] px-6 sm:px-10 lg:px-14 pt-8 sm:pt-12 pb-10 sm:pb-14">
            {/* Rotated Circular SEASON 05 Stamp Sticker */}
            <div className="hidden md:flex absolute -top-9 left-[48%] lg:left-[50%] -translate-x-1/2 z-20 w-24 h-24 rounded-full bg-[#f4efe6] poster-sticker -rotate-12 flex-col items-center justify-center text-center select-none">
              <span className="text-[9px] font-black uppercase tracking-[0.2em] text-[#0b0b0f]">
                SEASON
              </span>
              <span className="font-stadium text-[38px] text-[#0b0b0f] leading-none -mt-0.5">
                {String(editionNo).padStart(2, '0')}
              </span>
              <span className="text-[8px] font-black uppercase tracking-[0.18em] text-[#ff6a17]">
                FRANKFURT
              </span>
            </div>

            {/* Tilted Title Sponsor Peel Sticker (Ruchi Restaurant & Catering) */}
            <div className="sm:absolute sm:top-6 sm:right-6 lg:top-8 lg:right-8 z-20 mb-5 sm:mb-0 inline-flex sm:flex flex-col items-center gap-1.5 bg-[#0b0b0f] text-white px-4 py-2.5 rounded-xl border-2 border-[#0b0b0f] shadow-[5px_5px_0px_rgba(11,11,15,0.45)] rotate-[3deg] hover:rotate-0 transition-transform">
              <span className="text-[9px] font-black uppercase tracking-[0.18em] text-[#ff6a17]">
                Presented by Title Sponsor
              </span>
              <div className="bg-white px-3 py-1 rounded-md">
                <img
                  src="/images/ruchi-sponsor.png"
                  alt="Ruchi Restaurant & Catering"
                  className="h-7 sm:h-8 w-auto object-contain"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 items-center gap-6">
              {/* Left 7 Cols: Giant Condensed Festival Headline & CTAs */}
              <div className="lg:col-span-7 relative z-10">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#0b0b0f] text-[#f4efe6] text-[11px] font-black uppercase tracking-wider mb-4">
                  <span className="w-2 h-2 rounded-full bg-[#ff6a17] live-beacon" />
                  <span>Ruchi Masters T20 · Frankfurt Championship</span>
                </div>

                <h1 className="font-stadium text-[#0b0b0f] text-[64px] sm:text-[96px] lg:text-[118px] leading-[0.86] tracking-[-0.02em]">
                  EVERY RUN
                  <span className="block">IS A FIGHT</span>
                </h1>

                <p className="mt-4 max-w-[490px] text-[15px] sm:text-[16px] font-semibold text-[#0b0b0f]/85 leading-snug">
                  {teams.length} clubs. {totalPlayers ? totalPlayers.toLocaleString() : '1,100+'} registered players. 96 high-voltage T20 clashes — all live in Frankfurt.
                </p>

                <div className="mt-6 flex flex-wrap items-center gap-3">
                  <button
                    onClick={() => go('fixtures')}
                    className="h-11 px-6 rounded-full bg-[#0b0b0f] hover:bg-[#1d5bff] text-[#f4efe6] font-black text-[13px] uppercase tracking-wider border-2 border-[#0b0b0f] shadow-[4px_4px_0px_#f4efe6] transition-all cursor-pointer"
                  >
                    View Schedule
                  </button>
                  {myClub ? (
                    <button
                      onClick={() => openTeamProfile(myClub.id)}
                      className="h-11 px-5 rounded-full bg-[#f4efe6] hover:bg-white text-[#0b0b0f] font-black text-[13px] uppercase tracking-wider border-2 border-[#0b0b0f] shadow-[4px_4px_0px_#0b0b0f] inline-flex items-center gap-2 transition-all cursor-pointer"
                    >
                      <UserCheck className="w-4 h-4 text-[#ff6a17]" />
                      <span>{myClub.name}</span>
                    </button>
                  ) : (
                    <button
                      onClick={() => openAuthModal()}
                      className="h-11 px-5 rounded-full bg-[#f4efe6] hover:bg-white text-[#0b0b0f] font-black text-[13px] uppercase tracking-wider border-2 border-[#0b0b0f] shadow-[4px_4px_0px_#0b0b0f] inline-flex items-center gap-2 transition-all cursor-pointer"
                    >
                      <KeyRound className="w-4 h-4 text-[#ff6a17]" />
                      <span>Team Login</span>
                    </button>
                  )}
                  <button
                    onClick={() => go('teams')}
                    className="h-11 px-5 rounded-full bg-[#1d5bff] hover:bg-[#0b0b0f] text-white font-black text-[13px] uppercase tracking-wider border-2 border-[#0b0b0f] shadow-[4px_4px_0px_#0b0b0f] transition-all cursor-pointer"
                  >
                    Explore {teams.length} Clubs
                  </button>
                </div>
              </div>

              {/* Right 5 Cols: Die-Cut Batter Sticker Breaking Out of the Frame */}
              <div className="lg:col-span-5 relative hidden lg:flex items-end justify-center min-h-[300px]">
                <img
                  src="/cricket-action/batter-lofted.png"
                  alt="T20 Batter Action"
                  style={{
                    filter:
                      'drop-shadow(3px 0 0 #ffffff) drop-shadow(-3px 0 0 #ffffff) drop-shadow(0 3px 0 #ffffff) drop-shadow(0 -3px 0 #ffffff) drop-shadow(8px 8px 0 #0b0b0f)',
                  }}
                  className="pointer-events-none select-none h-[370px] w-auto object-contain -mt-20 -mb-16 translate-x-2"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ───────────── BAND 2: DIAGONAL BLACK KINETIC TICKER BAND ───────────── */}
      <div className="relative py-3 overflow-hidden select-none -mt-3 sm:-mt-5 z-20">
        <div className="-rotate-[1.8deg] scale-[1.04] bg-[#0b0b0f] text-[#f4efe6] py-3 border-y-[3px] border-[#0b0b0f] shadow-[0_8px_0_rgba(11,11,15,0.12)]">
          <div className="ticker-track">
            {[0, 1, 2].map(dup => (
              <div key={dup} className="flex items-center shrink-0">
                {tickerItems.map((item, idx) => (
                  <span
                    key={`${dup}-${idx}`}
                    className="font-stadium text-[24px] sm:text-[30px] tracking-[0.05em] px-5 inline-flex items-center gap-5 whitespace-nowrap"
                  >
                    <span>{item}</span>
                    <span className="w-2.5 h-2.5 rounded-full bg-[#ff6a17]" />
                  </span>
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ───────────── BAND 3: 5 COLLECTIBLE TRADING-CARD SEASON TOPPERS ───────────── */}
      <section className="max-w-[1320px] mx-auto px-5 sm:px-8 pt-6 sm:pt-8 pb-8">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-5">
          <div>
            <span className="inline-block px-2.5 py-0.5 rounded-md bg-[#0b0b0f] text-[#ff6a17] text-[10px] font-black uppercase tracking-[0.18em]">
              {latest ? `${latest.year} Roll of Honour` : '2026 Roll of Honour'}
            </span>
            <h2 className="font-stadium text-[40px] sm:text-[54px] text-[#0b0b0f] mt-1 leading-none">
              Season Toppers
            </h2>
          </div>
          <button
            onClick={() => go('stats')}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white hover:bg-[#0b0b0f] text-[#0b0b0f] hover:text-white border-2 border-[#0b0b0f] shadow-[3px_3px_0px_#0b0b0f] text-xs font-black uppercase tracking-wider transition-all cursor-pointer"
          >
            <span>Full Leaderboards</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 items-stretch">
          {/* Card 1: CHAMPIONS (Signal Orange) */}
          {latest && (
            <button
              onClick={() => go('halloffame')}
              className="poster-card bg-[#ff6a17] poster-halftone overflow-hidden flex flex-col justify-between text-left cursor-pointer group min-h-[210px]"
            >
              <div className="p-4 flex-1 flex flex-col justify-between relative">
                <div className="flex items-center justify-between">
                  <span className="font-stadium text-[30px] text-[#0b0b0f] leading-none">1</span>
                  <span className="w-8 h-8 rounded-full bg-[#0b0b0f] text-[#ff6a17] flex items-center justify-center">
                    <Trophy className="w-4 h-4" />
                  </span>
                </div>
                <div className="mt-4">
                  <div className="text-[10px] font-black uppercase tracking-widest text-[#0b0b0f]/75">
                    {latest.year} Trophy
                  </div>
                  <div className="font-stadium text-[36px] text-[#0b0b0f] leading-[0.88] mt-0.5">
                    CHAMPIONS
                  </div>
                </div>
              </div>
              <div className="bg-[#0b0b0f] text-[#f4efe6] px-3.5 py-2.5 flex items-center justify-between gap-2">
                <span className="font-stadium text-[17px] tracking-wide truncate group-hover:text-[#ff6a17] transition-colors">
                  {latest.championTeamName}
                </span>
                <ArrowUpRight className="w-4 h-4 text-[#ff6a17] shrink-0" />
              </div>
            </button>
          )}

          {/* Card 2: RUNNERS-UP (Electric Blue) */}
          {latest && (
            <button
              onClick={() => go('halloffame')}
              className="poster-card bg-[#1d5bff] poster-halftone-light overflow-hidden flex flex-col justify-between text-left cursor-pointer group min-h-[210px]"
            >
              <div className="p-4 flex-1 flex flex-col justify-between relative">
                <div className="flex items-center justify-between">
                  <span className="font-stadium text-[30px] text-white leading-none">2</span>
                  <span className="w-8 h-8 rounded-full bg-[#0b0b0f] text-white flex items-center justify-center">
                    <Award className="w-4 h-4 text-[#ff6a17]" />
                  </span>
                </div>
                <div className="mt-4">
                  <div className="text-[10px] font-black uppercase tracking-widest text-white/80">
                    Grand Finalists
                  </div>
                  <div className="font-stadium text-[36px] text-white leading-[0.88] mt-0.5">
                    RUNNERS-UP
                  </div>
                </div>
              </div>
              <div className="bg-[#0b0b0f] text-[#f4efe6] px-3.5 py-2.5 flex items-center justify-between gap-2">
                <span className="font-stadium text-[17px] tracking-wide truncate group-hover:text-[#ff6a17] transition-colors">
                  {latest.runnerUpTeamName}
                </span>
                <ArrowUpRight className="w-4 h-4 text-white/70 shrink-0" />
              </div>
            </button>
          )}

          {/* Card 3: ORANGE CAP (Signal Orange + Batter Graphic) */}
          {orangeLeader && (
            <button
              onClick={() => go('stats')}
              className="poster-card bg-[#ff6a17] poster-halftone overflow-hidden flex flex-col justify-between text-left cursor-pointer group min-h-[210px]"
            >
              <div className="p-4 flex-1 flex flex-col justify-between relative overflow-hidden">
                <img
                  src="/cricket-action/batter-lofted.png"
                  alt=""
                  aria-hidden="true"
                  className="pointer-events-none select-none absolute -right-2 top-1 h-28 w-auto object-contain opacity-25 group-hover:scale-105 transition-transform"
                />
                <div className="relative z-10 flex items-center justify-between">
                  <span className="font-stadium text-[30px] text-[#0b0b0f] leading-none">3</span>
                  <span className="px-2 py-0.5 rounded bg-[#0b0b0f] text-[#ff6a17] font-mono text-[11px] font-black">
                    {orangeLeader.runsScored} RUNS
                  </span>
                </div>
                <div className="relative z-10 mt-4">
                  <div className="text-[10px] font-black uppercase tracking-widest text-[#0b0b0f]/75">
                    Most Runs
                  </div>
                  <div className="font-stadium text-[36px] text-[#0b0b0f] leading-[0.88] mt-0.5">
                    ORANGE CAP
                  </div>
                </div>
              </div>
              <div className="bg-[#0b0b0f] text-[#f4efe6] px-3.5 py-2.5 flex items-center justify-between gap-2">
                <span className="font-stadium text-[17px] tracking-wide truncate group-hover:text-[#ff6a17] transition-colors">
                  {orangeLeader.name}
                </span>
                <span className="font-mono text-xs font-black text-[#ff6a17] shrink-0">
                  {orangeLeader.runsScored}
                </span>
              </div>
            </button>
          )}

          {/* Card 4: PURPLE CAP (Electric Purple + Bowler Action) */}
          {purpleLeader && (
            <button
              onClick={() => go('stats')}
              className="poster-card bg-[#7c2ae8] poster-halftone-light overflow-hidden flex flex-col justify-between text-left cursor-pointer group min-h-[210px]"
            >
              <div className="p-4 flex-1 flex flex-col justify-between relative overflow-hidden">
                <img
                  src="/cricket-action/bowler-action.png"
                  alt=""
                  aria-hidden="true"
                  className="pointer-events-none select-none absolute -right-2 top-1 h-28 w-auto object-contain opacity-30 invert group-hover:scale-105 transition-transform"
                />
                <div className="relative z-10 flex items-center justify-between">
                  <span className="font-stadium text-[30px] text-white leading-none">4</span>
                  <span className="px-2 py-0.5 rounded bg-[#0b0b0f] text-purple-300 font-mono text-[11px] font-black">
                    {purpleLeader.wicketsTaken} WKTS
                  </span>
                </div>
                <div className="relative z-10 mt-4">
                  <div className="text-[10px] font-black uppercase tracking-widest text-white/80">
                    Most Wickets
                  </div>
                  <div className="font-stadium text-[36px] text-white leading-[0.88] mt-0.5">
                    PURPLE CAP
                  </div>
                </div>
              </div>
              <div className="bg-[#0b0b0f] text-[#f4efe6] px-3.5 py-2.5 flex items-center justify-between gap-2">
                <span className="font-stadium text-[17px] tracking-wide truncate group-hover:text-purple-300 transition-colors">
                  {purpleLeader.name}
                </span>
                <span className="font-mono text-xs font-black text-purple-300 shrink-0">
                  {purpleLeader.wicketsTaken}W
                </span>
              </div>
            </button>
          )}

          {/* Card 5: TOURNAMENT MVP (Electric Blue / Hot Pink Stamp) */}
          {mvpLeader && (
            <button
              onClick={() => go('stats')}
              className="poster-card bg-[#ff2e88] poster-halftone-light overflow-hidden flex flex-col justify-between text-left cursor-pointer group min-h-[210px]"
            >
              <div className="p-4 flex-1 flex flex-col justify-between relative overflow-hidden">
                <div className="relative z-10 flex items-center justify-between">
                  <span className="font-stadium text-[30px] text-white leading-none">5</span>
                  <span className="px-2 py-0.5 rounded bg-[#0b0b0f] text-[#ff2e88] font-mono text-[11px] font-black inline-flex items-center gap-1">
                    <Flame className="w-3 h-3" />
                    {Math.round(mvpLeader.mvpPoints)} PTS
                  </span>
                </div>
                <div className="relative z-10 mt-4">
                  <div className="text-[10px] font-black uppercase tracking-widest text-white/85">
                    Player of Season
                  </div>
                  <div className="font-stadium text-[36px] text-white leading-[0.88] mt-0.5">
                    MVP
                  </div>
                </div>
              </div>
              <div className="bg-[#0b0b0f] text-[#f4efe6] px-3.5 py-2.5 flex items-center justify-between gap-2">
                <span className="font-stadium text-[17px] tracking-wide truncate group-hover:text-[#ff2e88] transition-colors">
                  {mvpLeader.name}
                </span>
                <span className="font-mono text-xs font-black text-[#ff2e88] shrink-0">
                  {Math.round(mvpLeader.mvpPoints)}
                </span>
              </div>
            </button>
          )}
        </div>
      </section>

      {/* ───────────── BAND 4: INSTAGRAM FEED & HOT-PINK/BLUE FAN POLLS ───────────── */}
      <ClubEngagementZone />

      {/* ───────────── BAND 5: MEET THE COMPETITION (FESTIVAL COLOR-BLOCKED CLUBS) ───────────── */}
      <section className="max-w-[1320px] mx-auto px-5 sm:px-8 pb-10 sm:pb-12">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-5 border-t-2 border-[#0b0b0f] pt-7">
          <div>
            <span className="inline-block px-2.5 py-0.5 rounded-md bg-[#1d5bff] text-white text-[10px] font-black uppercase tracking-[0.18em]">
              40-Club Lineup
            </span>
            <h2 className="font-stadium text-[38px] sm:text-[50px] text-[#0b0b0f] mt-1 leading-none">
              Meet the competition
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              onClick={() => setTeamGroupFilter('all')}
              className={`h-8 px-3 rounded-full text-[12px] font-black uppercase tracking-wide border-2 border-[#0b0b0f] transition-all cursor-pointer ${
                teamGroupFilter === 'all'
                  ? 'bg-[#0b0b0f] text-[#f4efe6]'
                  : 'bg-white text-[#0b0b0f] hover:bg-[#ff6a17]'
              }`}
            >
              All ({teams.length})
            </button>
            {groups.map(g => (
              <button
                key={g}
                onClick={() => setTeamGroupFilter(g)}
                className={`h-8 px-3 rounded-full text-[12px] font-black uppercase tracking-wide border-2 border-[#0b0b0f] transition-all cursor-pointer ${
                  teamGroupFilter === g
                    ? 'bg-[#0b0b0f] text-[#f4efe6]'
                    : 'bg-white text-[#0b0b0f] hover:bg-[#ff6a17]'
                }`}
              >
                {g}
              </button>
            ))}
            <button
              onClick={() => go('teams')}
              className="ml-1 h-8 px-3.5 rounded-full bg-[#ff6a17] hover:bg-[#0b0b0f] text-[#0b0b0f] hover:text-white border-2 border-[#0b0b0f] text-[12px] font-black uppercase tracking-wide inline-flex items-center gap-1 transition-colors cursor-pointer"
            >
              <span>All {teams.length} Clubs</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {featuredTeams.map((t, idx) => {
            const customImg = isCustomUploadedPhoto(t.teamPhotoUrl) ? t.teamPhotoUrl : null;
            const isChamp = latest && (t.id === latest.championTeamId || t.name === latest.championTeamName);
            const isMine = currentUser.teamId === t.id;
            const accentColor = POSTER_CLUB_PALETTE[idx % POSTER_CLUB_PALETTE.length];
            const monogram = t.name
              .split(/\s+/)
              .filter(Boolean)
              .slice(0, 2)
              .map(w => w[0])
              .join('')
              .toUpperCase();

            return (
              <button
                key={t.id}
                onClick={() => openTeamProfile(t.id)}
                className="poster-card bg-white overflow-hidden text-left cursor-pointer group flex flex-col justify-between"
              >
                <div className="relative aspect-[16/10] overflow-hidden bg-[#0b0b0f]">
                  {customImg ? (
                    <img
                      src={customImg}
                      alt={t.name}
                      style={{
                        objectPosition: `${t.teamPhotoPosX ?? 50}% ${t.teamPhotoPosY ?? 35}%`,
                      }}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                  ) : (
                    <div
                      className="relative w-full h-full flex items-end p-3.5 poster-halftone overflow-hidden"
                      style={{ backgroundColor: accentColor }}
                    >
                      <span className="pointer-events-none select-none absolute -right-2 -top-4 font-stadium text-[110px] leading-none text-[#0b0b0f]/20 group-hover:scale-105 transition-transform">
                        {monogram}
                      </span>
                      <Shield className="w-7 h-7 text-[#0b0b0f]/80 relative z-10" />
                    </div>
                  )}
                  {(isChamp || isMine) && (
                    <span className="absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-full bg-[#0b0b0f] text-[#ff6a17] border border-white/20 text-[10px] font-black uppercase tracking-wider">
                      {isMine ? 'Your Club' : 'Champions'}
                    </span>
                  )}
                </div>

                <div className="p-3.5 flex items-center justify-between gap-2 bg-white border-t-2 border-[#0b0b0f]">
                  <div className="min-w-0">
                    <div className="font-stadium text-[22px] text-[#0b0b0f] leading-none truncate group-hover:text-[#ff6a17] transition-colors">
                      {t.name}
                    </div>
                    <div className="text-[11px] font-bold text-[#575252] mt-1">
                      {t.players?.length || 0} Registered Players
                    </div>
                  </div>
                  <span className="w-8 h-8 rounded-full bg-[#0b0b0f] group-hover:bg-[#ff6a17] text-white group-hover:text-[#0b0b0f] flex items-center justify-center shrink-0 transition-colors">
                    <ArrowUpRight className="w-4 h-4" />
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* ───────────── BAND 6: ROLL OF HONOUR & GALLERY (INK BLACK POSTER ARCHIVE) ───────────── */}
      {seasons.length > 0 && (
        <section className="relative overflow-hidden bg-[#0b0b0f] text-[#f4efe6] border-y-[3px] border-[#0b0b0f]">
          <img
            src="/cricket-action/batter-outline.png"
            alt=""
            aria-hidden="true"
            className="pointer-events-none select-none absolute right-6 top-6 h-80 w-auto object-contain opacity-[0.12]"
          />
          <div className="relative z-10 max-w-[1320px] mx-auto px-5 sm:px-8 py-10 sm:py-12 space-y-8">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <span className="inline-block px-2.5 py-0.5 rounded-md bg-[#ff6a17] text-[#0b0b0f] text-[10px] font-black uppercase tracking-[0.18em]">
                  2022 – 2026 Archive
                </span>
                <h2 className="font-stadium text-[40px] sm:text-[52px] text-white mt-1 leading-none">
                  The road to the trophy
                </h2>
              </div>
              <button
                onClick={() => go('halloffame')}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#f4efe6] hover:bg-[#ff6a17] text-[#0b0b0f] text-xs font-black uppercase tracking-wider transition-colors cursor-pointer"
              >
                Hall of Fame &amp; Videos <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 border-t border-b border-white/15">
              {seasons.map((s, i) => {
                const isLatest = s.year === latest?.year;
                return (
                  <button
                    key={s.id}
                    onClick={() => go('halloffame')}
                    className={`text-left p-4 sm:p-5 border-b lg:border-b-0 border-white/15 ${
                      i > 0 ? 'lg:border-l' : ''
                    } ${i % 2 === 1 ? 'sm:border-l' : ''} hover:bg-white/[0.04] transition-colors flex flex-col justify-between gap-4 cursor-pointer`}
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-bold uppercase text-slate-400">
                          Season {String(i + 1).padStart(2, '0')}
                        </span>
                        {isLatest && (
                          <span className="px-2 py-0.5 rounded bg-[#ff6a17] text-[#0b0b0f] text-[9px] font-black uppercase">
                            Latest
                          </span>
                        )}
                      </div>
                      <div
                        className={`font-stadium mt-1.5 text-[44px] leading-none ${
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
                      <div className="mt-0.5 text-[15px] font-bold text-white leading-tight">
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

            {gallery.length > 0 && (
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
                {gallery.map((g, i) => (
                  <button
                    key={g.url + i}
                    onClick={() => go('halloffame')}
                    className="group relative aspect-[16/10] rounded-xl overflow-hidden bg-[#14161f] border-2 border-white/15 hover:border-[#ff6a17] text-left cursor-pointer transition-colors"
                  >
                    {g.type === 'video' ? (
                      <div className="w-full h-full bg-[#191b24] p-4 flex flex-col justify-between">
                        <span className="text-[10px] font-black uppercase tracking-widest text-[#ff6a17]">
                          Video Highlights
                        </span>
                        <div>
                          <span className="w-9 h-9 rounded-full bg-[#ff6a17] text-[#0b0b0f] flex items-center justify-center group-hover:scale-110 transition-transform">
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
                        <div className="absolute inset-x-0 bottom-0 p-3 bg-gradient-to-t from-[#0b0b0f]/90 to-transparent">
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

      {/* ───────────── BAND 7: FAQ ON WARM CREAM PAPER ───────────── */}
      <section className="max-w-[1320px] mx-auto px-5 sm:px-8 py-10 sm:py-12">
        <div className="flex items-end justify-between gap-4 mb-5">
          <div>
            <span className="inline-block px-2.5 py-0.5 rounded-md bg-[#0b0b0f] text-[#ff6a17] text-[10px] font-black uppercase tracking-[0.18em]">
              League Guide
            </span>
            <h2 className="font-stadium text-[38px] sm:text-[50px] text-[#0b0b0f] mt-1 leading-none">
              Frequently asked
            </h2>
          </div>
          <button
            onClick={() => (myClub ? openTeamProfile(myClub.id) : openAuthModal())}
            className="inline-flex items-center gap-1 text-xs font-black uppercase tracking-wider text-[#0b0b0f] hover:text-[#ff6a17] cursor-pointer"
          >
            {myClub ? 'My Team Profile' : 'Team Login'}{' '}
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 border-t-2 border-[#0b0b0f]">
          {FAQS.map((f, i) => {
            const open = openFaq === i;
            return (
              <div key={f.q} className="border-b border-[#0b0b0f]/20">
                <button
                  onClick={() => setOpenFaq(open ? null : i)}
                  className="w-full flex items-center justify-between gap-4 py-4 text-left cursor-pointer"
                >
                  <span className="text-[15px] sm:text-[16px] font-extrabold tracking-tight text-[#0b0b0f]">
                    {f.q}
                  </span>
                  <span
                    className={`w-7 h-7 rounded-full border-2 border-[#0b0b0f] flex items-center justify-center shrink-0 transition-colors ${
                      open ? 'bg-[#ff6a17] text-[#0b0b0f]' : 'bg-white text-[#0b0b0f]'
                    }`}
                  >
                    {open ? <Minus className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
                  </span>
                </button>
                {open && (
                  <p className="pb-4 pr-10 text-[14px] font-medium leading-relaxed text-[#3e3939]">
                    {f.a}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
