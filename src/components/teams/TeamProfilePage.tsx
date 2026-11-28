import React, { useState, useRef, useMemo, useEffect } from 'react';
import { 
  ArrowLeft,
  Edit3, 
  Plus, 
  Shield, 
  MapPin, 
  Mail, 
  Camera, 
  CheckCircle2,
  Calendar, 
  Search, 
  ChevronLeft,
  ChevronRight, 
  Users, 
  Upload,
  Info,
  Layers,
  Crown,
  Lock,
  KeyRound,
  ShieldCheck,
  Trash2,
  Trophy,
  LayoutGrid,
  GalleryHorizontalEnd,
  Move,
  RotateCcw,
  Check,
  Maximize2,
  X,
  Video,
  ExternalLink
} from 'lucide-react';
import { Team, Player, PlayerRole, BattingStyle, BowlingStyle, TeamSocialPost } from '../../types/cricket';
import { useTournament } from '../../context/TournamentContext';
import { processPlayerPhoto, processBannerPhoto } from '../../utils/imageUtils';
import { detectSocialPlatform, parseYouTubeUrl, parseInstagramUrl, normalizeExternalUrl } from '../../utils/socialMedia';
import { EditTeamModal } from './EditTeamModal';
import { HoloTiltCard } from '../common/HoloTiltCard';
import { PlayerCertificateModal } from './PlayerCertificateModal';
import { PlayerDetailModal } from './PlayerDetailModal';

interface Props {
  team: Team;
  onBack: () => void;
  onSelectTeam: (team: Team) => void;
}

