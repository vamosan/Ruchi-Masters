import React, { useState } from 'react';
import {
  Plus,
  Play,
  FileText,
  Trash2,
  Shuffle,
  ArrowUpRight,
  Edit3,
  Calendar,
  MapPin,
} from 'lucide-react';
import { useTournament } from '../../context/TournamentContext';
import { Match } from '../../types/cricket';
import { ScheduleMatchModal } from './ScheduleMatchModal';
import { EditMatchModal } from './EditMatchModal';
import { DetailedScorecard } from '../scorecard/DetailedScorecard';

export const FixtureList: React.FC = () => {
  const {
    matches,
    teams,
    isAdmin,
    setActiveMatchId,
    setActiveTab,
    openTeamProfile,
    deleteMatch,
    autoGenerateRoundRobinFixtures,
  } = useTournament();

  const [activeFilter, setActiveFilter] = useState<'all' | 'live' | 'upcoming' | 'completed' | 'playoffs'>('all');
  const [showScheduleModal, setShowScheduleModal] = useState(false);
  const [editingMatch, setEditingMatch] = useState<Match | null>(null);
  const [inspectScorecardMatch, setInspectScorecardMatch] = useState<Match | null>(null);
  const adminMode = isAdmin();

  const getTeam = (id: string) => teams.find(t => t.id === id);

  const liveMatches = matches.filter(m => m.status === 'live');
  const completedMatches = matches.filter(m => m.status === 'completed');
  const upcomingMatches = matches.filter(m => m.status === 'scheduled' || m.status === 'toss');
  const playoffMatches = matches.filter(
    m =>
      m.stage === 'Quarter Final' ||
      m.stage === 'Semi Final 1' ||
      m.stage === 'Semi Final 2' ||
      m.stage === '3rd Place Playoff' ||
      m.stage === 'Grand Final'
  );

  const filteredMatches = matches.filter(m => {
    if (activeFilter === 'live') return m.status === 'live';
    if (activeFilter === 'completed') return m.status === 'completed';
    if (activeFilter === 'upcoming') return m.status === 'scheduled' || m.status === 'toss';
    if (activeFilter === 'playoffs') {
      return (
        m.stage === 'Quarter Final' ||
        m.stage === 'Semi Final 1' ||
        m.stage === 'Semi Final 2' ||
        m.stage === '3rd Place Playoff' ||
        m.stage === 'Grand Final'
      );
    }
    return true;
  });

  const filters: { id: typeof activeFilter; label: string; count: number }[] = [
    { id: 'all', label: 'All', count: matches.length },
    { id: 'live', label: 'Live', count: liveMatches.length },
    { id: 'upcoming', label: 'Upcoming', count: upcomingMatches.length },
    { id: 'completed', label: 'Completed', count: completedMatches.length },
    { id: 'playoffs', label: 'Knockouts', count: playoffMatches.length },
  ];

  return (
    <div className="space-y-6 pb-20 text-[#0b0b0f]">
      {/* Matchday Poster Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b-[3px] border-[#0b0b0f] pb-5">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#0b0b0f] text-[#f4efe6] text-[10px] font-black uppercase tracking-widest">
            <Calendar className="w-3 h-3 text-[#ff6a17]" />
            <span>Season 05 · Frankfurt Cricket Ground</span>
          </div>
          <h1 className="font-stadium text-[44px] sm:text-[58px] leading-[0.86] text-[#0b0b0f]">
            MATCHDAY SCHEDULE
          </h1>
          <p className="text-xs sm:text-sm font-semibold text-[#575252] max-w-xl">
            {matches.length} fixtures across the group stage, quarterfinals, semifinals, and the Grand Final.
          </p>
        </div>

        {adminMode && (
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => autoGenerateRoundRobinFixtures()}
              className="px-4 py-2 rounded-full bg-white hover:bg-[#0b0b0f] text-[#0b0b0f] hover:text-white border-2 border-[#0b0b0f] text-xs font-black uppercase tracking-wider inline-flex items-center gap-1.5 transition-colors cursor-pointer"
              title="Auto-generate round-robin fixtures"
            >
              <Shuffle className="w-3.5 h-3.5" />
              <span>Auto-Generate</span>
            </button>
            <button
              onClick={() => setShowScheduleModal(true)}
              className="px-4 py-2 rounded-full bg-[#ff6a17] hover:bg-[#0b0b0f] text-[#0b0b0f] hover:text-white border-2 border-[#0b0b0f] shadow-[3px_3px_0px_#0b0b0f] text-xs font-black uppercase tracking-wider inline-flex items-center gap-1.5 transition-all cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Schedule Match</span>
            </button>
          </div>
        )}
      </div>

      {/* Filter Pills (Mobile Scrollable) */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
        {filters.map(f => {
          const active = activeFilter === f.id;
          return (
            <button
              key={f.id}
              onClick={() => setActiveFilter(f.id)}
              className={`px-4 py-1.5 rounded-full text-xs font-black uppercase tracking-wider border-2 border-[#0b0b0f] shrink-0 transition-all flex items-center gap-2 cursor-pointer ${
                active
                  ? f.id === 'live'
                    ? 'bg-[#ff6a17] text-[#0b0b0f] shadow-[2px_2px_0px_#0b0b0f]'
                    : 'bg-[#0b0b0f] text-[#f4efe6] shadow-[2px_2px_0px_#ff6a17]'
                  : 'bg-white text-[#0b0b0f] hover:bg-[#ff6a17]'
              }`}
            >
              {f.id === 'live' && liveMatches.length > 0 && (
                <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse" />
              )}
              <span>{f.label}</span>
              <span className="font-mono text-[11px] opacity-70">{f.count}</span>
            </button>
          );
        })}
      </div>

      {/* Matchday Poster Ticket-Stub Cards */}
      <div className="space-y-3.5">
        {filteredMatches.length === 0 && (
          <div className="poster-card bg-white py-14 px-6 text-center space-y-2">
            <div className="font-stadium text-[32px] leading-none text-[#0b0b0f]">
              NO FIXTURES MATCH THIS FILTER
            </div>
            <p className="text-xs font-semibold text-[#575252]">
              Try switching filters above to view all scheduled and completed matches.
            </p>
          </div>
        )}

        {filteredMatches.map(match => {
          const teamA = getTeam(match.teamAId);
          const teamB = getTeam(match.teamBId);

          const teamAScore =
            match.innings1?.battingTeamId === teamA?.id
              ? match.innings1
              : match.innings2?.battingTeamId === teamA?.id
              ? match.innings2
              : undefined;

          const teamBScore =
            match.innings1?.battingTeamId === teamB?.id
              ? match.innings1
              : match.innings2?.battingTeamId === teamB?.id
              ? match.innings2
              : undefined;

          const isLive = match.status === 'live' || match.status === 'innings_break';
          const isKnockout =
            match.stage === 'Quarter Final' ||
            match.stage === 'Semi Final 1' ||
            match.stage === 'Semi Final 2' ||
            match.stage === 'Grand Final';

          const stripeColor = isLive ? '#ff6a17' : isKnockout ? '#1d5bff' : '#0b0b0f';

          return (
            <div
              key={match.id}
              className="poster-card bg-white overflow-hidden"
              style={{ borderLeftWidth: '8px', borderLeftColor: stripeColor }}
            >
              {/* Top Ticket Meta Bar */}
              <div className="px-4 sm:px-5 py-2.5 bg-[#f4efe6] border-b border-[#0b0b0f]/15 flex flex-wrap items-center justify-between gap-2 text-[11px] font-bold">
                <div className="flex flex-wrap items-center gap-2">
                  {isLive ? (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#ff6a17] text-[#0b0b0f] border border-[#0b0b0f] text-[10px] font-black uppercase tracking-wider">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#0b0b0f] animate-ping" />
                      LIVE NOW
                    </span>
                  ) : match.status === 'completed' ? (
                    <span className="px-2.5 py-0.5 rounded-full bg-[#0b0b0f] text-[#f4efe6] text-[10px] font-black uppercase tracking-wider">
                      FINAL
                    </span>
                  ) : (
                    <span className="px-2.5 py-0.5 rounded-full bg-[#1d5bff] text-white text-[10px] font-black uppercase tracking-wider">
                      UPCOMING
                    </span>
                  )}

                  <span className="font-mono text-[#0b0b0f]">
                    {match.date}
                    {match.time ? ` · ${match.time}` : ''}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2 text-[#575252]">
                  <span className="px-2 py-0.5 rounded bg-white border border-[#0b0b0f]/20 text-[10px] font-black uppercase text-[#0b0b0f]">
                    {match.stage}
                    {match.group ? ` · ${match.group}` : ''}
                  </span>
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold">
                    <MapPin className="w-3 h-3 text-[#ff6a17]" />
                    <span className="truncate max-w-[180px] sm:max-w-none">{match.venue}</span>
                  </span>
                </div>
              </div>

              {/* Main Ticket Matchup Body */}
              <div className="p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="space-y-1.5 min-w-0">
                  <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-baseline gap-1.5 sm:gap-x-3">
                    <div className="flex items-baseline gap-2">
                      <button
                        type="button"
                        onClick={() => teamA && openTeamProfile(teamA.id)}
                        className="font-stadium text-[28px] sm:text-[34px] leading-[0.9] text-[#0b0b0f] hover:text-[#ff6a17] transition-colors cursor-pointer text-left"
                      >
                        {teamA?.name || 'Team 1'}
                      </button>
                      {teamAScore && (
                        <span className="font-mono text-sm sm:text-base font-black text-[#ff6a17]">
                          {teamAScore.totalRuns}/{teamAScore.totalWickets} ({teamAScore.oversCompletedStr})
                        </span>
                      )}
                    </div>

                    <span className="inline-flex items-center justify-center self-start sm:self-center px-2 py-0.5 rounded bg-[#0b0b0f] text-[#f4efe6] font-stadium text-[14px] leading-none">
                      VS
                    </span>

                    <div className="flex items-baseline gap-2">
                      <button
                        type="button"
                        onClick={() => teamB && openTeamProfile(teamB.id)}
                        className="font-stadium text-[28px] sm:text-[34px] leading-[0.9] text-[#0b0b0f] hover:text-[#ff6a17] transition-colors cursor-pointer text-left"
                      >
                        {teamB?.name || 'Team 2'}
                      </button>
                      {teamBScore && (
                        <span className="font-mono text-sm sm:text-base font-black text-[#ff6a17]">
                          {teamBScore.totalRuns}/{teamBScore.totalWickets} ({teamBScore.oversCompletedStr})
                        </span>
                      )}
                    </div>
                  </div>

                  {match.winMargin && (
                    <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-emerald-50 border border-emerald-300 text-xs font-bold text-emerald-800">
                      {match.winMargin}
                    </div>
                  )}
                </div>

                {/* Match Actions */}
                <div className="flex flex-wrap items-center gap-2 shrink-0 pt-2 lg:pt-0 border-t lg:border-t-0 border-[#0b0b0f]/10">
                  <button
                    onClick={() => setInspectScorecardMatch(match)}
                    className="h-9 px-3.5 rounded-full border-2 border-[#0b0b0f] bg-white hover:bg-[#0b0b0f] text-[#0b0b0f] hover:text-white text-xs font-black uppercase tracking-wider inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                    title="Full Scorecard"
                  >
                    <FileText className="w-3.5 h-3.5" />
                    <span>Scorecard</span>
                  </button>

                  {(match.status === 'live' || match.status === 'scheduled' || match.status === 'toss') && (
                    <button
                      onClick={() => {
                        setActiveMatchId(match.id);
                        setActiveTab('live');
                      }}
                      className="h-9 px-4 rounded-full bg-[#ff6a17] hover:bg-[#0b0b0f] text-[#0b0b0f] hover:text-white border-2 border-[#0b0b0f] text-xs font-black uppercase tracking-wider inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                      title={match.status === 'live' ? 'Open Live Match Center' : 'Open Match Center'}
                    >
                      {match.status === 'live' ? (
                        <>
                          <Play className="w-3.5 h-3.5 fill-current" />
                          <span>Live Center</span>
                        </>
                      ) : (
                        <>
                          <span>Match Center</span>
                          <ArrowUpRight className="w-3.5 h-3.5" />
                        </>
                      )}
                    </button>
                  )}

                  {adminMode && (
                    <>
                      <button
                        onClick={() => setEditingMatch(match)}
                        className="h-9 px-3 rounded-full bg-[#0b0b0f] text-white hover:bg-[#1d5bff] text-xs font-black inline-flex items-center gap-1 transition-colors cursor-pointer"
                        title="Edit Fixture, Score & Winner"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>Edit</span>
                      </button>
                      <button
                        onClick={() => {
                          if (window.confirm(`Delete ${match.title}?`)) {
                            deleteMatch(match.id);
                          }
                        }}
                        className="w-9 h-9 rounded-full border-2 border-rose-300 bg-rose-50 text-rose-600 hover:bg-rose-600 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
                        title="Delete Match"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Schedule Match Modal */}
      <ScheduleMatchModal
        isOpen={showScheduleModal}
        onClose={() => setShowScheduleModal(false)}
      />

      {/* Edit Fixture & Match Result Modal */}
      <EditMatchModal match={editingMatch} onClose={() => setEditingMatch(null)} />

      {/* Inspect Scorecard Modal */}
      {inspectScorecardMatch && (
        <DetailedScorecard
          match={inspectScorecardMatch}
          onClose={() => setInspectScorecardMatch(null)}
        />
      )}
    </div>
  );
};
