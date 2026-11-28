import React, { useState, useMemo } from 'react';
import {
  Plus,
  Search,
  ArrowUpRight,
  Edit3,
  KeyRound,
  Camera,
  LayoutGrid,
  List,
  Shield,
  ShieldCheck,
  Trophy,
  MapPin,
  Users,
} from 'lucide-react';
import { useTournament } from '../../context/TournamentContext';
import { Team } from '../../types/cricket';
import { TeamProfilePage } from './TeamProfilePage';
import { EditTeamModal } from './EditTeamModal';

const FALLBACK_IMG =
  'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?auto=format&fit=crop&w=1000&q=80';

const FESTIVAL_CLUB_COLORS = [
  { bg: '#ff6a17', ink: '#0b0b0f' },
  { bg: '#1d5bff', ink: '#ffffff' },
  { bg: '#7c2ae8', ink: '#ffffff' },
  { bg: '#ff2e88', ink: '#ffffff' },
  { bg: '#059669', ink: '#ffffff' },
  { bg: '#dc2626', ink: '#ffffff' },
  { bg: '#d97706', ink: '#0b0b0f' },
  { bg: '#0284c7', ink: '#ffffff' },
];

const hasCustomSquadPhoto = (url?: string) =>
  Boolean(url && !url.includes('unsplash.com/photo-1540747913346'));

const getClubMonogram = (name: string) => {
  const words = name.replace(/[^a-zA-Z0-9\s]/g, '').trim().split(/\s+/).filter(Boolean);
  if (words.length >= 2) return (words[0][0] + words[1][0]).toUpperCase();
  return name.slice(0, 2).toUpperCase();
};

const getClubPalette = (id: string, idx: number) => {
  let hash = idx;
  for (let i = 0; i < id.length; i++) hash = (hash * 31 + id.charCodeAt(i)) >>> 0;
  return FESTIVAL_CLUB_COLORS[hash % FESTIVAL_CLUB_COLORS.length];
};