export const TeamProfilePage: React.FC<Props> = ({ team, onBack, onSelectTeam }) => {
  const { 
    teams, 
    matches, 
    hallOfFame,
    currentUser, 
    canEditTeam, 
    openAuthModal,
    updateTeam,
    addPlayer, 
    updatePlayer, 
    deletePlayer, 
    setActiveMatchId, 
    setActiveTab 
  } = useTournament();

  const isAuthorized = canEditTeam(team.id);
  const carouselRef = useRef<HTMLDivElement | null>(null);

  const [activeTabKey, setActiveTabKey] = useState<'squad' | 'overview' | 'matches' | 'media'>('squad');
  const [squadLayout, setSquadLayout] = useState<'carousel' | 'grid'>('carousel');
  const [showEditModal, setShowEditModal] = useState(false);
  const [showAddPlayer, setShowAddPlayer] = useState(false);
  const [editingPlayer, setEditingPlayer] = useState<Player | null>(null);
  const [authPlayerModal, setAuthPlayerModal] = useState<Player | null>(null);
  const [selectedCertPlayer, setSelectedCertPlayer] = useState<Player | null>(null);
  const [enlargedPlayer, setEnlargedPlayer] = useState<Player | null>(null);

  // Squad Photo Reposition & Fit State
  const [isAdjustingPhoto, setIsAdjustingPhoto] = useState(false);
  const [socialPostUrl, setSocialPostUrl] = useState('');
  const [socialPostTitle, setSocialPostTitle] = useState('');
  const [socialPostError, setSocialPostError] = useState('');
  const [photoPosX, setPhotoPosX] = useState<number>(team.teamPhotoPosX ?? 50);
  const [photoPosY, setPhotoPosY] = useState<number>(team.teamPhotoPosY ?? 35);
  const [photoZoom, setPhotoZoom] = useState<number>(team.teamPhotoZoom ?? 1);
  const [photoFit, setPhotoFit] = useState<'cover' | 'contain'>(team.teamPhotoFit || 'cover');
  const photoBoxRef = useRef<HTMLDivElement | null>(null);
  const dragRef = useRef<{ startX: number; startY: number; origX: number; origY: number } | null>(null);

  useEffect(() => {
    setIsAdjustingPhoto(false);
    setPhotoPosX(team.teamPhotoPosX ?? 50);
    setPhotoPosY(team.teamPhotoPosY ?? 35);
    setPhotoZoom(team.teamPhotoZoom ?? 1);
    setPhotoFit(team.teamPhotoFit || 'cover');
  }, [team.id, team.teamPhotoPosX, team.teamPhotoPosY, team.teamPhotoZoom, team.teamPhotoFit]);

  // Search & Filters for squad
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<string>('all');
  const [authFilter, setAuthFilter] = useState<'all' | 'verified' | 'pending'>('all');

  // Player Form State
  const [playerName, setPlayerName] = useState('');
  const [jerseyNum, setJerseyNum] = useState(10);
  const [role, setRole] = useState<PlayerRole>('pure_batter');
  const [battingStyle, setBattingStyle] = useState<BattingStyle>('Right-hand Bat');
  const [bowlingStyle, setBowlingStyle] = useState<BowlingStyle>('Right-arm fast');
  const [isCaptain, setIsCaptain] = useState(false);
  const [isViceCaptain, setIsViceCaptain] = useState(false);
  const [isWK, setIsWK] = useState(false);
  const [playerFormPhoto, setPlayerFormPhoto] = useState<string>('');

  // Authentication State
  const [uploadedPhoto, setUploadedPhoto] = useState<string>('');
  const [idProofNum, setIdProofNum] = useState('');

  const captain = team.players.find(p => p.isCaptain || p.id === team.captainId);
  const viceCaptain = team.players.find(p => p.isViceCaptain || p.id === team.viceCaptainId);
  const [captainSignName, setCaptainSignName] = useState(captain?.name || team.managerName || 'Team Captain');

  // Trophy Cabinet honors (custom club overrides + Hall of Fame records)
  const { trophySummary, hasTrophies } = useMemo(() => {
    if (team.trophyCabinet && team.trophyCabinet.trim()) {
      return { trophySummary: team.trophyCabinet.trim(), hasTrophies: true };
    }
    const normalizedName = team.name.trim().toLowerCase();
    const titlesWon = hallOfFame.filter(
      h => h.championTeamId === team.id || h.championTeamName.trim().toLowerCase() === normalizedName
    );
    const runnerUps = hallOfFame.filter(
      h => h.runnerUpTeamName && h.runnerUpTeamName.trim().toLowerCase() === normalizedName
    );

    const badges: string[] = [];
    if (titlesWon.length > 0) {
      badges.push(
        titlesWon.length === 1
          ? `${titlesWon[0].year} Champions`
          : `${titlesWon.length}× Champions (${titlesWon.map(t => t.year).join(', ')})`
      );
    }
    if (runnerUps.length > 0) {
      badges.push(`Runner-Up (${runnerUps.map(r => r.year).join(', ')})`);
    }
    return {
      trophySummary: badges.length > 0 ? badges.join(' · ') : '0 Titles',
      hasTrophies: badges.length > 0,
    };
  }, [team.id, team.name, team.trophyCabinet, hallOfFame]);

  // Filter matches involving this club
  const teamMatches = matches.filter(m => m.teamAId === team.id || m.teamBId === team.id);
  const verifiedCount = team.players.filter(p => p.isAuthenticated).length;
  const hasImageCrest = Boolean(team.logo && (team.logo.startsWith('http') || team.logo.startsWith('data:')));

  const scrollCarousel = (dir: 'prev' | 'next') => {
    const el = carouselRef.current;
    if (!el) return;
    const step = Math.max(320, Math.round(el.clientWidth * 0.72));
    el.scrollBy({ left: dir === 'next' ? step : -step, behavior: 'smooth' });
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files && e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setUploadedPhoto(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleConfirmAuthentication = (e: React.FormEvent) => {
    e.preventDefault();
    if (!authPlayerModal || !isAuthorized) return;

    updatePlayer(team.id, {
      ...authPlayerModal,
      photoUrl: uploadedPhoto || authPlayerModal.photoUrl,
      idProofNumber: idProofNum || authPlayerModal.idProofNumber || ('RUCHI-' + team.code + '-' + Date.now().toString().slice(-4)),
      isAuthenticated: true,
      authenticatedAt: new Date().toISOString(),
      authenticatedBy: captainSignName || captain?.name || 'Captain'
    });

    setAuthPlayerModal(null);
    setUploadedPhoto('');
    setIdProofNum('');
  };



  const handleDirectTeamPhoto = async (file: File) => {
    try {
      const base64 = await processBannerPhoto(file);
      updateTeam({
        ...team,
        teamPhotoUrl: base64,
        teamPhotoPosX: 50,
        teamPhotoPosY: 25,
        teamPhotoZoom: 1,
        teamPhotoFit: 'cover'
      });
      setPhotoPosX(50);
      setPhotoPosY(25);
      setPhotoZoom(1);
      setPhotoFit('cover');
      setIsAdjustingPhoto(true);
    } catch (err) {
      console.error(err);
      alert('Could not upload team photo');
    }
  };

  const handleSavePhotoFrame = () => {
    updateTeam({
      ...team,
      teamPhotoPosX: Math.round(photoPosX),
      teamPhotoPosY: Math.round(photoPosY),
      teamPhotoZoom: Number(photoZoom.toFixed(2)),
      teamPhotoFit: photoFit,
    });
    setIsAdjustingPhoto(false);
  };

  const handleCancelPhotoFrame = () => {
    setPhotoPosX(team.teamPhotoPosX ?? 50);
    setPhotoPosY(team.teamPhotoPosY ?? 35);
    setPhotoZoom(team.teamPhotoZoom ?? 1);
    setPhotoFit(team.teamPhotoFit || 'cover');
    setIsAdjustingPhoto(false);
  };

  const handleAddTeamSocialPost = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAuthorized) {
      openAuthModal(team.id);
      return;
    }
    const cleanUrl = normalizeExternalUrl(socialPostUrl);
    const yt = parseYouTubeUrl(cleanUrl);
    const ig = parseInstagramUrl(cleanUrl);
    if (!yt && !ig) {
      setSocialPostError('Paste a valid YouTube video/Shorts URL or Instagram post/Reel URL (e.g. youtube.com/watch?v=... or instagram.com/reel/...).');
      return;
    }
    const newPost: TeamSocialPost = {
      id: `tsp-${Date.now()}`,
      platform: yt ? 'youtube' : detectSocialPlatform(cleanUrl),
      url: cleanUrl,
      title: socialPostTitle.trim() || (yt ? `${team.name} Video Highlight` : `${team.name} Instagram Moment`),
      addedAt: new Date().toISOString().slice(0, 10),
    };
    updateTeam({
      ...team,
      socialFeed: [newPost, ...(team.socialFeed || [])],
    });
    setSocialPostUrl('');
    setSocialPostTitle('');
    setSocialPostError('');
  };

  const handleRemoveTeamSocialPost = (postId: string) => {
    if (!isAuthorized) return;
    updateTeam({
      ...team,
      socialFeed: (team.socialFeed || []).filter(item => item.id !== postId),
    });
  };

  const handlePhotoPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isAdjustingPhoto) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      origX: photoPosX,
      origY: photoPosY,
    };
  };

  const handlePhotoPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isAdjustingPhoto || !dragRef.current || !photoBoxRef.current) return;
    const rect = photoBoxRef.current.getBoundingClientRect();
    const dx = ((e.clientX - dragRef.current.startX) / Math.max(1, rect.width)) * 100;
    const dy = ((e.clientY - dragRef.current.startY) / Math.max(1, rect.height)) * 100;
    // Dragging image right brings left edge into view (lower X%); dragging down brings top edge down (lower Y%)
    setPhotoPosX(Math.max(0, Math.min(100, dragRef.current.origX - dx * 1.4)));
    setPhotoPosY(Math.max(0, Math.min(100, dragRef.current.origY - dy * 1.4)));
  };

  const handlePhotoPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragRef.current) {
      dragRef.current = null;
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    }
  };

  const handleDirectPlayerPhoto = async (player: Player, file: File) => {
    try {
      const base64 = await processPlayerPhoto(file);
      updatePlayer(team.id, {
        ...player,
        photoUrl: base64,
        isAuthenticated: true,
        authenticatedAt: new Date().toISOString(),
        authenticatedBy: captain?.name || team.managerName || 'Team Captain'
      });
    } catch (err) {
      console.error('Failed to process player photo', err);
      alert('Could not upload image. Please choose another JPG/PNG image.');
    }
  };

  const handleSavePlayer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!playerName.trim() || !isAuthorized) return;

    if (editingPlayer) {
      updatePlayer(team.id, {
        ...editingPlayer,
        name: playerName,
        jerseyNumber: jerseyNum,
        role,
        battingStyle,
        bowlingStyle,
        isCaptain,
        isViceCaptain,
        isWicketKeeper: isWK,
        photoUrl: playerFormPhoto || editingPlayer.photoUrl,
        isAuthenticated: true
      });
      setEditingPlayer(null);
    } else {
      const newP: Player = {
        id: 'p-' + team.id + '-' + Date.now(),
        teamId: team.id,
        name: playerName,
        jerseyNumber: jerseyNum,
        role,
        battingStyle,
        bowlingStyle,
        isCaptain,
        isViceCaptain,
        isWicketKeeper: isWK,
        photoUrl: playerFormPhoto || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&h=200&q=80',
        idProofNumber: 'RUCHI-T20-' + team.code + '-' + (Math.floor(Math.random() * 9000) + 1000),
        isAuthenticated: false,
        matchesPlayed: 0,
        runsScored: 0,
        wicketsTaken: 0,
        highestScore: 0,
        bestBowling: '0/0',
        strikeRate: 0,
        economy: 0
      };
      addPlayer(team.id, newP);
    }

    setPlayerName('');
    setJerseyNum(Math.floor(Math.random() * 99) + 1);
    setIsCaptain(false);
    setIsViceCaptain(false);
    setIsWK(false);
    setShowAddPlayer(false);
    setPlayerFormPhoto('');
  };

  const startEditPlayer = (p: Player) => {
    if (!isAuthorized) {
      openAuthModal(team.id);
      return;
    }
    setEditingPlayer(p);
    setPlayerName(p.name);
    setPlayerFormPhoto(p.photoUrl || '');
    setJerseyNum(p.jerseyNumber);
    setRole(p.role);
    setBattingStyle(p.battingStyle);
    setBowlingStyle(p.bowlingStyle);
    setIsCaptain(p.isCaptain || false);
    setIsViceCaptain(p.isViceCaptain || false);
    setIsWK(p.isWicketKeeper || false);
    setShowAddPlayer(true);
  };

  const getRoleLabel = (r: PlayerRole) => {
    switch (r) {
      case 'pure_batter': return 'Pure Batter';
      case 'wk_batter': return 'Wicketkeeper Batter';
      case 'pace_allrounder': return 'Pace All-Rounder';
      case 'spin_allrounder': return 'Spin All-Rounder';
      case 'fast_bowler': return 'Fast Bowler';
      case 'spin_bowler': return 'Spin Bowler';
      default: return 'Cricketer';
    }
  };

  const getRoleShortLabel = (r: PlayerRole) => {
    switch (r) {
      case 'pure_batter': return 'BAT';
      case 'wk_batter': return 'WK';
      case 'pace_allrounder':
      case 'spin_allrounder': return 'ALL-R';
      case 'fast_bowler':
      case 'spin_bowler': return 'BOWL';
      default: return 'PRO';
    }
  };

  const filteredPlayers = team.players.filter(p => {
    const matchesSearch = p.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          p.jerseyNumber.toString().includes(searchQuery) ||
                          (p.idProofNumber && p.idProofNumber.toLowerCase().includes(searchQuery.toLowerCase()));
    
    const matchesRole = roleFilter === 'all' || p.role === roleFilter;
    const matchesAuth = authFilter === 'all' || 
                        (authFilter === 'verified' && p.isAuthenticated) || 
                        (authFilter === 'pending' && !p.isAuthenticated);

    return matchesSearch && matchesRole && matchesAuth;
  });

  return (
    <div className="space-y-4 sm:space-y-5 pb-12 animate-in fade-in duration-300 text-[#f6f4f4]">
      {/* Role Access Alert Strip (Dark Floodlight Glass) */}
      {isAuthorized ? (
        <div className="px-4 py-2 rounded-xl bg-emerald-500/10 border border-emerald-400/25 text-emerald-200 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[#c8ff3d] shrink-0" />
            <span className="font-bold">
              {currentUser.role === 'admin'
                ? 'Super Admin Mode Active: Edit team info, photos, and all squad members.'
                : `Franchise Captain Authorized: Exclusive management access for ${team.name}.`}
            </span>
          </div>
          <span className="px-2.5 py-0.5 rounded-lg bg-[#c8ff3d] text-[#07070a] font-mono font-black text-[10px]">
            EDIT ACCESS GRANTED
          </span>
        </div>
      ) : null}

      {/* FLOODLIGHT DARK STADIUM TEAM PROFILE HERO */}
      <div className="relative rounded-2xl overflow-hidden bg-[#0a0b10] text-[#f6f4f4] border border-white/10 shadow-[0_24px_60px_rgba(0,0,0,0.75)] floodlight-beams">
        {/* Dramatic Team-Color Floodlight Halo */}
        <div
          className="pointer-events-none select-none absolute -top-24 -right-16 w-[440px] h-[440px] sm:w-[560px] sm:h-[560px] rounded-full opacity-35"
          style={{
            background: `radial-gradient(circle, ${team.primaryColor || '#ff6a17'}cc 0%, #ff6a1744 48%, transparent 72%)`
          }}
        />

        {/* Minimal Top Header Bar */}
        <div className="relative z-20 flex flex-wrap items-center justify-between gap-3 px-5 sm:px-7 py-3.5 border-b border-white/10 bg-[#0a0a0c]/75 backdrop-blur-md">
          <button
            onClick={onBack}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-300 hover:text-[#ff6a17] transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>All Squads</span>
          </button>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={team.id}
              onChange={(e) => {
                const found = teams.find(t => t.id === e.target.value);
                if (found) onSelectTeam(found);
              }}
              aria-label="Switch Team"
              className="px-3 py-1.5 rounded-lg border border-white/15 bg-white/5 hover:bg-white/10 text-white font-semibold text-xs outline-none cursor-pointer"
            >
              {teams.map(t => (
                <option key={t.id} value={t.id} className="bg-[#0a0a0c] text-white">
                  {t.name}
                </option>
              ))}
            </select>

            {isAuthorized ? (
              <>
                <button
                  onClick={() => setShowEditModal(true)}
                  className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white font-semibold text-xs flex items-center gap-1.5 border border-white/15 transition-all cursor-pointer"
                >
                  <Edit3 className="w-3.5 h-3.5 text-[#ff6a17]" />
                  <span>Edit Team</span>
                </button>
                <label
                  htmlFor="team-direct-photo-upload"
                  className="cursor-pointer px-3 py-1.5 rounded-lg bg-[#ff6a17] hover:bg-[#ff7f36] text-[#090909] font-bold text-xs flex items-center gap-1.5 transition-all"
                >
                  <Camera className="w-3.5 h-3.5" />
                  <span>Photo</span>
                  <input
                    id="team-direct-photo-upload"
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files && e.target.files[0];
                      if (f) handleDirectTeamPhoto(f);
                    }}
                  />
                </label>
              </>
            ) : (
              <button
                onClick={() => openAuthModal(team.id)}
                className="px-3 py-1.5 rounded-lg bg-[#ff6a17] hover:bg-[#ff7f36] text-[#090909] text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer"
              >
                <KeyRound className="w-3.5 h-3.5" />
                <span>Captain Login</span>
              </button>
            )}
          </div>
        </div>

        {/* Main Hero Split: Clean Team Profile Left + Big Fading Team Photo Right */}
        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 items-stretch">
          {/* LEFT COLUMN (5 Cols): Club Identity & Hairline Club Ledger */}
          <div className="lg:col-span-5 px-5 sm:px-7 py-6 sm:py-7 flex flex-col justify-center gap-5 bg-[#0a0a0c]">
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-3">
                <span className="text-xs font-mono font-bold uppercase tracking-widest text-slate-400">
                  EST. {team.establishedYear || 2022}
                </span>
                {hasImageCrest && (
                  <img
                    src={team.logo}
                    alt={`${team.name} crest`}
                    className="w-9 h-9 rounded-full object-cover border border-white/15 bg-white/5"
                  />
                )}
              </div>

              <h1 className="font-stadium text-white text-[48px] sm:text-[60px] lg:text-[68px] leading-[0.88] drop-shadow-[0_6px_24px_rgba(0,0,0,0.65)]">
                {team.name}
              </h1>

              {team.slogan && (
                <p className="text-xs text-slate-400">{team.slogan}</p>
              )}
            </div>

            {/* Clean Hairline Team Profile Ledger */}
            <div className="space-y-2.5 text-sm sm:text-[15px] pt-1 border-t border-white/10">
              <div className="text-xs font-bold text-[#ff6a17] uppercase tracking-wider pt-3">
                Team Profile
              </div>
              <div className="divide-y divide-white/[0.08]">
                <div className="py-3 flex items-center justify-between gap-3">
                  <span className="text-slate-400">Captain</span>
                  <span className="font-bold text-white truncate">{captain?.name || 'TBD'}</span>
                </div>
                <div className="py-3 flex items-center justify-between gap-3">
                  <span className="text-slate-400">Vice Captain</span>
                  <span className="font-bold text-slate-100 truncate">{viceCaptain?.name || 'TBD'}</span>
                </div>
                <div className="py-3 flex items-center justify-between gap-3">
                  <span className="text-slate-400">Trophy Cabinet</span>
                  <span className={`font-semibold truncate flex items-center gap-1.5 ${hasTrophies ? 'text-amber-300' : 'text-slate-200'}`}>
                    <Trophy className={`w-4 h-4 shrink-0 ${hasTrophies ? 'text-amber-400' : 'text-slate-400'}`} />
                    <span className="truncate">{trophySummary}</span>
                  </span>
                </div>
                <div className="py-3 flex items-center justify-between gap-3">
                  <span className="text-slate-400">Home Ground</span>
                  <span className="font-semibold text-slate-100 truncate">{team.homeGround || 'TBD'}</span>
                </div>
                <div className="py-3 flex items-center justify-between gap-3">
                  <span className="text-slate-400">Registered Squad</span>
                  <span className="font-mono font-bold text-[#c8ff3d]">{team.players.length} Players ({verifiedCount} Verified)</span>
                </div>
              </div>
            </div>

            {(team.website || team.instagram) && (
              <div className="flex items-center gap-4 text-xs pt-1">
                {team.website && (
                  <a
                    href={team.website.startsWith('http') ? team.website : 'https://' + team.website}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-emerald-400 hover:underline font-bold uppercase tracking-wider"
                  >
                    Website ↗
                  </a>
                )}
                {team.instagram && (
                  <a
                    href={team.instagram.startsWith('http') ? team.instagram : 'https://instagram.com/' + team.instagram.replace('@', '')}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-emerald-400 hover:underline font-bold uppercase tracking-wider"
                  >
                    Instagram ↗
                  </a>
                )}
              </div>
            )}
          </div>

          {/* RIGHT COLUMN (7 Cols): BIG Dramatic Edge-to-Edge Fading Team Photo */}
          <div
            ref={photoBoxRef}
            onPointerDown={handlePhotoPointerDown}
            onPointerMove={handlePhotoPointerMove}
            onPointerUp={handlePhotoPointerUp}
            onPointerCancel={handlePhotoPointerUp}
            onClick={() => {
              if (isAdjustingPhoto) return;
              if (isAuthorized) {
                document.getElementById('team-direct-photo-upload')?.click();
              } else {
                openAuthModal(team.id);
              }
            }}
            className={`lg:col-span-7 relative min-h-[260px] sm:min-h-[320px] lg:min-h-[380px] overflow-hidden group bg-[#0a0a0c] ${
              isAdjustingPhoto ? 'cursor-grab active:cursor-grabbing touch-none select-none ring-2 ring-inset ring-[#ff6a17]/70' : 'cursor-pointer'
            }`}
          >
            <img
              src={team.teamPhotoUrl || team.bannerUrl || 'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?auto=format&fit=crop&w=1400&q=80'}
              alt={team.name}
              draggable={false}
              style={{
                objectPosition: `${photoPosX}% ${photoPosY}%`,
                transform: `scale(${photoZoom})`,
                transformOrigin: `${photoPosX}% ${photoPosY}%`,
              }}
              className={`absolute inset-0 w-full h-full ${
                photoFit === 'contain' ? 'object-contain' : 'object-cover'
              } ${
                isAdjustingPhoto ? 'transition-none' : 'group-hover:scale-[1.02] transition-transform duration-500'
              }`}
              onError={(e) => {
                e.currentTarget.onerror = null;
                (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?auto=format&fit=crop&w=1400&q=80';
              }}
            />

            {/* Vignette Fade Left & Bottom into #0a0a0c */}
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#0a0a0c] via-[#0a0a0c]/20 to-transparent" />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0a0a0c]/90 via-transparent to-transparent" />

            {isAdjustingPhoto ? (
              <>
                {/* Top Drag Instruction Pill */}
                <div
                  onClick={(e) => e.stopPropagation()}
                  className="absolute top-3 left-1/2 -translate-x-1/2 z-20 px-3 py-1 rounded-full bg-black/80 backdrop-blur-md border border-[#ff6a17]/60 text-[11px] font-semibold text-white flex items-center gap-1.5 whitespace-nowrap shadow-lg"
                >
                  <Move className="w-3.5 h-3.5 text-[#ff6a17]" />
                  <span>Drag photo or slide below to fit everyone</span>
                </div>

                {/* Interactive Framing Control Bar */}
                <div
                  onClick={(e) => e.stopPropagation()}
                  onPointerDown={(e) => e.stopPropagation()}
                  className="absolute bottom-3 left-3 right-3 z-20 p-3 rounded-xl bg-[#0a0a0c]/90 backdrop-blur-md border border-white/15 shadow-2xl space-y-2.5 cursor-default"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-[11px] text-slate-300">
                    <label className="flex items-center gap-2">
                      <span className="w-12 shrink-0 font-semibold text-slate-400">Left–Right</span>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        value={Math.round(photoPosX)}
                        onChange={(e) => setPhotoPosX(Number(e.target.value))}
                        className="w-full accent-[#ff6a17] cursor-pointer"
                      />
                    </label>
                    <label className="flex items-center gap-2">
                      <span className="w-12 shrink-0 font-semibold text-slate-400">Up–Down</span>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        value={Math.round(photoPosY)}
                        onChange={(e) => setPhotoPosY(Number(e.target.value))}
                        className="w-full accent-[#ff6a17] cursor-pointer"
                      />
                    </label>
                    <label className="flex items-center gap-2">
                      <span className="w-10 shrink-0 font-semibold text-slate-400">Zoom</span>
                      <input
                        type="range"
                        min={1}
                        max={1.6}
                        step={0.05}
                        value={photoZoom}
                        onChange={(e) => setPhotoZoom(Number(e.target.value))}
                        className="w-full accent-[#ff6a17] cursor-pointer"
                      />
                    </label>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-white/10">
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setPhotoFit(photoFit === 'cover' ? 'contain' : 'cover');
                          if (photoFit === 'cover') setPhotoZoom(1);
                        }}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1 border transition-colors cursor-pointer ${
                          photoFit === 'contain'
                            ? 'bg-[#ff6a17] text-[#090909] border-[#ff6a17]'
                            : 'bg-white/10 hover:bg-white/20 text-white border-white/15'
                        }`}
                      >
                        <Maximize2 className="w-3 h-3" />
                        <span>{photoFit === 'contain' ? 'Showing Full Pic' : 'Fit Entire Pic'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setPhotoPosX(50);
                          setPhotoPosY(35);
                          setPhotoZoom(1);
                          setPhotoFit('cover');
                        }}
                        className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-slate-200 text-[11px] font-semibold flex items-center gap-1 border border-white/15 cursor-pointer"
                      >
                        <RotateCcw className="w-3 h-3" />
                        <span>Reset</span>
                      </button>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={handleCancelPhotoFrame}
                        className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-slate-200 text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
                      >
                        <X className="w-3 h-3" />
                        <span>Cancel</span>
                      </button>
                      <button
                        type="button"
                        onClick={handleSavePhotoFrame}
                        className="px-3 py-1 rounded-lg bg-[#ff6a17] hover:bg-[#ff8640] text-[#090909] text-[11px] font-black flex items-center gap-1 cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>Save Position</span>
                      </button>
                    </div>
                  </div>
                </div>
              </>
            ) : (
              /* Clean Photo Action Pills */
              <div className="absolute bottom-4 right-4 z-10 flex items-center gap-2">
                {isAuthorized && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setIsAdjustingPhoto(true);
                    }}
                    className="px-3 py-1.5 rounded-full bg-black/75 hover:bg-black backdrop-blur border border-white/15 hover:border-[#ff6a17] text-[11px] font-semibold text-white/95 flex items-center gap-1.5 transition-all cursor-pointer"
                  >
                    <Move className="w-3.5 h-3.5 text-[#ff6a17]" />
                    <span>Move / Fit Pic</span>
                  </button>
                )}

                <span className="px-3 py-1.5 rounded-full bg-black/75 backdrop-blur border border-white/15 text-[11px] font-semibold text-white/90 opacity-85 group-hover:opacity-100 flex items-center gap-1.5 transition-opacity">
                  <Camera className="w-3.5 h-3.5 text-[#ff6a17]" />
                  <span>{isAuthorized ? 'Change Squad Photo' : 'Captain Login for Photo'}</span>
                </span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* PROFILE NAVIGATION TABS (Floodlight Dark Glass Pills) */}
      <div className="flex items-center gap-2 border-b border-white/10 pb-3 overflow-x-auto no-scrollbar">
        <button
          onClick={() => setActiveTabKey('squad')}
          className={'px-4 py-2 rounded-full font-bold text-xs transition-all flex items-center gap-2 shrink-0 cursor-pointer ' + (
            activeTabKey === 'squad'
              ? 'bg-[#ff6a17] text-[#07070a] shadow-[0_0_20px_rgba(255,106,23,0.35)]'
              : 'bg-white/[0.05] text-slate-300 hover:text-white hover:bg-white/10 border border-white/10'
          )}
        >
          <Users className="w-4 h-4" />
          <span>Squad Cards ({team.players.length})</span>
        </button>

        <button
          onClick={() => setActiveTabKey('overview')}
          className={'px-4 py-2 rounded-full font-bold text-xs transition-all flex items-center gap-2 shrink-0 cursor-pointer ' + (
            activeTabKey === 'overview'
              ? 'bg-[#ff6a17] text-[#07070a] shadow-[0_0_20px_rgba(255,106,23,0.35)]'
              : 'bg-white/[0.05] text-slate-300 hover:text-white hover:bg-white/10 border border-white/10'
          )}
        >
          <Info className="w-4 h-4" />
          <span>Team Overview &amp; Captain</span>
        </button>

        <button
          onClick={() => setActiveTabKey('matches')}
          className={'px-4 py-2 rounded-full font-bold text-xs transition-all flex items-center gap-2 shrink-0 cursor-pointer ' + (
            activeTabKey === 'matches'
              ? 'bg-[#ff6a17] text-[#07070a] shadow-[0_0_20px_rgba(255,106,23,0.35)]'
              : 'bg-white/[0.05] text-slate-300 hover:text-white hover:bg-white/10 border border-white/10'
          )}
        >
          <Calendar className="w-4 h-4" />
          <span>Schedule &amp; Results ({teamMatches.length})</span>
        </button>

        <button
          onClick={() => setActiveTabKey('media')}
          className={'px-4 py-2 rounded-full font-bold text-xs transition-all flex items-center gap-2 shrink-0 cursor-pointer ' + (
            activeTabKey === 'media'
              ? 'bg-[#ff6a17] text-[#07070a] shadow-[0_0_20px_rgba(255,106,23,0.35)]'
              : 'bg-white/[0.05] text-slate-300 hover:text-white hover:bg-white/10 border border-white/10'
          )}
        >
          <Camera className="w-4 h-4" />
          <span>Team Photos &amp; Colors</span>
        </button>
      </div>

      {/* TAB 1: SQUAD ROSTER (FLOODLIGHT + HOLOGRAPHIC TRADING CARDS) */}
      {activeTabKey === 'squad' && (
        <div className="space-y-5">
          
          {/* Carousel / Filter Toolbar with Next & Prev Controls (Dark Floodlight Glass) */}
          <div className="bento-tile !rounded-2xl p-4 sm:p-5 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="font-stadium text-[28px] sm:text-[32px] text-white flex items-center gap-2.5 leading-none">
                  <span>Squad Trading Cards</span>
                  <span className="px-2.5 py-0.5 rounded-full bg-[#c8ff3d] text-[#07070a] text-xs font-mono font-black">
                    {filteredPlayers.length}
                  </span>
                </h2>
                <p className="text-xs text-slate-400 mt-1">
                  Scroll horizontally or click Prev / Next · Click any holographic card for full stats &amp; photo framing
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {squadLayout === 'carousel' && (
                  <div className="flex items-center gap-1.5 mr-1">
                    <button
                      type="button"
                      onClick={() => scrollCarousel('prev')}
                      aria-label="Previous Players"
                      className="w-9 h-9 rounded-full border border-white/15 bg-white/[0.06] hover:bg-white hover:text-[#07070a] text-white flex items-center justify-center transition-colors cursor-pointer"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => scrollCarousel('next')}
                      aria-label="Next Players"
                      className="w-9 h-9 rounded-full bg-[#ff6a17] hover:bg-[#c8ff3d] text-[#07070a] flex items-center justify-center transition-colors shadow-[0_0_20px_rgba(255,106,23,0.4)] cursor-pointer"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                )}

                <div className="flex items-center bg-white/[0.05] p-1 rounded-xl border border-white/10">
                  <button
                    type="button"
                    onClick={() => setSquadLayout('carousel')}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer transition-all ${
                      squadLayout === 'carousel' ? 'bg-white text-[#07070a]' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    <GalleryHorizontalEnd className="w-3.5 h-3.5" />
                    <span>Slider</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSquadLayout('grid')}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer transition-all ${
                      squadLayout === 'grid' ? 'bg-white text-[#07070a]' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    <LayoutGrid className="w-3.5 h-3.5" />
                    <span>Grid</span>
                  </button>
                </div>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-3 border-t border-white/10">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-2.5" />
                <input
                  type="text"
                  placeholder="Search player by name, jersey #, or tournament ID..."
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 rounded-xl border border-white/12 bg-[#07070a] focus:border-[#ff6a17] text-white placeholder-slate-500 outline-none font-medium text-xs transition-colors"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2 text-xs">
                <select
                  value={roleFilter}
                  onChange={e => setRoleFilter(e.target.value)}
                  className="border border-white/12 bg-[#07070a] rounded-xl px-3 py-2 text-slate-200 font-medium outline-none cursor-pointer hover:border-[#ff6a17]/60 transition-colors"
                >
                  <option value="all">All Roles ({team.players.length})</option>
                  <option value="pure_batter">Pure Batters</option>
                  <option value="wk_batter">Wicketkeeper Batters</option>
                  <option value="pace_allrounder">Pace All-rounders</option>
                  <option value="spin_allrounder">Spin All-rounders</option>
                  <option value="fast_bowler">Fast Bowlers</option>
                  <option value="spin_bowler">Spin Bowlers</option>
                </select>

                <select
                  value={authFilter}
                  onChange={e => setAuthFilter(e.target.value as any)}
                  className="border border-white/12 bg-[#07070a] rounded-xl px-3 py-2 text-slate-200 font-medium outline-none cursor-pointer hover:border-[#ff6a17]/60 transition-colors"
                >
                  <option value="all">All Verification Status</option>
                  <option value="verified">Verified Real Players</option>
                  <option value="pending">Pending Authentication</option>
                </select>

                {isAuthorized ? (
                  <button
                    onClick={() => {
                      setEditingPlayer(null);
                      setPlayerName('');
                      setShowAddPlayer(true);
                    }}
                    className="px-3.5 py-2 rounded-xl bg-[#ff6a17] hover:bg-[#c8ff3d] text-[#07070a] font-black text-xs flex items-center gap-1.5 transition-all cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Add Player</span>
                  </button>
                ) : (
                  <button
                    onClick={() => openAuthModal(team.id)}
                    className="px-3.5 py-2 rounded-xl bg-white/[0.06] hover:bg-white/12 text-slate-200 font-semibold text-xs flex items-center gap-1.5 border border-white/12 transition-colors cursor-pointer"
                  >
                    <Lock className="w-3.5 h-3.5 text-[#ff6a17]" />
                    <span>Captain Auth to Add</span>
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Horizontal Scrollable Holographic Trading-Card Deck (or Grid Toggle) */}
          <div className="relative">
            <div
              ref={carouselRef}
              className={
                squadLayout === 'carousel'
                  ? 'flex gap-4 overflow-x-auto snap-x snap-mandatory scroll-smooth pb-3 pt-1'
                  : 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4'
              }
            >
              {[...filteredPlayers]
                .sort((a, b) => {
                  if (a.isCaptain && !b.isCaptain) return -1;
                  if (!a.isCaptain && b.isCaptain) return 1;
                  return ((b.mvpPoints || 0) - (a.mvpPoints || 0)) || ((b.runsScored || 0) - (a.runsScored || 0));
                })
                .map((player) => {
                  const isBowler = player.role === 'fast_bowler' || player.role === 'spin_bowler';
                  const paddedJersey = String(player.jerseyNumber ?? 0).padStart(2, '0');
                  return (
                <div
                  key={player.id}
                  className={
                    squadLayout === 'carousel'
                      ? 'w-[288px] sm:w-[308px] shrink-0 snap-start'
                      : 'w-full'
                  }
                >
                  <HoloTiltCard
                    isSpecial={player.isCaptain}
                    className="h-full cursor-pointer group"
                    onClick={() => setEnlargedPlayer(player)}
                  >
                    {/* Holographic Collectible Trading-Card Foil Rim (Concept B + Floodlight) */}
                    <div
                      className={`h-full holo-foil-frame ${
                        player.isCaptain ? 'holo-foil-frame-captain' : ''
                      }`}
                    >
                    <div className="bg-[#0b0c12] text-[#f6f4f4] rounded-[16.5px] overflow-hidden flex flex-col justify-between transition-all h-full">
                      {/* Full-Bleed Portrait with Oversized Condensed Jersey Number & Dark Floodlight Fade */}
                      <div className="relative h-72 overflow-hidden bg-[#0b0c12]">
                        {/* Subtle Team-Color Floodlight Rim Halo */}
                        <div
                          className="pointer-events-none absolute -top-10 -left-10 w-56 h-56 rounded-full opacity-45"
                          style={{
                            background: `radial-gradient(circle, ${team.primaryColor || '#ff6a17'}bb 0%, #ff6a1733 55%, transparent 72%)`
                          }}
                        />

                        <img
                          src={player.photoUrl || player.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=500&h=600&q=80'}
                          alt={player.name}
                          style={{
                            objectPosition: `${player.photoPosX ?? 50}% ${player.photoPosY ?? 20}%`,
                            transform: `scale(${player.photoZoom ?? 1})`,
                            transformOrigin: `${player.photoPosX ?? 50}% ${player.photoPosY ?? 20}%`,
                          }}
                          className="w-full h-full object-cover transition-transform duration-500"
                          onError={(e) => {
                            e.currentTarget.onerror = null;
                            (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=500&h=600&q=80';
                          }}
                        />

                        {/* Moody Vignette Gradient Fade into #0b0c12 */}
                        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0b0c12] via-[#0b0c12]/55 to-transparent" />
                        <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#0b0c12]/70 via-transparent to-transparent" />

                        {/* Oversized Trading-Card Jersey Number Stamp */}
                        <div className="pointer-events-none select-none absolute top-11 left-3.5 z-10 font-stadium text-[64px] leading-none text-white/25 drop-shadow-[0_4px_16px_rgba(0,0,0,0.85)]">
                          {paddedJersey}
                        </div>

                        {/* Top Bar: Captain / VC / WK / Role + Verified */}
                        <div className="absolute top-3 left-3 right-3 z-10 flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1">
                            {player.isCaptain && (
                              <span className="px-2 py-0.5 rounded-full bg-[#ff6a17] text-[#07070a] text-[10px] font-black uppercase">
                                Captain
                              </span>
                            )}
                            {player.isViceCaptain && !player.isCaptain && (
                              <span className="px-2 py-0.5 rounded-full bg-[#c8ff3d] text-[#07070a] text-[10px] font-black uppercase">
                                VC
                              </span>
                            )}
                            {player.isWicketKeeper && (
                              <span className="px-2 py-0.5 rounded-full bg-sky-400 text-[#07070a] text-[10px] font-black uppercase">
                                WK
                              </span>
                            )}
                            <span className="px-2 py-0.5 rounded-full bg-black/65 backdrop-blur border border-white/15 text-slate-200 text-[10px] font-mono font-bold uppercase">
                              {getRoleShortLabel(player.role)}
                            </span>
                          </div>

                          <span
                            className="w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-bold bg-black/65 backdrop-blur border border-white/15 text-[#c8ff3d]"
                            title={player.isAuthenticated ? 'Verified Player' : 'Pending Verification'}
                          >
                            {player.isAuthenticated ? '✓' : '•'}
                          </span>
                        </div>

                        {/* Stacked Stadium Typographic Name Overlay */}
                        <div className="absolute bottom-3 left-4 right-4 z-10 flex items-end justify-between gap-2">
                          <div className="min-w-0">
                            <h3 className="font-stadium text-[28px] text-white leading-[0.9] tracking-tight">
                              <span className="block truncate">{player.name.split(' ')[0]}</span>
                              {player.name.split(' ').length > 1 && (
                                <span className="block truncate text-[#ff6a17]">{player.name.split(' ').slice(1).join(' ')}</span>
                              )}
                            </h3>
                            <p className="text-[11px] text-slate-400 font-medium truncate mt-1">
                              {team.name}
                            </p>
                          </div>

                          {hasImageCrest && (
                            <img
                              src={team.logo}
                              alt={team.name}
                              className="w-8 h-8 rounded-full object-cover border border-white/15 shrink-0"
                            />
                          )}
                        </div>
                      </div>

                      {/* 3-Box Trading-Card Stat Strip */}
                      <div className="grid grid-cols-3 border-y border-white/10 divide-x divide-white/10 text-center py-2.5 bg-[#0e1017]">
                        <div className="px-1">
                          <div className="font-stadium text-[22px] text-white leading-none">{player.matchesPlayed ?? 0}</div>
                          <div className="text-[9px] font-bold uppercase tracking-wider text-slate-400 mt-1">MAT</div>
                        </div>
                        <div className="px-1">
                          <div className="font-stadium text-[22px] text-[#ff6a17] leading-none">
                            {isBowler ? (player.wicketsTaken || 0) : (player.runsScored || 0)}
                          </div>
                          <div className="text-[9px] font-bold uppercase tracking-wider text-slate-400 mt-1">
                            {isBowler ? 'WKTS' : 'RUNS'}
                          </div>
                        </div>
                        <div className="px-1">
                          <div className="font-stadium text-[22px] text-[#c8ff3d] leading-none">
                            {isBowler ? (player.economy ? player.economy.toFixed(1) : '0.0') : Math.round(player.strikeRate || 0)}
                          </div>
                          <div className="text-[9px] font-bold uppercase tracking-wider text-slate-400 mt-1">
                            {isBowler ? 'ECO' : 'SR'}
                          </div>
                        </div>
                      </div>

                      {/* Clean Hairline Season Stats Rows */}
                      <div className="px-4 pt-2.5 pb-2 space-y-1.5 text-xs flex-1 flex flex-col justify-between bg-[#0b0c12]">
                        <div className="divide-y divide-white/[0.07]">
                          <div className="py-1.5 flex items-center justify-between">
                            <span className="text-slate-400">Runs · Sixes</span>
                            <span className="font-mono font-bold text-white">
                              {player.runsScored || 0} · {player.sixes || 0}×6
                            </span>
                          </div>
                          <div className="py-1.5 flex items-center justify-between">
                            <span className="text-slate-400">Wickets · Batting</span>
                            <span className="font-mono font-bold text-white">
                              {player.wicketsTaken || 0}W · {player.battingStyle === 'Left-hand Bat' ? 'LHB' : 'RHB'}
                            </span>
                          </div>
                          <div className="py-1.5 flex items-center justify-between">
                            <span className="text-slate-400">Highest · MVP</span>
                            <span className="font-mono font-bold text-white">
                              {player.highestScore || 0} · {player.mvpPoints ?? 0}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Footer Action Bar */}
                      <div
                        className="px-4 py-2.5 flex items-center justify-between border-t border-white/10 bg-[#0e1017] text-xs"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          onClick={() => setEnlargedPlayer(player)}
                          className="text-[11px] font-black uppercase tracking-wider text-[#c8ff3d] hover:text-[#ff6a17] transition-colors cursor-pointer"
                        >
                          View Card
                        </button>

                        <div className="flex items-center gap-1.5">
                          <button
                            onClick={() => setSelectedCertPlayer(player)}
                            className="px-2 py-1 rounded-md bg-white/5 hover:bg-white/15 text-slate-300 text-[10px] font-semibold border border-white/10 transition-colors cursor-pointer"
                            title="View Official Player ID"
                          >
                            ID
                          </button>

                          {isAuthorized && (
                            <>
                              <label
                                htmlFor={'direct-photo-' + player.id}
                                className="cursor-pointer p-1 rounded-md bg-white/5 hover:bg-white/15 text-slate-300 border border-white/10 transition-all"
                                title="Upload or change player photo"
                              >
                                <Camera className="w-3.5 h-3.5" />
                                <input
                                  id={'direct-photo-' + player.id}
                                  type="file"
                                  accept="image/*"
                                  className="hidden"
                                  onChange={(e) => {
                                    const file = e.target.files && e.target.files[0];
                                    if (file) handleDirectPlayerPhoto(player, file);
                                  }}
                                />
                              </label>

                              <button
                                onClick={() => setEnlargedPlayer(player)}
                                className="p-1 rounded-md bg-white/5 hover:bg-white/15 text-slate-300 border border-white/10 transition-all cursor-pointer"
                                title="Edit & Position Player Photo"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>

                              <button
                                onClick={() => {
                                  if (window.confirm(`Are you sure you want to remove ${player.name} from ${team.name}?`)) {
                                    deletePlayer(team.id, player.id);
                                  }
                                }}
                                className="p-1 rounded-md bg-rose-500/15 hover:bg-rose-500 text-rose-300 hover:text-white border border-rose-500/30 transition-all cursor-pointer"
                                title="Delete Player from Squad"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    </div>
                    </div>
                  </HoloTiltCard>
                </div>
                  );
                })}
            </div>
          </div>

          {/* CLUB HIGHLIGHTS & SOCIAL FEED (YOUTUBE & INSTAGRAM REELS) */}
          <div className="bento-tile !rounded-2xl text-[#f6f4f4] p-5 sm:p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/10 pb-4">
              <div>
                <div className="text-[11px] font-black uppercase tracking-[0.14em] text-[#c8ff3d]">
                  Match Highlights &amp; Reels
                </div>
                <h3 className="font-stadium text-[28px] sm:text-[34px] text-white flex items-center gap-2 mt-1 leading-none">
                  <Video className="w-5 h-5 text-[#ff6a17]" />
                  <span>{team.name} Social Feed</span>
                </h3>
                <p className="text-xs text-slate-400 mt-1">
                  Watch match clips, YouTube highlights, and Instagram reels shared by the club.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {team.instagram && (
                  <a
                    href={team.instagram.startsWith('http') ? team.instagram : 'https://instagram.com/' + team.instagram.replace('@', '')}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3 py-1.5 rounded-full bg-white/10 hover:bg-[#ff6a17] hover:text-[#090909] text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
                  >
                    <span>Instagram</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
                {team.facebook && (
                  <a
                    href={team.facebook.startsWith('http') ? team.facebook : 'https://facebook.com/' + team.facebook}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3 py-1.5 rounded-full bg-white/10 hover:bg-white/20 text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
                  >
                    <span>Facebook</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
                {!isAuthorized && (
                  <button
                    type="button"
                    onClick={() => openAuthModal(team.id)}
                    className="px-3 py-1.5 rounded-full bg-[#ff6a17] hover:bg-[#ff8640] text-[#090909] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Captain Login to Post</span>
                  </button>
                )}
              </div>
            </div>

            {isAuthorized && (
              <form onSubmit={handleAddTeamSocialPost} className="p-3.5 rounded-xl bg-white/[0.04] border border-white/10 space-y-2.5">
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                  <input
                    type="url"
                    required
                    value={socialPostUrl}
                    onChange={(e) => { setSocialPostUrl(e.target.value); setSocialPostError(''); }}
                    placeholder="Paste YouTube video/Shorts or Instagram post/Reel URL..."
                    className="sm:col-span-6 px-3 py-2 rounded-lg bg-[#090909] border border-white/15 focus:border-[#ff6a17] text-xs text-white placeholder-slate-500 outline-none"
                  />
                  <input
                    type="text"
                    value={socialPostTitle}
                    onChange={(e) => setSocialPostTitle(e.target.value)}
                    placeholder="Caption or match title (optional)"
                    className="sm:col-span-4 px-3 py-2 rounded-lg bg-[#090909] border border-white/15 focus:border-[#ff6a17] text-xs text-white placeholder-slate-500 outline-none"
                  />
                  <button
                    type="submit"
                    className="sm:col-span-2 px-3 py-2 rounded-lg bg-[#ff6a17] hover:bg-[#ff8640] text-[#090909] text-xs font-black flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Video</span>
                  </button>
                </div>
                {socialPostError && (
                  <p className="text-[11px] text-rose-400 font-medium">{socialPostError}</p>
                )}
              </form>
            )}

            {team.socialFeed && team.socialFeed.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {team.socialFeed.map((post) => {
                  const yt = parseYouTubeUrl(post.url);
                  const ig = parseInstagramUrl(post.url);
                  return (
                    <div
                      key={post.id}
                      className="rounded-xl overflow-hidden bg-[#121318] border border-white/10 flex flex-col justify-between"
                    >
                      {yt ? (
                        <div className="relative aspect-video bg-black">
                          <iframe
                            src={yt.embedUrl}
                            title={post.title || 'YouTube Highlight'}
                            className="w-full h-full"
                            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                            allowFullScreen
                            loading="lazy"
                          />
                        </div>
                      ) : ig ? (
                        <div className="relative h-[380px] bg-white overflow-hidden">
                          <iframe
                            src={ig.embedUrl}
                            title={post.title || 'Instagram Post'}
                            className="w-full h-full border-0"
                            loading="lazy"
                          />
                        </div>
                      ) : (
                        <a
                          href={post.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="h-44 flex flex-col items-center justify-center gap-2 bg-white/5 hover:bg-white/10 transition-colors p-4 text-center"
                        >
                          <ExternalLink className="w-6 h-6 text-[#ff6a17]" />
                          <span className="text-xs font-bold text-white">Open Post</span>
                        </a>
                      )}

                      <div className="px-3.5 py-2.5 flex items-center justify-between gap-2 border-t border-white/10">
                        <div className="min-w-0">
                          <div className="text-[10px] font-bold uppercase tracking-wider text-[#ff6a17]">
                            {post.platform === 'youtube' ? 'YouTube' : 'Instagram'}
                            {post.addedAt ? ` · ${post.addedAt}` : ''}
                          </div>
                          <div className="text-xs font-semibold text-white truncate">
                            {post.title || 'Club Highlight'}
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <a
                            href={post.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="p-1.5 rounded-lg bg-white/5 hover:bg-white/15 text-slate-300 transition-colors"
                            title="Open Original Post"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                          {isAuthorized && (
                            <button
                              type="button"
                              onClick={() => handleRemoveTeamSocialPost(post.id)}
                              className="p-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500 text-rose-300 hover:text-white transition-colors cursor-pointer"
                              title="Remove from feed"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="py-8 px-4 rounded-xl border border-dashed border-white/15 text-center space-y-2">
                <p className="text-sm font-bold text-slate-200">
                  No match reels or highlight videos added yet
                </p>
                <p className="text-xs text-slate-400 max-w-md mx-auto">
                  {isAuthorized
                    ? 'Paste a YouTube highlight link or Instagram Reel link above so fans and visiting teams can watch your best moments right on your profile.'
                    : `Captains for ${team.name} can log in to showcase YouTube highlights and Instagram Reels here.`}
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: TEAM OVERVIEW & CAPTAIN */}
      {activeTabKey === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Bio & Story */}
          <div className="lg:col-span-2 bg-white rounded-2xl p-6 sm:p-8 border border-slate-200/80 shadow-sm space-y-5">
            <div>
              <span className="px-3 py-1 rounded-full bg-slate-100 text-slate-800 font-semibold text-xs uppercase tracking-wider">
                Franchise Story
              </span>
              <h2 className="text-2xl font-bold font-cabinet mt-3 text-slate-900">About {team.name}</h2>
              <p className="text-sm text-slate-600 mt-2 leading-relaxed font-normal">
                {team.description || (team.name + ' is one of the premier franchise members of Ruchi Masters T20. Led by Captain ' + (captain?.name || 'TBD') + '.')}
              </p>
            </div>

            <div className="p-5 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
              <h3 className="font-bold text-xs uppercase tracking-wider text-slate-900 flex items-center gap-2">
                <MapPin className="w-4 h-4 text-slate-600" />
                Home Ground & Fortress Information
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div>
                  <span className="text-slate-400 font-medium block">Venue:</span>
                  <span className="font-semibold text-slate-900 text-sm">{team.homeGround}</span>
                </div>
                <div>
                  <span className="text-slate-400 font-medium block">Format:</span>
                  <span className="font-semibold text-slate-900 text-sm">T20 Championship</span>
                </div>
                <div>
                  <span className="text-slate-400 font-medium block">Established:</span>
                  <span className="font-semibold text-slate-900 text-sm font-mono">{team.establishedYear || 2022}</span>
                </div>
                <div>
                  <span className="text-slate-400 font-medium block">Club Tagline:</span>
                  <span className="font-semibold text-slate-900 text-sm">"{team.slogan || 'Play Bold'}"</span>
                </div>
              </div>
            </div>
          </div>

          {/* Captain & Staff Column */}
          <div className="space-y-4">
            <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm space-y-4">
              <h3 className="font-bold text-base font-cabinet text-slate-900 flex items-center gap-2">
                <Crown className="w-4 h-4 text-amber-500" />
                Franchise Captain & Management
              </h3>

              <div className="space-y-3 text-xs">
                <div className="p-3.5 rounded-xl bg-amber-50/70 border border-amber-200 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold uppercase text-amber-800 font-mono">FRANCHISE CAPTAIN</span>
                    <Crown className="w-3.5 h-3.5 text-amber-600" />
                  </div>
                  <h4 className="font-bold text-base text-slate-950 font-cabinet">{captain?.name || 'Captain TBD'}</h4>
                  {captain && (
                    <p className="text-slate-600 font-medium text-xs">
                      #{captain.jerseyNumber} • {getRoleLabel(captain.role)}
                    </p>
                  )}
                  {team.managerEmail && (
                    <p className="text-slate-500 font-mono text-[11px] pt-1 flex items-center gap-1">
                      <Mail className="w-3 h-3 text-slate-400" /> {team.managerEmail}
                    </p>
                  )}
                </div>

                {viceCaptain && (
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                    <span className="text-[10px] font-semibold uppercase text-slate-400 font-mono">Vice Captain</span>
                    <h4 className="font-bold text-sm text-slate-900">{viceCaptain.name}</h4>
                    <p className="text-slate-500 text-xs">#{viceCaptain.jerseyNumber} • {getRoleLabel(viceCaptain.role)}</p>
                  </div>
                )}

                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                  <span className="text-[10px] font-semibold uppercase text-slate-400 font-mono">Head Coach</span>
                  <h4 className="font-bold text-sm text-slate-900">{team.coach || 'Head Coach TBD'}</h4>
                </div>

                {team.supportStaff && team.supportStaff.map((staff, idx) => (
                  <div key={idx} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                    <span className="text-[10px] font-semibold uppercase text-slate-400 font-mono">{staff.role}</span>
                    <h4 className="font-bold text-sm text-slate-900">{staff.name}</h4>
                  </div>
                ))}
              </div>

              {isAuthorized ? (
                <button
                  onClick={() => setShowEditModal(true)}
                  className="w-full py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 font-semibold text-xs text-slate-900 transition-colors"
                >
                  Edit Captain & Staff Info
                </button>
              ) : (
                <button
                  onClick={() => openAuthModal(team.id)}
                  className="w-full py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 font-semibold text-xs text-slate-800 transition-colors flex items-center justify-center gap-1.5"
                >
                  <Lock className="w-3.5 h-3.5 text-slate-500" />
                  <span>Captain Login to Edit Staff</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: SCHEDULE & RESULTS */}
      {activeTabKey === 'matches' && (
        <div className="bg-white rounded-2xl p-6 sm:p-8 border border-slate-200/80 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <div>
              <h2 className="text-xl sm:text-2xl font-bold font-cabinet text-slate-900">Tournament Fixtures & Results</h2>
              <p className="text-xs text-slate-500 mt-0.5">All scheduled and completed matches for {team.name}</p>
            </div>
          </div>

          <div className="space-y-3 pt-2">
            {teamMatches.length === 0 ? (
              <p className="text-xs text-slate-400 py-8 text-center font-medium">No fixtures scheduled yet for this franchise.</p>
            ) : (
              teamMatches.map((match) => {
                const opponentId = match.teamAId === team.id ? match.teamBId : match.teamAId;
                const opponent = teams.find(t => t.id === opponentId);
                const isWinner = match.winnerTeamId === team.id;

                return (
                  <div
                    key={match.id}
                    className="p-4 rounded-xl border border-slate-200/80 bg-slate-50/50 hover:bg-slate-50 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 transition-colors"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 text-xs">
                        <span className="font-semibold px-2 py-0.5 rounded text-[11px] bg-slate-200 text-slate-800 font-mono">
                          {match.title}
                        </span>
                        <span className="text-slate-500 font-medium">{match.date} • {match.time}</span>
                        <span className="text-slate-400 font-medium hidden md:inline">/ {match.venue}</span>
                      </div>

                      <div className="flex items-center gap-3 pt-1">
                        <div className="flex items-center gap-2 font-bold text-base text-slate-900">
                          <span>{team.name}</span>
                          <span className="text-slate-400 text-xs font-normal">vs</span>
                          <span>{opponent?.name || 'Opponent'}</span>
                        </div>
                      </div>

                      {match.winMargin && (
                        <p className="text-xs font-semibold text-emerald-700">
                          {match.winMargin}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      <span className={'px-3 py-1 rounded-full text-xs font-semibold ' + (
                        match.status === 'completed'
                          ? (isWinner ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-slate-100 text-slate-600 border border-slate-200')
                          : (match.status === 'live' ? 'bg-rose-50 text-rose-600 border border-rose-200 animate-pulse' : 'bg-slate-100 text-slate-700 border border-slate-200')
                      )}>
                        {match.status === 'completed' ? (isWinner ? '🏆 Won' : 'Defeat') : match.status.toUpperCase()}
                      </span>

                      <button
                        onClick={() => {
                          setActiveMatchId(match.id);
                          setActiveTab('live');
                        }}
                        className="px-3.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs transition-colors shadow-2xs"
                      >
                        Match Center ➔
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* TAB 4: MEDIA & KIT COLORS */}
      {activeTabKey === 'media' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Team Photograph Full View */}
          <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold font-cabinet text-slate-900 flex items-center gap-2">
                <Camera className="w-4 h-4 text-slate-600" />
                Team Squad Photograph
              </h3>
              {isAuthorized && (
                <button
                  onClick={() => setShowEditModal(true)}
                  className="px-3.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs shadow-2xs transition-colors"
                >
                  Upload / Change
                </button>
              )}
            </div>

            <div className="rounded-xl overflow-hidden border border-slate-200 shadow-sm">
              <img
                src={team.teamPhotoUrl || 'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?auto=format&fit=crop&w=1000&q=80'}
                alt={team.name}
                className="w-full h-64 object-cover"
                onError={(e) => {
                  e.currentTarget.onerror = null;
                  (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?auto=format&fit=crop&w=1000&q=80';
                }}
              />
            </div>
            <p className="text-xs text-slate-500 font-medium">
              Official roster squad photograph for {team.name} 2026 Championship.
            </p>
          </div>

          {/* Brand Colors & Kit Swatches */}
          <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold font-cabinet text-slate-900 flex items-center gap-2">
                <Layers className="w-4 h-4 text-amber-500" />
                Brand Identity & Kit Colors
              </h3>
              {isAuthorized && (
                <button
                  onClick={() => setShowEditModal(true)}
                  className="px-3.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs transition-colors shadow-2xs"
                >
                  Customize Colors
                </button>
              )}
            </div>

            <div 
              className="p-6 rounded-xl border border-slate-200 shadow-sm text-white space-y-4"
              style={{
                background: 'linear-gradient(135deg, ' + (team.primaryColor || '#2563eb') + ', ' + (team.secondaryColor || '#f59e0b') + ')'
              }}
            >
              <div className="flex items-center justify-between">
                <div className="w-12 h-12 rounded-2xl bg-white/20 flex items-center justify-center font-black text-lg">
                  <Shield className="w-6 h-6 text-white" />
                </div>
              </div>
              <div>
                <h4 className="text-xl font-black font-cabinet">{team.name}</h4>
                <p className="text-xs opacity-90 font-medium">Official Team Kit & Theme</p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200 flex items-center gap-3">
                <div className="w-8 h-8 rounded-xl border-2 border-slate-900" style={{ backgroundColor: team.primaryColor }} />
                <div>
                  <span className="text-slate-500 font-bold block text-[10px] font-mono">PRIMARY</span>
                  <span className="font-mono font-bold">{team.primaryColor}</span>
                </div>
              </div>

              <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200 flex items-center gap-3">
                <div className="w-8 h-8 rounded-xl border-2 border-slate-900" style={{ backgroundColor: team.secondaryColor }} />
                <div>
                  <span className="text-slate-500 font-bold block text-[10px] font-mono">SECONDARY</span>
                  <span className="font-mono font-bold">{team.secondaryColor}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ENLARGED PLAYER DETAIL PROFILE MODAL */}
      {enlargedPlayer && (
        <PlayerDetailModal
          player={enlargedPlayer}
          team={team}
          onClose={() => setEnlargedPlayer(null)}
        />
      )}

      {/* EDIT TEAM PROFILE & MEDIA MODAL */}
      {showEditModal && isAuthorized && (
        <EditTeamModal
          team={team}
          onClose={() => setShowEditModal(false)}
        />
      )}

      {/* DIGITAL CAPTAIN VERIFICATION CERTIFICATE / PASSPORT MODAL */}
      {selectedCertPlayer && (
        <PlayerCertificateModal
          player={selectedCertPlayer}
          team={team}
          onClose={() => setSelectedCertPlayer(null)}
        />
      )}

      {/* CAPTAIN AUTHENTICATION & IMAGE UPLOAD MODAL */}
      {authPlayerModal && isAuthorized && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xl max-w-md w-full p-6 space-y-4 text-xs text-slate-900">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold font-cabinet flex items-center gap-2">
                <Camera className="w-5 h-5 text-amber-500" />
                Authenticate Player: {authPlayerModal.name}
              </h3>
              <button onClick={() => setAuthPlayerModal(null)} className="w-7 h-7 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center font-bold text-slate-600">
                ✕
              </button>
            </div>

            <form onSubmit={handleConfirmAuthentication} className="space-y-4">
              {/* Photo Upload Box */}
              <div className="space-y-2">
                <label className="block font-semibold uppercase tracking-wider text-[11px] text-slate-600">
                  1. Upload Player Photograph / Headshot
                </label>
                <div className="flex items-center gap-4 p-4 rounded-xl bg-slate-50 border border-slate-200">
                  <img 
                    src={uploadedPhoto || authPlayerModal.photoUrl || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&h=200&q=80"}
                    alt="Player Preview"
                    className="w-16 h-16 rounded-xl object-cover border border-slate-200 shadow-sm"
                    onError={(e) => {
                      e.currentTarget.onerror = null;
                      (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&h=200&q=80';
                    }}
                  />
                  <div className="space-y-1.5 flex-1">
                    <label className="cursor-pointer px-3.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs inline-flex items-center gap-2 shadow-2xs transition-colors">
                      <Upload className="w-3.5 h-3.5 text-amber-300" />
                      Choose Photo
                      <input 
                        type="file" 
                        accept="image/*" 
                        onChange={handleFileUpload} 
                        className="hidden" 
                      />
                    </label>
                    <p className="text-[10px] text-slate-500">
                      PNG, JPG, or WEBP headshot.
                    </p>
                  </div>
                </div>
              </div>

              {/* ID Proof Number */}
              <div className="space-y-1">
                <label className="block font-semibold uppercase tracking-wider text-[11px] text-slate-600">
                  2. Tournament Player ID Number
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. CRIC-2026-IND-8849"
                  value={idProofNum}
                  onChange={e => setIdProofNum(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 font-mono font-medium outline-none focus:bg-white focus:border-amber-500"
                />
              </div>

              {/* Captain Signature Name */}
              <div className="space-y-1">
                <label className="block font-semibold uppercase tracking-wider text-[11px] text-slate-600">
                  3. Authenticating Captain Name
                </label>
                <input
                  type="text"
                  required
                  value={captainSignName}
                  onChange={e => setCaptainSignName(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 font-semibold outline-none focus:bg-white focus:border-amber-500"
                />
              </div>

              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-[11px] text-emerald-800 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>
                  Confirming authenticates that this player is eligible and rostered in compliance with tournament rules.
                </span>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setAuthPlayerModal(null)}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 font-semibold text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-semibold shadow-sm transition-colors"
                >
                  Verify & Authenticate
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ADD / EDIT PLAYER MODAL */}
      {showAddPlayer && isAuthorized && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xl max-w-md w-full p-6 space-y-4 text-xs text-slate-900">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h4 className="font-bold text-base font-cabinet flex items-center gap-2">
                <Plus className="w-4 h-4 text-amber-500" />
                {editingPlayer ? 'Edit Squad Player' : 'Register New Squad Player'}
              </h4>
              <button onClick={() => setShowAddPlayer(false)} className="w-7 h-7 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center font-bold text-slate-600">
                ✕
              </button>
            </div>

            <form onSubmit={handleSavePlayer} className="space-y-3">
              {/* Photo Upload Section inside modal */}
              <div>
                <label className="block font-semibold mb-1 text-slate-700">Player Photo / Headshot</label>
                <div className="flex items-center gap-3 p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <img
                    src={playerFormPhoto || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&h=200&q=80'}
                    alt="Preview"
                    className="w-14 h-14 rounded-xl object-cover border border-slate-200 shadow-sm"
                    onError={(e) => {
                      e.currentTarget.onerror = null;
                      (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&h=200&q=80';
                    }}
                  />
                  <div className="flex-1 space-y-1">
                    <label className="cursor-pointer px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs inline-flex items-center gap-1.5 shadow-2xs transition-colors">
                      <Upload className="w-3.5 h-3.5 text-amber-300" />
                      <span>Select Photo</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={async (e) => {
                          const file = e.target.files && e.target.files[0];
                          if (file) {
                            try {
                              const base64 = await processPlayerPhoto(file);
                              setPlayerFormPhoto(base64);
                            } catch (err) {
                              console.error(err);
                            }
                          }
                        }}
                      />
                    </label>
                    <p className="text-[10px] text-slate-500 font-medium">JPEG or PNG portrait from camera or gallery</p>
                  </div>
                </div>
              </div>

              <div>
                <label className="block font-semibold mb-1 text-slate-700">Player Full Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Jasprit Bumrah"
                  value={playerName}
                  onChange={e => setPlayerName(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 font-semibold outline-none focus:bg-white focus:border-amber-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold mb-1 text-slate-700">Jersey Number</label>
                  <input
                    type="number"
                    min={0}
                    max={999}
                    value={jerseyNum}
                    onChange={e => setJerseyNum(parseInt(e.target.value, 10) || 0)}
                    className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 font-mono font-semibold outline-none focus:bg-white focus:border-amber-500"
                  />
                </div>

                <div>
                  <label className="block font-semibold mb-1 text-slate-700">Player Role</label>
                  <select
                    value={role}
                    onChange={e => setRole(e.target.value as PlayerRole)}
                    className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 font-semibold outline-none focus:bg-white focus:border-amber-500 cursor-pointer"
                  >
                    <option value="pure_batter">Pure Batter</option>
                    <option value="wk_batter">Wicketkeeper Batter</option>
                    <option value="pace_allrounder">Pace All-Rounder</option>
                    <option value="spin_allrounder">Spin All-Rounder</option>
                    <option value="fast_bowler">Fast Bowler</option>
                    <option value="spin_bowler">Spin Bowler</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold mb-1 text-slate-700">Batting Style</label>
                  <select
                    value={battingStyle}
                    onChange={e => setBattingStyle(e.target.value as BattingStyle)}
                    className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 font-semibold outline-none focus:bg-white focus:border-amber-500 cursor-pointer"
                  >
                    <option value="Right-hand Bat">Right-hand Bat</option>
                    <option value="Left-hand Bat">Left-hand Bat</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold mb-1 text-slate-700">Bowling Style</label>
                  <select
                    value={bowlingStyle}
                    onChange={e => setBowlingStyle(e.target.value as BowlingStyle)}
                    className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 font-semibold outline-none focus:bg-white focus:border-amber-500 cursor-pointer"
                  >
                    <option value="Right-arm fast">Right-arm fast</option>
                    <option value="Right-arm fast-medium">Right-arm fast-medium</option>
                    <option value="Left-arm fast">Left-arm fast</option>
                    <option value="Right-arm off-break">Right-arm off-break</option>
                    <option value="Right-arm leg-break">Right-arm leg-break</option>
                    <option value="Left-arm orthodox">Left-arm orthodox</option>
                    <option value="None">None</option>
                  </select>
                </div>
              </div>

              <div className="flex flex-wrap gap-4 pt-2">
                <label className="flex items-center gap-1.5 cursor-pointer font-semibold text-slate-800">
                  <input
                    type="checkbox"
                    checked={isCaptain}
                    onChange={e => setIsCaptain(e.target.checked)}
                    className="rounded text-amber-500"
                  />
                  <span>Captain (C)</span>
                </label>

                <label className="flex items-center gap-1.5 cursor-pointer font-semibold text-slate-800">
                  <input
                    type="checkbox"
                    checked={isViceCaptain}
                    onChange={e => setIsViceCaptain(e.target.checked)}
                    className="rounded text-amber-500"
                  />
                  <span>Vice Captain (VC)</span>
                </label>

                <label className="flex items-center gap-1.5 cursor-pointer font-semibold text-slate-800">
                  <input
                    type="checkbox"
                    checked={isWK}
                    onChange={e => setIsWK(e.target.checked)}
                    className="rounded text-cyan-600"
                  />
                  <span>Wicketkeeper (WK)</span>
                </label>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t">
                <button
                  type="button"
                  onClick={() => setShowAddPlayer(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 font-semibold text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-semibold shadow-sm transition-colors"
                >
                  Save Player
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};
