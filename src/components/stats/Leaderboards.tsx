import React, { useState } from 'react';
import {
  Flame,
  Zap,
  Target,
  Crown,
  Edit3,
  Search,
  ArrowUpRight,
} from 'lucide-react';
import { useTournament } from '../../context/TournamentContext';
import { Player, Team } from '../../types/cricket';
import { EditPlayerStatsModal } from './EditPlayerStatsModal';

export const Leaderboards: React.FC = () => {
  const { teams, matches, isAdmin, openTeamProfile } = useTournament();
  const [activeStatTab, setActiveStatTab] = useState<'orange' | 'purple' | 'sixes' | 'mvp'>('orange');
  const [searchQuery, setSearchQuery] = useState('');
  const [editingPlayer, setEditingPlayer] = useState<{
    player: Player;
    team: Team;
    fours: number;
    sixes: number;
  } | null>(null);
  const adminMode = isAdmin();

  // Aggregated Player Statistics (merges scorecard totals & admin overrides)
  const allPlayersWithStats = teams.flatMap(team => {
    return team.players.map(player => {
      let matchRuns = 0;
      let tournamentBalls = 0;
      let matchFours = 0;
      let matchSixes = 0;
      let highestScore = player.highestScore || 0;
      let matchWickets = 0;
      let totalLegalBallsBowled = 0;
      let runsConceded = 0;

      matches.forEach(m => {
        if (['m-101', 'm-102', 'm-103'].includes(m.id)) return;
        [m.innings1, m.innings2].forEach(inn => {
          if (!inn) return;
          const bat = inn.battingScorecard.find(b => b.playerId === player.id);
          if (bat) {
            matchRuns += bat.runs || 0;
            tournamentBalls += bat.balls || 0;
            matchFours += bat.fours || 0;
            matchSixes += bat.sixes || 0;
            if (bat.runs > highestScore) highestScore = bat.runs;
          }

          const bowl = inn.bowlingScorecard.find(b => b.playerId === player.id);
          if (bowl) {
            matchWickets += bowl.wickets || 0;
            totalLegalBallsBowled += bowl.ballsLegal || 0;
            runsConceded += bowl.runsConceded || 0;
          }
        });
      });

      const tournamentRuns = Math.max(player.runsScored || 0, matchRuns);
      const tournamentWickets = Math.max(player.wicketsTaken || 0, matchWickets);
      const tournamentFours = player.fours !== undefined ? player.fours : matchFours;
      const tournamentSixes = player.sixes !== undefined ? player.sixes : matchSixes;

      const oversBowledDec = totalLegalBallsBowled / 6;
      const calcEconomy =
        player.economy && player.economy > 0
          ? player.economy
          : oversBowledDec > 0
          ? Number((runsConceded / oversBowledDec).toFixed(2))
          : 0;
      const calcStrikeRate =
        player.strikeRate && player.strikeRate > 0
          ? player.strikeRate
          : tournamentBalls > 0
          ? Number(((tournamentRuns / tournamentBalls) * 100).toFixed(1))
          : 0;
      const mvpPoints =
        player.mvpPoints !== undefined
          ? Number(player.mvpPoints.toFixed(1))
          : Math.round(tournamentRuns * 1 + tournamentFours * 1 + tournamentSixes * 2.5 + tournamentWickets * 20);

      return {
        player,
        team,
        runs: tournamentRuns,
        balls: tournamentBalls,
        fours: tournamentFours,
        sixes: tournamentSixes,
        highestScore,
        wickets: tournamentWickets,
        economy: calcEconomy,
        strikeRate: calcStrikeRate,
        mvpPoints,
      };
    });
  });

  const orangeCapList = [...allPlayersWithStats].sort((a, b) => b.runs - a.runs || b.strikeRate - a.strikeRate);
  const purpleCapList = [...allPlayersWithStats].sort((a, b) => b.wickets - a.wickets || a.economy - b.economy);
  const sixesList = [...allPlayersWithStats].sort((a, b) => b.sixes - a.sixes || b.strikeRate - a.strikeRate);
  const mvpList = [...allPlayersWithStats].sort((a, b) => b.mvpPoints - a.mvpPoints);

  const topOrange = orangeCapList[0];
  const topPurple = purpleCapList[0];
  const topSixes = sixesList[0];
  const topMvp = mvpList[0];

  const activeList = (
    activeStatTab === 'orange'
      ? orangeCapList
      : activeStatTab === 'purple'
      ? purpleCapList
      : activeStatTab === 'sixes'
      ? sixesList
      : mvpList
  ).filter(entry => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      entry.player.name.toLowerCase().includes(q) ||
      entry.team.name.toLowerCase().includes(q) ||
      entry.team.code.toLowerCase().includes(q)
    );
  });

  const getPrimaryMetric = (e: (typeof allPlayersWithStats)[number]) =>
    activeStatTab === 'orange'
      ? e.runs
      : activeStatTab === 'purple'
      ? e.wickets
      : activeStatTab === 'sixes'
      ? e.sixes
      : e.mvpPoints;

  const maxMetric = Math.max(1, ...activeList.slice(0, 20).map(getPrimaryMetric));
  const activeColor =
    activeStatTab === 'orange'
      ? '#ff6a17'
      : activeStatTab === 'purple'
      ? '#7c2ae8'
      : activeStatTab === 'sixes'
      ? '#ff2e88'
      : '#1d5bff';

  return (
    <div className="space-y-7 pb-20 text-[#0b0b0f]">
      {/* Matchday Poster Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b-[3px] border-[#0b0b0f] pb-5">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#ff6a17] text-[#0b0b0f] border border-[#0b0b0f] text-[10px] font-black uppercase tracking-widest">
            <Flame className="w-3 h-3" />
            <span>Season 05 · Official Race for the Caps</span>
          </div>
          <h1 className="font-stadium text-[44px] sm:text-[58px] leading-[0.86] text-[#0b0b0f]">
            TOURNAMENT STATS &amp; CAPS
          </h1>
          <p className="text-xs sm:text-sm font-semibold text-[#575252] max-w-xl">
            Live Orange Cap, Purple Cap, Power Hitters, and MVP rankings across all {teams.length} clubs.
          </p>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-[#575252] absolute left-3.5 top-2.5" />
          <input
            type="text"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder="Search player or club..."
            className="w-full h-10 pl-10 pr-4 rounded-full border-2 border-[#0b0b0f] bg-white text-xs font-bold text-[#0b0b0f] placeholder-[#736e6e] focus:outline-none focus:ring-2 focus:ring-[#ff6a17]"
          />
        </div>
      </div>

      {/* Top 4 Matchday Poster Cap Spotlight Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          {
            key: 'orange' as const,
            badge: 'ORANGE CAP · RUNS',
            entry: topOrange,
            val: topOrange?.runs ?? 0,
            unit: 'RUNS',
            sub: topOrange ? `SR ${topOrange.strikeRate.toFixed(0)} · HS ${topOrange.highestScore}` : 'Season Open',
            bg: '#ff6a17',
            text: '#0b0b0f',
            valColor: '#ff6a17',
            icon: <Flame className="w-4 h-4" />,
          },
          {
            key: 'purple' as const,
            badge: 'PURPLE CAP · WKTS',
            entry: topPurple,
            val: topPurple?.wickets ?? 0,
            unit: 'WKTS',
            sub: topPurple ? `ECON ${topPurple.economy.toFixed(1)} · ${topPurple.player.bestBowling || '0/0'}` : 'Season Open',
            bg: '#7c2ae8',
            text: '#ffffff',
            valColor: '#c084fc',
            icon: <Target className="w-4 h-4" />,
          },
          {
            key: 'sixes' as const,
            badge: 'MAXIMUM SIXES',
            entry: topSixes,
            val: topSixes?.sixes ?? 0,
            unit: 'SIXES',
            sub: topSixes ? `${topSixes.fours} FOURS · ${topSixes.runs} RUNS` : 'Season Open',
            bg: '#ff2e88',
            text: '#ffffff',
            valColor: '#ff2e88',
            icon: <Zap className="w-4 h-4" />,
          },
          {
            key: 'mvp' as const,
            badge: 'TOURNAMENT MVP',
            entry: topMvp,
            val: topMvp?.mvpPoints ?? 0,
            unit: 'MVP PTS',
            sub: topMvp ? `${topMvp.runs}R · ${topMvp.wickets}W` : 'Season Open',
            bg: '#1d5bff',
            text: '#ffffff',
            valColor: '#60a5fa',
            icon: <Crown className="w-4 h-4" />,
          },
        ].map(card => (
          <button
            key={card.key}
            type="button"
            onClick={() => {
              setActiveStatTab(card.key);
            }}
            className={`poster-card text-left overflow-hidden flex flex-col justify-between bg-[#0b0b0f] text-white cursor-pointer group ${
              activeStatTab === card.key ? 'ring-2 ring-[#ff6a17]' : ''
            }`}
          >
            <div
              className="px-4 py-2.5 flex items-center justify-between gap-2 border-b-2 border-[#0b0b0f]"
              style={{ backgroundColor: card.bg, color: card.text }}
            >
              <span className="text-[10px] font-black uppercase tracking-wider truncate">
                {card.badge}
              </span>
              {card.icon}
            </div>

            <div className="p-4 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="font-stadium text-[26px] leading-[0.9] text-white group-hover:text-[#ff6a17] transition-colors truncate">
                  {card.entry?.player.name || 'TBD'}
                </div>
                <div className="text-[11px] font-bold text-white/75 truncate mt-1">
                  {card.entry?.team.name || 'Club'}
                </div>
                <div className="text-[10px] font-mono text-white/55 mt-1">{card.sub}</div>
              </div>

              <div className="text-right shrink-0">
                <div
                  className="font-stadium text-[44px] leading-[0.82]"
                  style={{ color: card.valColor }}
                >
                  {card.val}
                </div>
                <div className="text-[9px] font-black uppercase tracking-widest text-white/60 mt-1">
                  {card.unit}
                </div>
              </div>
            </div>
          </button>
        ))}
      </div>

      {/* Category Switcher Pills */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
        {[
          { id: 'orange' as const, label: 'Orange Cap (Runs)', bg: '#ff6a17', text: '#0b0b0f' },
          { id: 'purple' as const, label: 'Purple Cap (Wickets)', bg: '#7c2ae8', text: '#ffffff' },
          { id: 'sixes' as const, label: 'Maximum Sixes', bg: '#ff2e88', text: '#ffffff' },
          { id: 'mvp' as const, label: 'MVP Index', bg: '#1d5bff', text: '#ffffff' },
        ].map(tab => {
          const active = activeStatTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveStatTab(tab.id)}
              style={active ? { backgroundColor: tab.bg, color: tab.text } : undefined}
              className={`px-4 py-2 rounded-full text-xs font-black uppercase tracking-wider border-2 border-[#0b0b0f] shrink-0 transition-all cursor-pointer ${
                active
                  ? 'shadow-[3px_3px_0px_#0b0b0f]'
                  : 'bg-white text-[#0b0b0f] hover:bg-[#0b0b0f] hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Poster-Framed Leaderboard Table (Responsive Scrollable) */}
      <div className="poster-card bg-white overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left border-collapse min-w-[560px]">
            <thead className="bg-[#0b0b0f] text-[#f4efe6] uppercase tracking-wider font-mono text-[10px]">
              <tr>
                <th className="py-3.5 px-4 text-center w-14">Rank</th>
                <th className="py-3.5 px-4">Player</th>
                <th className="py-3.5 px-4">Club</th>
                <th className="py-3.5 px-3 text-center">MAT</th>
                {activeStatTab === 'orange' && (
                  <>
                    <th className="py-3.5 px-3 text-right text-[#ff6a17]">RUNS</th>
                    <th className="py-3.5 px-3 text-right">HS</th>
                    <th className="py-3.5 px-3 text-right">SR</th>
                    <th className="py-3.5 px-3 text-right hidden sm:table-cell">4s/6s</th>
                  </>
                )}
                {activeStatTab === 'purple' && (
                  <>
                    <th className="py-3.5 px-3 text-right text-[#c084fc]">WKTS</th>
                    <th className="py-3.5 px-3 text-right">BEST</th>
                    <th className="py-3.5 px-3 text-right">ECON</th>
                    <th className="py-3.5 px-3 text-right hidden sm:table-cell">Style</th>
                  </>
                )}
                {activeStatTab === 'sixes' && (
                  <>
                    <th className="py-3.5 px-3 text-right text-[#ff2e88]">6s</th>
                    <th className="py-3.5 px-3 text-right">4s</th>
                    <th className="py-3.5 px-3 text-right">RUNS</th>
                    <th className="py-3.5 px-3 text-right hidden sm:table-cell">SR</th>
                  </>
                )}
                {activeStatTab === 'mvp' && (
                  <>
                    <th className="py-3.5 px-3 text-right text-[#60a5fa]">MVP</th>
                    <th className="py-3.5 px-3 text-right">RUNS</th>
                    <th className="py-3.5 px-3 text-right">WKTS</th>
                    <th className="py-3.5 px-3 text-right hidden sm:table-cell">Role</th>
                  </>
                )}
                <th className="py-3.5 px-4 w-32 hidden lg:table-cell">Race to #1</th>
                {adminMode && <th className="py-3.5 px-4 text-right">Admin</th>}
              </tr>
            </thead>

            <tbody className="divide-y divide-[#0b0b0f]/10 font-semibold text-[#0b0b0f]">
              {activeList.slice(0, 25).map((entry, idx) => {
                const metricVal = getPrimaryMetric(entry);
                const pct = Math.min(100, Math.round((metricVal / maxMetric) * 100));
                const rankBadge =
                  idx === 0
                    ? 'bg-[#ff6a17] text-[#0b0b0f]'
                    : idx === 1
                    ? 'bg-[#0b0b0f] text-white'
                    : idx === 2
                    ? 'bg-[#1d5bff] text-white'
                    : 'bg-[#f4efe6] text-[#575252]';

                return (
                  <tr
                    key={entry.player.id}
                    className="hover:bg-[#f4efe6]/80 transition-colors"
                  >
                    <td className="py-3 px-4 text-center">
                      <span
                        className={`inline-flex items-center justify-center w-8 h-8 rounded-full font-stadium text-[19px] leading-none border-2 border-[#0b0b0f] ${rankBadge}`}
                      >
                        {idx + 1}
                      </span>
                    </td>

                    <td className="py-3 px-4">
                      <button
                        type="button"
                        onClick={() => openTeamProfile(entry.team.id)}
                        className="text-left group cursor-pointer"
                      >
                        <div className="font-bold text-sm text-[#0b0b0f] group-hover:text-[#ff6a17] transition-colors flex items-center gap-1.5">
                          <span>{entry.player.name}</span>
                          {entry.player.isCaptain && (
                            <span className="px-1.5 py-0.5 rounded bg-[#ff6a17] text-[#0b0b0f] text-[9px] font-black">
                              C
                            </span>
                          )}
                        </div>
                      </button>
                    </td>

                    <td className="py-3 px-4">
                      <button
                        type="button"
                        onClick={() => openTeamProfile(entry.team.id)}
                        className="inline-flex items-center gap-1 text-xs font-bold text-[#575252] hover:text-[#1d5bff] cursor-pointer"
                      >
                        <span>{entry.team.name}</span>
                        <ArrowUpRight className="w-3 h-3 opacity-60" />
                      </button>
                    </td>

                    <td className="py-3 px-3 text-center font-mono text-[#575252]">
                      {entry.player.matchesPlayed ?? 0}
                    </td>

                    {activeStatTab === 'orange' && (
                      <>
                        <td className="py-3 px-3 text-right font-stadium text-[26px] leading-none text-[#ff6a17]">
                          {entry.runs}
                        </td>
                        <td className="py-3 px-3 text-right font-mono">{entry.highestScore}</td>
                        <td className="py-3 px-3 text-right font-mono text-[#575252]">
                          {entry.strikeRate.toFixed(1)}
                        </td>
                        <td className="py-3 px-3 text-right font-mono text-[#575252] hidden sm:table-cell">
                          {entry.fours}/{entry.sixes}
                        </td>
                      </>
                    )}

                    {activeStatTab === 'purple' && (
                      <>
                        <td className="py-3 px-3 text-right font-stadium text-[26px] leading-none text-[#7c2ae8]">
                          {entry.wickets}
                        </td>
                        <td className="py-3 px-3 text-right font-mono">{entry.player.bestBowling || '0/0'}</td>
                        <td className="py-3 px-3 text-right font-mono text-[#575252]">
                          {entry.economy.toFixed(2)}
                        </td>
                        <td className="py-3 px-3 text-right text-[#575252] hidden sm:table-cell">
                          {entry.player.bowlingStyle}
                        </td>
                      </>
                    )}

                    {activeStatTab === 'sixes' && (
                      <>
                        <td className="py-3 px-3 text-right font-stadium text-[26px] leading-none text-[#ff2e88]">
                          {entry.sixes}
                        </td>
                        <td className="py-3 px-3 text-right font-mono">{entry.fours}</td>
                        <td className="py-3 px-3 text-right font-mono text-[#575252]">{entry.runs}</td>
                        <td className="py-3 px-3 text-right font-mono text-[#575252] hidden sm:table-cell">
                          {entry.strikeRate.toFixed(1)}
                        </td>
                      </>
                    )}

                    {activeStatTab === 'mvp' && (
                      <>
                        <td className="py-3 px-3 text-right font-stadium text-[26px] leading-none text-[#1d5bff]">
                          {entry.mvpPoints}
                        </td>
                        <td className="py-3 px-3 text-right font-mono">{entry.runs}</td>
                        <td className="py-3 px-3 text-right font-mono text-[#575252]">{entry.wickets}</td>
                        <td className="py-3 px-3 text-right text-[#575252] capitalize hidden sm:table-cell">
                          {entry.player.role.replace('_', ' ')}
                        </td>
                      </>
                    )}

                    <td className="py-3 px-4 hidden lg:table-cell">
                      <div className="w-full h-2.5 rounded-full bg-[#f4efe6] border border-[#0b0b0f]/20 overflow-hidden">
                        <div
                          className="h-full rounded-full"
                          style={{
                            width: `${metricVal > 0 ? Math.max(8, pct) : 0}%`,
                            backgroundColor: activeColor,
                          }}
                        />
                      </div>
                    </td>

                    {adminMode && (
                      <td className="py-3 px-4 text-right">
                        <button
                          onClick={() =>
                            setEditingPlayer({
                              player: entry.player,
                              team: entry.team,
                              fours: entry.fours,
                              sixes: entry.sixes,
                            })
                          }
                          className="h-7 px-3 rounded-full bg-[#ff6a17] text-[#0b0b0f] hover:bg-[#0b0b0f] hover:text-white border border-[#0b0b0f] text-[11px] font-black inline-flex items-center gap-1 transition-colors cursor-pointer"
                          title="Edit Runs, Wickets, Sixes & Averages"
                        >
                          <Edit3 className="w-3 h-3" />
                          <span>Edit</span>
                        </button>
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Edit Player Stats Modal */}
      <EditPlayerStatsModal
        player={editingPlayer?.player || null}
        team={editingPlayer?.team || null}
        computedFours={editingPlayer?.fours || 0}
        computedSixes={editingPlayer?.sixes || 0}
        onClose={() => setEditingPlayer(null)}
      />
    </div>
  );
};
