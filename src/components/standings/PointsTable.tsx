import React, { useState } from 'react';
import {
  HelpCircle,
  TrendingUp,
  Filter,
  X,
  Edit3,
  Crown,
  ArrowUpRight,
} from 'lucide-react';
import { useTournament } from '../../context/TournamentContext';
import { calculatePointsTable } from '../../utils/nrrCalculator';
import { PointsTableEntry } from '../../types/cricket';
import { EditStandingsModal } from './EditStandingsModal';

export const PointsTable: React.FC = () => {
  const { teams, matches, tournament, isAdmin, openTeamProfile } = useTournament();
  const [selectedGroup, setSelectedGroup] = useState<string>('all');
  const [showNrrExplainer, setShowNrrExplainer] = useState(false);
  const [editingEntry, setEditingEntry] = useState<PointsTableEntry | null>(null);
  const adminMode = isAdmin();

  const standings = calculatePointsTable(teams, matches, tournament.rules);
  const groups = Array.from(new Set(teams.map(t => t.group).filter(Boolean))).sort();

  const filteredStandings = standings.filter(entry => {
    if (selectedGroup === 'all') return true;
    return entry.group === selectedGroup;
  });

  const getTeamLogo = (teamId: string) => {
    const t = teams.find(x => x.id === teamId);
    if (t?.logo && (t.logo.startsWith('http') || t.logo.startsWith('data:'))) return t.logo;
    return null;
  };

  const getFormBadge = (form: 'W' | 'L' | 'T' | 'NR', i: number) => {
    switch (form) {
      case 'W':
        return (
          <span
            key={i}
            className="w-6 h-6 rounded-full bg-emerald-600 text-white border border-[#0b0b0f] font-black text-[10px] flex items-center justify-center"
          >
            W
          </span>
        );
      case 'L':
        return (
          <span
            key={i}
            className="w-6 h-6 rounded-full bg-rose-600 text-white border border-[#0b0b0f] font-black text-[10px] flex items-center justify-center"
          >
            L
          </span>
        );
      case 'T':
        return (
          <span
            key={i}
            className="w-6 h-6 rounded-full bg-[#ff6a17] text-[#0b0b0f] border border-[#0b0b0f] font-black text-[10px] flex items-center justify-center"
          >
            T
          </span>
        );
      case 'NR':
        return (
          <span
            key={i}
            className="w-6 h-6 rounded-full bg-[#e5dfd3] text-[#0b0b0f] border border-[#0b0b0f]/40 font-black text-[10px] flex items-center justify-center"
          >
            N
          </span>
        );
    }
  };

  return (
    <div className="space-y-6 pb-20 text-[#0b0b0f]">
      {/* Matchday Poster Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b-[3px] border-[#0b0b0f] pb-5">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#0b0b0f] text-[#f4efe6] text-[10px] font-black uppercase tracking-widest">
            <span className="w-2 h-2 rounded-full bg-[#ff6a17]" />
            <span>Season 05 · ICC NRR Rules</span>
          </div>
          <h1 className="font-stadium text-[44px] sm:text-[58px] leading-[0.86] text-[#0b0b0f]">
            TOURNAMENT STANDINGS
          </h1>
          <p className="text-xs sm:text-sm font-semibold text-[#575252] max-w-xl">
            Live points table &amp; Net Run Rate across {groups.length || 8} divisions · Top 2 from each group qualify for Knockouts.
          </p>
        </div>

        <button
          onClick={() => setShowNrrExplainer(true)}
          className="self-start lg:self-end px-4 py-2 rounded-full bg-white hover:bg-[#0b0b0f] text-[#0b0b0f] hover:text-white border-2 border-[#0b0b0f] shadow-[3px_3px_0px_#0b0b0f] text-xs font-black uppercase tracking-wider inline-flex items-center gap-1.5 transition-all cursor-pointer"
        >
          <HelpCircle className="w-4 h-4 text-[#ff6a17]" />
          <span>NRR Formula</span>
        </button>
      </div>

      {/* Group Filter Pills (Horizontal Scroll Safe on Mobile) */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
        <span className="inline-flex items-center gap-1 text-[11px] font-black uppercase tracking-wider text-[#575252] shrink-0 mr-1">
          <Filter className="w-3.5 h-3.5" />
          <span>Group:</span>
        </span>
        <button
          onClick={() => setSelectedGroup('all')}
          className={`px-3.5 py-1.5 rounded-full text-xs font-black uppercase tracking-wider border-2 border-[#0b0b0f] shrink-0 transition-all cursor-pointer ${
            selectedGroup === 'all'
              ? 'bg-[#0b0b0f] text-[#f4efe6] shadow-[2px_2px_0px_#ff6a17]'
              : 'bg-white text-[#0b0b0f] hover:bg-[#ff6a17]'
          }`}
        >
          All ({standings.length})
        </button>
        {groups.map(g => (
          <button
            key={g}
            onClick={() => setSelectedGroup(g!)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-black uppercase tracking-wider border-2 border-[#0b0b0f] shrink-0 transition-all cursor-pointer ${
              selectedGroup === g
                ? 'bg-[#ff6a17] text-[#0b0b0f] shadow-[2px_2px_0px_#0b0b0f]'
                : 'bg-white text-[#0b0b0f] hover:bg-[#0b0b0f] hover:text-white'
            }`}
          >
            {g}
          </button>
        ))}
      </div>

      {/* MOBILE CARD STACK (< md) — Zero Squinting or Tiny Columns */}
      <div className="md:hidden space-y-3">
        {filteredStandings.map((entry, idx) => {
          const isPlayoffZone = selectedGroup === 'all' ? Boolean(entry.isQualified) : idx < 2;
          const logoImg = getTeamLogo(entry.teamId);

          return (
            <div
              key={entry.teamId}
              className={`poster-card bg-white p-4 space-y-3 ${
                isPlayoffZone ? 'border-l-[6px] border-l-[#ff6a17]' : ''
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <button
                  type="button"
                  onClick={() => openTeamProfile(entry.teamId)}
                  className="flex items-center gap-3 text-left min-w-0 cursor-pointer"
                >
                  <div
                    className={`w-9 h-9 rounded-full border-2 border-[#0b0b0f] flex items-center justify-center font-stadium text-[22px] leading-none shrink-0 ${
                      idx === 0
                        ? 'bg-[#ff6a17] text-[#0b0b0f]'
                        : isPlayoffZone
                        ? 'bg-[#0b0b0f] text-white'
                        : 'bg-[#f4efe6] text-[#0b0b0f]'
                    }`}
                  >
                    {idx + 1}
                  </div>
                  {logoImg && (
                    <img
                      src={logoImg}
                      alt={entry.teamName}
                      className="w-8 h-8 rounded-lg object-contain bg-[#f4efe6] p-0.5 border border-[#0b0b0f]/20 shrink-0"
                    />
                  )}
                  <div className="min-w-0">
                    <div className="font-stadium text-[22px] leading-none text-[#0b0b0f] truncate flex items-center gap-1.5">
                      <span className="truncate">{entry.teamName}</span>
                      {idx === 0 && <Crown className="w-4 h-4 text-[#ff6a17] shrink-0" />}
                    </div>
                    <div className="flex items-center gap-1.5 mt-1">
                      {entry.group && (
                        <span className="px-2 py-0.5 rounded bg-[#f4efe6] border border-[#0b0b0f]/20 text-[9px] font-mono font-bold uppercase text-[#575252]">
                          {entry.group}
                        </span>
                      )}
                      {isPlayoffZone && (
                        <span className="px-2 py-0.5 rounded bg-emerald-600 text-white text-[9px] font-black uppercase">
                          Playoff Spot
                        </span>
                      )}
                    </div>
                  </div>
                </button>

                <div className="text-right shrink-0">
                  <div className="font-stadium text-[34px] leading-[0.82] text-[#0b0b0f]">
                    {entry.points}
                  </div>
                  <div className="text-[9px] font-black uppercase tracking-widest text-[#575252]">PTS</div>
                </div>
              </div>

              <div className="grid grid-cols-5 gap-1 pt-2.5 border-t border-[#0b0b0f]/10 text-center">
                <div>
                  <div className="text-[9px] font-bold uppercase text-[#736e6e]">P</div>
                  <div className="font-mono font-black text-xs">{entry.played}</div>
                </div>
                <div>
                  <div className="text-[9px] font-bold uppercase text-[#736e6e]">W</div>
                  <div className="font-mono font-black text-xs text-emerald-700">{entry.won}</div>
                </div>
                <div>
                  <div className="text-[9px] font-bold uppercase text-[#736e6e]">L</div>
                  <div className="font-mono font-black text-xs text-rose-600">{entry.lost}</div>
                </div>
                <div className="col-span-2">
                  <div className="text-[9px] font-bold uppercase text-[#736e6e]">NRR</div>
                  <div
                    className={`font-mono font-black text-xs ${
                      entry.nrr >= 0 ? 'text-emerald-700' : 'text-rose-600'
                    }`}
                  >
                    {entry.nrr > 0 ? `+${entry.nrr.toFixed(3)}` : entry.nrr.toFixed(3)}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#0b0b0f]/10">
                <div className="flex items-center gap-1">
                  {entry.form.length > 0 ? (
                    entry.form.map((f, i) => getFormBadge(f, i))
                  ) : (
                    <span className="text-[11px] font-mono text-[#736e6e]">No recent form</span>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  {adminMode && (
                    <button
                      onClick={() => setEditingEntry(entry)}
                      className="px-2.5 py-1 rounded-full bg-[#ff6a17] text-[#0b0b0f] text-[10px] font-black inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Edit3 className="w-3 h-3" />
                      <span>Edit</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => openTeamProfile(entry.teamId)}
                    className="text-[11px] font-black uppercase text-[#1d5bff] inline-flex items-center gap-0.5 cursor-pointer"
                  >
                    <span>Club</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* DESKTOP POSTER TABLE (>= md) */}
      <div className="hidden md:block poster-card bg-white overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left border-collapse">
            <thead className="bg-[#0b0b0f] text-[#f4efe6] uppercase tracking-wider font-mono text-[10px]">
              <tr>
                <th className="py-3.5 px-4 text-center w-14">Rank</th>
                <th className="py-3.5 px-4">Club</th>
                <th className="py-3.5 px-3 text-center">P</th>
                <th className="py-3.5 px-3 text-center">W</th>
                <th className="py-3.5 px-3 text-center">L</th>
                <th className="py-3.5 px-3 text-center">T</th>
                <th className="py-3.5 px-3 text-center">NR</th>
                <th className="py-3.5 px-4 text-center text-[#ff6a17] font-black">PTS</th>
                <th className="py-3.5 px-4 text-center">NRR</th>
                <th className="py-3.5 px-3 text-center hidden lg:table-cell">For</th>
                <th className="py-3.5 px-3 text-center hidden lg:table-cell">Against</th>
                <th className="py-3.5 px-4 text-center">Form</th>
                {adminMode && <th className="py-3.5 px-4 text-right">Admin</th>}
              </tr>
            </thead>

            <tbody className="divide-y divide-[#0b0b0f]/10 font-semibold text-[#0b0b0f]">
              {filteredStandings.map((entry, idx) => {
                const isPlayoffZone = selectedGroup === 'all' ? Boolean(entry.isQualified) : idx < 2;
                const logoImg = getTeamLogo(entry.teamId);

                return (
                  <tr
                    key={entry.teamId}
                    className={`hover:bg-[#f4efe6]/80 transition-colors ${
                      isPlayoffZone ? 'border-l-[5px] border-l-[#ff6a17]' : ''
                    }`}
                  >
                    <td className="py-3.5 px-4 text-center">
                      <span
                        className={`inline-flex items-center justify-center w-8 h-8 rounded-full font-stadium text-[20px] leading-none border-2 border-[#0b0b0f] ${
                          idx === 0
                            ? 'bg-[#ff6a17] text-[#0b0b0f]'
                            : isPlayoffZone
                            ? 'bg-[#0b0b0f] text-white'
                            : 'bg-[#f4efe6] text-[#575252]'
                        }`}
                      >
                        {idx + 1}
                      </span>
                    </td>

                    <td className="py-3.5 px-4">
                      <button
                        type="button"
                        onClick={() => openTeamProfile(entry.teamId)}
                        className="flex items-center gap-3 text-left group cursor-pointer"
                      >
                        {logoImg && (
                          <img
                            src={logoImg}
                            alt={entry.teamName}
                            className="w-8 h-8 rounded-lg object-contain bg-[#f4efe6] p-0.5 border border-[#0b0b0f]/20 shrink-0"
                          />
                        )}
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-stadium text-[22px] leading-none text-[#0b0b0f] group-hover:text-[#ff6a17] transition-colors">
                              {entry.teamName}
                            </span>
                            {idx === 0 && <Crown className="w-4 h-4 text-[#ff6a17]" />}
                            {entry.isQualified && (
                              <span className="px-1.5 py-0.5 rounded bg-emerald-600 text-white text-[9px] font-black uppercase">
                                Q
                              </span>
                            )}
                            {entry.isEliminated && (
                              <span className="px-1.5 py-0.5 rounded bg-rose-100 text-rose-700 text-[9px] font-black uppercase">
                                E
                              </span>
                            )}
                          </div>
                          {entry.group && (
                            <span className="text-[10px] font-mono text-[#736e6e]">{entry.group}</span>
                          )}
                        </div>
                      </button>
                    </td>

                    <td className="py-3.5 px-3 text-center font-mono">{entry.played}</td>
                    <td className="py-3.5 px-3 text-center font-mono font-black text-emerald-700">{entry.won}</td>
                    <td className="py-3.5 px-3 text-center font-mono font-black text-rose-600">{entry.lost}</td>
                    <td className="py-3.5 px-3 text-center font-mono text-[#736e6e]">{entry.tied}</td>
                    <td className="py-3.5 px-3 text-center font-mono text-[#736e6e]">{entry.noResult}</td>

                    <td className="py-3.5 px-4 text-center bg-[#f4efe6]/70">
                      <span className="font-stadium text-[28px] leading-none text-[#0b0b0f]">
                        {entry.points}
                      </span>
                    </td>

                    <td
                      className={`py-3.5 px-4 text-center font-mono font-black text-xs ${
                        entry.nrr >= 0 ? 'text-emerald-700' : 'text-rose-600'
                      }`}
                    >
                      {entry.nrr > 0 ? `+${entry.nrr.toFixed(3)}` : entry.nrr.toFixed(3)}
                    </td>

                    <td className="py-3.5 px-3 text-center text-[#575252] font-mono text-[11px] hidden lg:table-cell">
                      {entry.runsScored}/{entry.legalOversFaced}
                    </td>
                    <td className="py-3.5 px-3 text-center text-[#575252] font-mono text-[11px] hidden lg:table-cell">
                      {entry.runsConceded}/{entry.legalOversBowled}
                    </td>

                    <td className="py-3.5 px-4 text-center">
                      <div className="flex items-center justify-center gap-1">
                        {entry.form.length > 0 ? (
                          entry.form.map((f, i) => getFormBadge(f, i))
                        ) : (
                          <span className="text-[#9a9595]">-</span>
                        )}
                      </div>
                    </td>

                    {adminMode && (
                      <td className="py-3.5 px-4 text-right">
                        <button
                          onClick={() => setEditingEntry(entry)}
                          className="h-7 px-3 rounded-full bg-[#ff6a17] text-[#0b0b0f] hover:bg-[#0b0b0f] hover:text-white border border-[#0b0b0f] text-[11px] font-black inline-flex items-center gap-1 transition-colors cursor-pointer"
                          title="Edit Points, Wins, NRR or Group"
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

        {/* Legend Strip */}
        <div className="p-4 bg-[#f4efe6] border-t-2 border-[#0b0b0f] flex flex-wrap items-center justify-between gap-4 text-xs font-semibold text-[#575252]">
          <div className="flex flex-wrap items-center gap-4">
            <span className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-sm bg-[#ff6a17] border border-[#0b0b0f]" />
              <strong className="text-[#0b0b0f]">Top 2 per Group:</strong> Advance to Knockouts
            </span>
            <span className="flex items-center gap-1.5">
              <span className="px-1.5 py-0.5 rounded text-[9px] font-black bg-emerald-600 text-white uppercase">Q</span>
              Qualified
            </span>
          </div>
          <div>
            Tie-Breaker: <strong className="text-[#0b0b0f]">Points &gt; Wins &gt; NRR &gt; Head-to-Head</strong>
          </div>
        </div>
      </div>

      {/* NRR Explainer Dialog */}
      {showNrrExplainer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0b0b0f]/80 backdrop-blur-sm">
          <div className="poster-card bg-white max-w-lg w-full p-6 space-y-4 text-xs text-[#0b0b0f]">
            <div className="flex items-center justify-between border-b-2 border-[#0b0b0f]/15 pb-3">
              <h3 className="font-stadium text-[26px] leading-none text-[#0b0b0f] flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-[#ff6a17]" />
                <span>ICC Net Run Rate (NRR) Formula</span>
              </h3>
              <button
                onClick={() => setShowNrrExplainer(false)}
                className="w-8 h-8 rounded-full bg-[#f4efe6] hover:bg-[#0b0b0f] hover:text-white border border-[#0b0b0f] flex items-center justify-center cursor-pointer transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3">
              <div className="p-3.5 rounded-xl bg-[#0b0b0f] text-[#f4efe6] font-mono text-center font-bold text-xs">
                NRR = (Runs Scored / Overs Faced) − (Runs Conceded / Overs Bowled)
              </div>

              <ul className="list-disc pl-5 space-y-1.5 text-[#575252] text-xs font-medium">
                <li>
                  <strong className="text-[#0b0b0f]">All-Out Rule:</strong> If a team is bowled out early, overs faced count as the full {tournament.rules.oversPerInnings}.0 overs.
                </li>
                <li>
                  <strong className="text-[#0b0b0f]">Incomplete Overs:</strong> 18.2 overs is converted to 18 + (2/6) = 18.333 overs.
                </li>
                <li>
                  <strong className="text-[#0b0b0f]">No Result Matches:</strong> Abandoned matches with no result are excluded from NRR.
                </li>
              </ul>
            </div>

            <div className="flex justify-end pt-2 border-t border-[#0b0b0f]/15">
              <button
                onClick={() => setShowNrrExplainer(false)}
                className="px-5 py-2 rounded-full bg-[#0b0b0f] hover:bg-[#ff6a17] text-white hover:text-[#0b0b0f] font-black uppercase text-xs cursor-pointer transition-colors"
              >
                Got It
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Standings Modal */}
      <EditStandingsModal entry={editingEntry} onClose={() => setEditingEntry(null)} />
    </div>
  );
};