export const TeamList: React.FC = () => {
  const {
    teams,
    hallOfFame,
    currentUser,
    canEditTeam,
    isAdmin,
    openAuthModal,
    addTeam,
    activeTeamProfileId: selectedTeamId,
    setActiveTeamProfileId: setSelectedTeamId,
  } = useTournament();
  const [editingTeam, setEditingTeam] = useState<Team | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedGroup, setSelectedGroup] = useState<string>('all');
  const [sortMode, setSortMode] = useState<'featured' | 'az' | 'photos'>('featured');
  const [displayMode, setDisplayMode] = useState<'grid' | 'list'>('grid');
  const [quickUnlockId, setQuickUnlockId] = useState<string>(teams[0]?.id || '');
  const [showAddTeamModal, setShowAddTeamModal] = useState(false);

  // New Team Form state
  const [teamName, setTeamName] = useState('');
  const [teamCode, setTeamCode] = useState('');
  const [homeGround, setHomeGround] = useState('');
  const [captainName, setCaptainName] = useState('');
  const [primaryColor] = useState('#1d5bff');
  const [secondaryColor] = useState('#ff6a17');

  const latestChampionId = hallOfFame[0]?.championTeamId;
  const latestChampionName = hallOfFame[0]?.championTeamName;

  // Alphabetically sorted Group A -> Group H
  const groups = useMemo(() => {
    const g = Array.from(new Set(teams.map(t => t.group).filter(Boolean))) as string[];
    return g.sort((a, b) => a.localeCompare(b));
  }, [teams]);

  const myClub = useMemo(
    () => (currentUser.teamId ? teams.find(t => t.id === currentUser.teamId) : null),
    [teams, currentUser.teamId]
  );

  const photosUploadedCount = useMemo(
    () => teams.filter(t => hasCustomSquadPhoto(t.teamPhotoUrl)).length,
    [teams]
  );

  const filteredTeams = useMemo(() => {
    const list = teams.filter(t => {
      if (selectedGroup === 'with_photo' && !hasCustomSquadPhoto(t.teamPhotoUrl)) return false;
      if (selectedGroup !== 'all' && selectedGroup !== 'with_photo' && t.group !== selectedGroup) return false;
      if (!searchQuery.trim()) return true;
      const query = searchQuery.toLowerCase().trim();
      return (
        t.name.toLowerCase().includes(query) ||
        t.code.toLowerCase().includes(query) ||
        (t.homeGround && t.homeGround.toLowerCase().includes(query)) ||
        t.players.some(p => p.isCaptain && p.name.toLowerCase().includes(query)) ||
        (t.managerName && t.managerName.toLowerCase().includes(query))
      );
    });

    if (sortMode === 'az') {
      return [...list].sort((a, b) => a.name.localeCompare(b.name));
    }

    if (sortMode === 'photos') {
      return [...list].sort((a, b) => {
        const aP = hasCustomSquadPhoto(a.teamPhotoUrl) ? 1 : 0;
        const bP = hasCustomSquadPhoto(b.teamPhotoUrl) ? 1 : 0;
        if (bP !== aP) return bP - aP;
        return a.name.localeCompare(b.name);
      });
    }

    // Featured: My Club -> Defending Champion -> Clubs with Squad Photos -> A-Z
    return [...list].sort((a, b) => {
      const rank = (t: Team) => {
        if (currentUser.teamId && t.id === currentUser.teamId) return 0;
        if (t.id === latestChampionId || t.name === latestChampionName) return 1;
        if (hasCustomSquadPhoto(t.teamPhotoUrl)) return 2;
        return 3;
      };
      const diff = rank(a) - rank(b);
      return diff !== 0 ? diff : a.name.localeCompare(b.name);
    });
  }, [teams, searchQuery, selectedGroup, sortMode, currentUser.teamId, latestChampionId, latestChampionName]);

  const selectedTeam = teams.find(t => t.id === selectedTeamId) || null;

  if (selectedTeam) {
    return (
      <TeamProfilePage
        team={selectedTeam}
        onBack={() => setSelectedTeamId(null)}
        onSelectTeam={t => setSelectedTeamId(t.id)}
      />
    );
  }

  const handleCreateTeam = (e: React.FormEvent) => {
    e.preventDefault();
    if (!teamName.trim() || !teamCode.trim()) return;

    const teamId = 'team-' + Date.now();
    const newTeam: Team = {
      id: teamId,
      name: teamName,
      shortName: teamName.split(' ')[0] || teamName,
      code: teamCode.toUpperCase().slice(0, 4),
      logo: '',
      primaryColor,
      secondaryColor,
      homeGround: homeGround || 'Frankfurt Cricket Ground',
      managerName: captainName || 'Team Captain',
      teamPhotoUrl: FALLBACK_IMG,
      bannerUrl: FALLBACK_IMG,
      players: [
        {
          id: 'p-' + teamId + '-1',
          teamId,
          name: captainName || 'Team Captain',
          jerseyNumber: 1,
          role: 'pure_batter',
          battingStyle: 'Right-hand Bat',
          bowlingStyle: 'Right-arm medium',
          isCaptain: true,
          photoUrl:
            'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&h=200&q=80',
          idProofNumber: 'RUCHI-T20-' + teamCode.toUpperCase() + '-1001',
          isAuthenticated: true,
          authenticatedAt: new Date().toISOString(),
          authenticatedBy: captainName || 'Team Captain',
          matchesPlayed: 0,
          runsScored: 0,
          wicketsTaken: 0,
          highestScore: 0,
          bestBowling: '0/0',
          strikeRate: 0,
          economy: 0,
        },
      ],
    };

    addTeam(newTeam);
    setShowAddTeamModal(false);
    setTeamName('');
    setTeamCode('');
    setHomeGround('');
    setCaptainName('');
  };

  return (
    <div className="space-y-5 pb-12">
      {/* 1. Festival Lineup Hero Banner + Captain Quick Access */}
      <div className="poster-card bg-[#0b0b0f] text-[#f4efe6] p-5 sm:p-7 relative overflow-hidden">
        <div className="pointer-events-none absolute inset-0 poster-halftone-light opacity-20" />
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-md bg-[#ff6a17] text-[#0b0b0f] text-[10px] font-black uppercase tracking-[0.18em]">
                Season 05 Lineup
              </span>
              <span className="px-2.5 py-0.5 rounded-md bg-white/10 text-white text-[10px] font-bold uppercase tracking-wider">
                {teams.length} Clubs · {teams.reduce((n, t) => n + t.players.length, 0)} Players
              </span>
              {isAdmin() && (
                <span className="px-2.5 py-0.5 rounded-md bg-[#1d5bff] text-white text-[10px] font-black uppercase tracking-wider inline-flex items-center gap-1">
                  <ShieldCheck className="w-3 h-3" /> Admin Mode Active
                </span>
              )}
            </div>
            <h1 className="font-stadium text-[44px] sm:text-[60px] text-white leading-[0.88] mt-2">
              Meet the {teams.length} Clubs
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 mt-1.5 max-w-xl">
              Tap any club poster to explore their squad trading cards, match highlights, and captain info.
            </p>
          </div>

          {myClub ? (
            <div className="flex flex-wrap items-center gap-2 bg-white/10 border border-white/15 rounded-xl p-3">
              <div className="mr-2">
                <div className="text-[10px] font-black uppercase tracking-wider text-[#ff6a17]">
                  Your Club Unlocked
                </div>
                <div className="font-stadium text-[22px] text-white leading-none mt-0.5">
                  {myClub.name}
                </div>
              </div>
              <button
                onClick={() => setSelectedTeamId(myClub.id)}
                className="h-9 px-4 rounded-full bg-[#ff6a17] hover:bg-white text-[#0b0b0f] text-xs font-black uppercase tracking-wider inline-flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                <Camera className="w-3.5 h-3.5" />
                <span>Manage Squad</span>
              </button>
              <button
                onClick={() => setEditingTeam(myClub)}
                className="h-9 px-3 rounded-full bg-white/10 hover:bg-white/20 text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>Edit</span>
              </button>
            </div>
          ) : (
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 bg-white/10 border border-white/15 rounded-xl p-3">
              <div className="flex items-center gap-1.5 text-xs font-bold text-slate-200 px-1">
                <KeyRound className="w-4 h-4 text-[#ff6a17] shrink-0" />
                <span>Captain?</span>
              </div>
              <select
                value={quickUnlockId}
                onChange={e => setQuickUnlockId(e.target.value)}
                className="h-9 px-3 rounded-lg bg-[#0b0b0f] border border-white/20 text-white text-xs font-bold focus:outline-none focus:border-[#ff6a17] sm:w-52"
              >
                {teams.map(t => (
                  <option key={t.id} value={t.id} className="bg-[#0b0b0f] text-white">
                    {t.name}
                  </option>
                ))}
              </select>
              <button
                onClick={() => openAuthModal(quickUnlockId)}
                className="h-9 px-4 rounded-lg bg-[#ff6a17] hover:bg-[#ff8640] text-[#0b0b0f] text-xs font-black uppercase tracking-wider shrink-0 cursor-pointer transition-colors"
              >
                Unlock Squad
              </button>
            </div>
          )}
        </div>
      </div>

      {/* 2. Search, Sort, Division Filter & View Switcher */}
      <div className="poster-card bg-white p-4 space-y-3">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          {/* Search Input */}
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-[#575252] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="Search club name, captain, or ground..."
              className="w-full h-10 pl-10 pr-8 rounded-xl border-2 border-[#0b0b0f] bg-[#f4efe6]/60 focus:bg-white text-[13px] text-[#0b0b0f] font-bold placeholder-[#736e6e] focus:outline-none"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-black text-[#0b0b0f] cursor-pointer"
              >
                ✕
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Sort Select */}
            <select
              value={sortMode}
              onChange={e => setSortMode(e.target.value as 'featured' | 'az' | 'photos')}
              aria-label="Sort clubs"
              className="h-9 px-3 rounded-xl border-2 border-[#0b0b0f] bg-[#f4efe6] text-xs font-black text-[#0b0b0f] outline-none cursor-pointer"
            >
              <option value="featured">Sort: Featured</option>
              <option value="az">Sort: A – Z</option>
              <option value="photos">Sort: With Squad Photos</option>
            </select>

            {/* Grid vs List Toggle */}
            <div className="flex items-center bg-[#f4efe6] p-0.5 rounded-xl border-2 border-[#0b0b0f]">
              <button
                onClick={() => setDisplayMode('grid')}
                className={`h-8 px-2.5 rounded-lg text-xs font-black flex items-center gap-1 cursor-pointer ${
                  displayMode === 'grid' ? 'bg-[#0b0b0f] text-white' : 'text-[#575252]'
                }`}
              >
                <LayoutGrid className="w-3.5 h-3.5" />
                <span>Posters</span>
              </button>
              <button
                onClick={() => setDisplayMode('list')}
                className={`h-8 px-2.5 rounded-lg text-xs font-black flex items-center gap-1 cursor-pointer ${
                  displayMode === 'list' ? 'bg-[#0b0b0f] text-white' : 'text-[#575252]'
                }`}
              >
                <List className="w-3.5 h-3.5" />
                <span>Index</span>
              </button>
            </div>

            {isAdmin() && (
              <button
                onClick={() => setShowAddTeamModal(true)}
                className="h-9 px-3.5 rounded-xl bg-[#ff6a17] hover:bg-[#0b0b0f] text-[#0b0b0f] hover:text-white border-2 border-[#0b0b0f] text-xs font-black uppercase tracking-wider flex items-center gap-1 transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Club</span>
              </button>
            )}
          </div>
        </div>

        {/* Clean Sorted Filter Pills */}
        <div className="flex items-center gap-1.5 pt-2.5 border-t border-[#0b0b0f]/10 overflow-x-auto no-scrollbar">
          <button
            onClick={() => setSelectedGroup('all')}
            className={`h-8 px-3 rounded-full text-xs font-black uppercase tracking-wide border-2 border-[#0b0b0f] transition-colors shrink-0 cursor-pointer ${
              selectedGroup === 'all'
                ? 'bg-[#0b0b0f] text-[#f4efe6]'
                : 'bg-white text-[#0b0b0f] hover:bg-[#ff6a17]'
            }`}
          >
            All ({teams.length})
          </button>

          {photosUploadedCount > 0 && (
            <button
              onClick={() => setSelectedGroup('with_photo')}
              className={`h-8 px-3 rounded-full text-xs font-black uppercase tracking-wide border-2 border-[#0b0b0f] transition-colors shrink-0 cursor-pointer inline-flex items-center gap-1 ${
                selectedGroup === 'with_photo'
                  ? 'bg-[#ff6a17] text-[#0b0b0f]'
                  : 'bg-white text-[#0b0b0f] hover:bg-[#ff6a17]/20'
              }`}
            >
              <Camera className="w-3 h-3" />
              <span>Squad Photos ({photosUploadedCount})</span>
            </button>
          )}

          {groups.map(g => (
            <button
              key={g}
              onClick={() => setSelectedGroup(g)}
              className={`h-8 px-3 rounded-full text-xs font-black uppercase tracking-wide border-2 border-[#0b0b0f] transition-colors shrink-0 cursor-pointer ${
                selectedGroup === g
                  ? 'bg-[#1d5bff] text-white'
                  : 'bg-white text-[#0b0b0f] hover:bg-[#f4efe6]'
              }`}
            >
              {g}
            </button>
          ))}
        </div>
      </div>

      {/* 3. Clubs Display: Vibrant Festival Poster Grid OR Crisp Index List */}
      {filteredTeams.length === 0 ? (
        <div className="poster-card bg-white p-10 text-center space-y-2">
          <p className="font-stadium text-[28px] text-[#0b0b0f]">No clubs matched &ldquo;{searchQuery}&rdquo;</p>
          <button
            onClick={() => { setSearchQuery(''); setSelectedGroup('all'); }}
            className="px-4 py-2 rounded-full bg-[#0b0b0f] text-white text-xs font-black uppercase cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      ) : displayMode === 'grid' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {filteredTeams.map((team, idx) => {
            const captain = team.players.find(p => p.isCaptain || p.id === team.captainId);
            const hasEditPermission = canEditTeam(team.id);
            const isDefendingChamp =
              team.id === latestChampionId || team.name === latestChampionName;
            const customPhoto = hasCustomSquadPhoto(team.teamPhotoUrl) ? team.teamPhotoUrl : null;
            const palette = getClubPalette(team.id, idx);
            const monogram = getClubMonogram(team.name);

            return (
              <div
                key={team.id}
                onClick={() => setSelectedTeamId(team.id)}
                className="poster-card bg-white overflow-hidden cursor-pointer group flex flex-col justify-between"
              >
                {/* Top Visual Poster Stage: Real Uploaded Squad Photo OR Unique Vibrant Club Poster */}
                <div className="relative aspect-[16/10] overflow-hidden bg-[#0b0b0f]">
                  {customPhoto ? (
                    <>
                      <img
                        src={customPhoto}
                        alt={team.name}
                        style={{
                          objectPosition: `${team.teamPhotoPosX ?? 50}% ${team.teamPhotoPosY ?? 30}%`,
                        }}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0b0b0f]/80 via-transparent to-transparent" />
                      <span className="absolute bottom-2 left-2.5 px-2 py-0.5 rounded bg-[#0b0b0f]/85 text-[#ff6a17] text-[9px] font-black uppercase tracking-wider inline-flex items-center gap-1 border border-white/15">
                        <Camera className="w-2.5 h-2.5" /> Squad Photo
                      </span>
                    </>
                  ) : (
                    <div
                      className="relative w-full h-full p-4 flex flex-col justify-between poster-halftone overflow-hidden"
                      style={{ backgroundColor: palette.bg, color: palette.ink }}
                    >
                      {/* Giant Oversized Monogram Watermark */}
                      <span
                        className="pointer-events-none select-none absolute -right-2 -bottom-6 font-stadium text-[120px] leading-none opacity-20 group-hover:scale-105 transition-transform"
                        style={{ color: palette.ink }}
                      >
                        {monogram}
                      </span>

                      <div className="relative z-10 flex items-center justify-between">
                        <span className="w-9 h-9 rounded-xl bg-[#0b0b0f] text-white font-stadium text-[20px] flex items-center justify-center shadow-sm">
                          {monogram}
                        </span>
                      </div>

                      <div className="relative z-10 font-stadium text-[22px] leading-[0.95] line-clamp-2 pr-8">
                        {team.name}
                      </div>
                    </div>
                  )}

                  {/* Subtle Champion Badge Only (No UNLOCKED Spam!) */}
                  {isDefendingChamp && (
                    <span className="absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-full bg-[#0b0b0f] text-[#ff6a17] border border-[#ff6a17] text-[10px] font-black uppercase tracking-wider inline-flex items-center gap-1 shadow">
                      <Trophy className="w-3 h-3" /> Champions
                    </span>
                  )}

                  {/* Quick Edit Pencil (Visible cleanly on top-right for Admin/Captain) */}
                  {hasEditPermission && (
                    <button
                      type="button"
                      onClick={e => {
                        e.stopPropagation();
                        setEditingTeam(team);
                      }}
                      title="Edit Club Info"
                      className="absolute top-2.5 right-2.5 w-7 h-7 rounded-full bg-[#0b0b0f]/85 hover:bg-[#ff6a17] text-white hover:text-[#0b0b0f] border border-white/25 flex items-center justify-center shadow transition-colors cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {/* Clean Poster Card Footer */}
                <div className="p-3.5 space-y-2 bg-white border-t-2 border-[#0b0b0f] flex-1 flex flex-col justify-between">
                  <div>
                    <h3 className="font-stadium text-[23px] text-[#0b0b0f] leading-[0.95] truncate group-hover:text-[#ff6a17] transition-colors">
                      {team.name}
                    </h3>
                    <div className="mt-1.5 space-y-0.5 text-[11px] font-semibold text-[#575252]">
                      <div className="truncate">
                        Captain: <span className="text-[#0b0b0f] font-bold">{captain?.name || team.managerName || 'TBD'}</span>
                      </div>
                      <div className="truncate flex items-center gap-1 text-[#736e6e]">
                        <MapPin className="w-3 h-3 shrink-0 text-[#ff6a17]" />
                        <span className="truncate">{team.homeGround || 'Frankfurt'}</span>
                      </div>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-[#0b0b0f]/10 flex items-center justify-between text-[11px]">
                    <span className="font-mono font-black text-[#0b0b0f] inline-flex items-center gap-1">
                      <Users className="w-3.5 h-3.5 text-[#1d5bff]" />
                      {team.players.length} Players
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full bg-[#0b0b0f] group-hover:bg-[#ff6a17] text-white group-hover:text-[#0b0b0f] font-black uppercase tracking-wider inline-flex items-center gap-0.5 transition-colors">
                      <span>Open</span>
                      <ArrowUpRight className="w-3 h-3" />
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* Crisp Poster Roster Index (List View) */
        <div className="poster-card bg-white overflow-hidden divide-y-2 divide-[#0b0b0f]/10">
          {filteredTeams.map((team, idx) => {
            const captain = team.players.find(p => p.isCaptain || p.id === team.captainId);
            const hasEditPermission = canEditTeam(team.id);
            const palette = getClubPalette(team.id, idx);
            const monogram = getClubMonogram(team.name);

            return (
              <div
                key={team.id}
                onClick={() => setSelectedTeamId(team.id)}
                className="px-4 py-3 hover:bg-[#f4efe6] flex items-center justify-between gap-4 cursor-pointer transition-colors group"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className="w-10 h-10 rounded-xl border-2 border-[#0b0b0f] flex items-center justify-center font-stadium text-[19px] shrink-0"
                    style={{ backgroundColor: palette.bg, color: palette.ink }}
                  >
                    {monogram}
                  </div>
                  <div className="min-w-0">
                    <div className="font-stadium text-[22px] text-[#0b0b0f] leading-none truncate group-hover:text-[#ff6a17] transition-colors">
                      {team.name}
                    </div>
                    <div className="text-[12px] font-medium text-[#575252] truncate mt-0.5">
                      Captain: <strong className="text-[#0b0b0f]">{captain ? captain.name : team.managerName || 'TBD'}</strong> · {team.homeGround}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2.5 shrink-0">
                  <span className="text-xs font-mono font-black text-[#0b0b0f] hidden sm:inline">
                    {team.players.length} Players
                  </span>
                  {hasEditPermission && (
                    <button
                      type="button"
                      onClick={e => { e.stopPropagation(); setEditingTeam(team); }}
                      className="w-8 h-8 rounded-lg border-2 border-[#0b0b0f] bg-white hover:bg-[#ff6a17] flex items-center justify-center cursor-pointer"
                      title="Edit Club Info"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                  )}
                  <span className="h-8 px-3 rounded-full bg-[#0b0b0f] group-hover:bg-[#ff6a17] text-white group-hover:text-[#0b0b0f] text-xs font-black uppercase tracking-wider flex items-center gap-1 transition-colors">
                    <span>Squad</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Register Franchise Modal (Admin Only) */}
      {showAddTeamModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-sm">
          <div className="poster-card bg-white max-w-md w-full p-6 space-y-4 text-[#0b0b0f]">
            <div className="flex items-center justify-between border-b-2 border-[#0b0b0f]/10 pb-3">
              <h3 className="font-stadium text-[28px] leading-none flex items-center gap-2">
                <Shield className="w-5 h-5 text-[#ff6a17]" />
                <span>Register New Club</span>
              </h3>
              <button
                onClick={() => setShowAddTeamModal(false)}
                className="w-8 h-8 rounded-full bg-[#f4efe6] border-2 border-[#0b0b0f] flex items-center justify-center text-[#0b0b0f] font-black cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateTeam} className="space-y-3 text-xs">
              <div>
                <label className="block font-black uppercase tracking-wider mb-1">Club Full Name *</label>
                <input
                  type="text"
                  required
                  value={teamName}
                  onChange={e => setTeamName(e.target.value)}
                  placeholder="e.g. Frankfurt Warriors"
                  className="w-full p-2.5 rounded-xl border-2 border-[#0b0b0f] bg-[#f4efe6]/50 font-bold outline-none focus:bg-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-black uppercase tracking-wider mb-1">Team Code *</label>
                  <input
                    type="text"
                    required
                    maxLength={4}
                    value={teamCode}
                    onChange={e => setTeamCode(e.target.value)}
                    placeholder="FWX"
                    className="w-full p-2.5 rounded-xl border-2 border-[#0b0b0f] bg-[#f4efe6]/50 uppercase font-mono font-bold outline-none focus:bg-white"
                  />
                </div>

                <div>
                  <label className="block font-black uppercase tracking-wider mb-1">Captain Name</label>
                  <input
                    type="text"
                    value={captainName}
                    onChange={e => setCaptainName(e.target.value)}
                    placeholder="Captain Name"
                    className="w-full p-2.5 rounded-xl border-2 border-[#0b0b0f] bg-[#f4efe6]/50 font-bold outline-none focus:bg-white"
                  />
                </div>
              </div>

              <div>
                <label className="block font-black uppercase tracking-wider mb-1">Home Ground</label>
                <input
                  type="text"
                  value={homeGround}
                  onChange={e => setHomeGround(e.target.value)}
                  placeholder="e.g. Frankfurt Cricket Ground"
                  className="w-full p-2.5 rounded-xl border-2 border-[#0b0b0f] bg-[#f4efe6]/50 font-bold outline-none focus:bg-white"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-[#0b0b0f]/10">
                <button
                  type="button"
                  onClick={() => setShowAddTeamModal(false)}
                  className="h-9 px-4 rounded-full border-2 border-[#0b0b0f] bg-white font-black text-xs cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="h-9 px-5 rounded-full bg-[#ff6a17] hover:bg-[#0b0b0f] text-[#0b0b0f] hover:text-white border-2 border-[#0b0b0f] font-black text-xs uppercase tracking-wider cursor-pointer transition-colors"
                >
                  Create Club
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Team Modal */}
      {editingTeam && <EditTeamModal team={editingTeam} onClose={() => setEditingTeam(null)} />}
    </div>
  );
};
