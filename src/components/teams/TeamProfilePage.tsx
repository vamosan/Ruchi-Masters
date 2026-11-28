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

  const heroAccentColor =
    team.primaryColor && team.primaryColor.toLowerCase() !== '#090909' && team.primaryColor.toLowerCase() !== '#000000'
      ? team.primaryColor
      : '#1d5bff';

  return (
    <div className="space-y-5 pb-12 animate-in fade-in duration-300 text-[#0b0b0f]">
      {/* Role Access Alert Strip (Crisp Matchday Poster Banner) */}
      {isAuthorized ? (
        <div className="px-4 py-2.5 rounded-xl bg-[#0b0b0f] text-[#f4efe6] border-2 border-[#0b0b0f] shadow-[3px_3px_0px_#ff6a17] flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[#ff6a17] shrink-0" />
            <span className="font-bold">
              {currentUser.role === 'admin'
                ? 'Super Admin Mode Active: Edit team info, photos, and all squad members.'
                : `Franchise Captain Authorized: Exclusive management access for ${team.name}.`}
            </span>
          </div>
          <span className="px-2.5 py-0.5 rounded-md bg-[#ff6a17] text-[#0b0b0f] font-mono font-black text-[10px]">
            EDIT ACCESS GRANTED
          </span>
        </div>
      ) : null}

      {/* MATCHDAY POSTER COLOR-BLOCKED SPLIT TEAM HERO (Matches Concept B Mockup) */}
      <div className="relative rounded-2xl overflow-hidden border-[3px] border-[#0b0b0f] shadow-[8px_8px_0px_#0b0b0f] bg-[#0b0b0f] text-white">
        {/* Top Color-Blocked Halftone Band */}
        <div
          className="pointer-events-none absolute inset-x-0 top-0 h-[56%] poster-halftone-light opacity-95"
          style={{ backgroundColor: heroAccentColor }}
        />

        {/* Minimal Top Header Bar */}
        <div className="relative z-20 flex flex-wrap items-center justify-between gap-3 px-5 sm:px-7 py-3.5 border-b-2 border-[#0b0b0f]/40 bg-[#0b0b0f]/80 backdrop-blur-md">
          <button
            onClick={onBack}
            className="inline-flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-white hover:text-[#ff6a17] transition-colors cursor-pointer"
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
              className="px-3 py-1.5 rounded-lg border border-white/20 bg-white/10 hover:bg-white/20 text-white font-bold text-xs outline-none cursor-pointer"
            >
              {teams.map(t => (
                <option key={t.id} value={t.id} className="bg-[#0b0b0f] text-white">
                  {t.name}
                </option>
              ))}
            </select>

            {isAuthorized ? (
              <>
                <button
                  onClick={() => setShowEditModal(true)}
                  className="px-3 py-1.5 rounded-lg bg-white text-[#0b0b0f] hover:bg-[#ff6a17] font-black text-xs flex items-center gap-1.5 transition-all cursor-pointer"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>Edit Team</span>
                </button>
                <label
                  htmlFor="team-direct-photo-upload"
                  className="cursor-pointer px-3 py-1.5 rounded-lg bg-[#ff6a17] hover:bg-white text-[#0b0b0f] font-black text-xs flex items-center gap-1.5 transition-all"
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
                className="px-3 py-1.5 rounded-lg bg-[#ff6a17] hover:bg-white text-[#0b0b0f] text-xs font-black flex items-center gap-1.5 transition-all cursor-pointer"
              >
                <KeyRound className="w-3.5 h-3.5" />
                <span>Captain Login</span>
              </button>
            )}
          </div>
        </div>

        {/* Main Hero Split: Poster Club Identity Left + Orange-Backed Sticker Squad Photo Right */}
        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 items-center gap-6 px-5 sm:px-8 py-6 sm:py-8">
          {/* LEFT COLUMN (6 Cols): Rotated Season Stamp + Giant Condensed Team Name + Crisp Info Chips */}
          <div className="lg:col-span-6 space-y-5">
            <div className="relative flex items-center gap-4">
              {/* Rotated Circular Orange Season Stamp */}
              <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-[#ff6a17] text-[#0b0b0f] border-[3px] border-[#0b0b0f] shadow-[4px_4px_0px_#0b0b0f] -rotate-12 flex flex-col items-center justify-center shrink-0 select-none">
                <span className="text-[8px] font-black uppercase tracking-widest leading-none">EST.</span>
                <span className="font-stadium text-[26px] sm:text-[32px] leading-none mt-0.5">
                  {String(team.establishedYear || 2022).slice(-2)}
                </span>
              </div>

              <div className="min-w-0">
                <h1 className="font-stadium text-white text-[52px] sm:text-[72px] lg:text-[84px] leading-[0.86] drop-shadow-[4px_4px_0px_#0b0b0f]">
                  {team.name}
                </h1>
                {team.slogan && (
                  <p className="text-xs font-bold text-white/80 mt-1">{team.slogan}</p>
                )}
              </div>
            </div>

            {/* Crisp High-Contrast Team Profile Chips (Captain, VC, Trophy Cabinet, Home Ground, Squad) */}
            <div className="flex flex-wrap gap-2 pt-1">
              <span className="px-3.5 py-2 rounded-full bg-[#0b0b0f] border-2 border-white/85 text-xs sm:text-[13px] font-bold text-white inline-flex items-center gap-1.5">
                <span className="text-[#ff6a17] uppercase font-black text-[10px] tracking-wider">Captain:</span>
                <span>{captain?.name || 'TBD'}</span>
              </span>

              <span className="px-3.5 py-2 rounded-full bg-[#0b0b0f] border-2 border-white/85 text-xs sm:text-[13px] font-bold text-white inline-flex items-center gap-1.5">
                <span className="text-[#ff6a17] uppercase font-black text-[10px] tracking-wider">VC:</span>
                <span>{viceCaptain?.name || 'TBD'}</span>
              </span>

              <span className="px-3.5 py-2 rounded-full bg-[#0b0b0f] border-2 border-white/85 text-xs sm:text-[13px] font-bold text-white inline-flex items-center gap-1.5">
                <Trophy className={`w-3.5 h-3.5 ${hasTrophies ? 'text-amber-400' : 'text-[#ff6a17]'}`} />
                <span>{trophySummary}</span>
              </span>

              <span className="px-3.5 py-2 rounded-full bg-[#0b0b0f] border-2 border-white/85 text-xs sm:text-[13px] font-bold text-white inline-flex items-center gap-1.5">
                <span className="text-[#ff6a17] uppercase font-black text-[10px] tracking-wider">Home Ground:</span>
                <span>{team.homeGround || 'TBD'}</span>
              </span>

              <span className="px-3.5 py-2 rounded-full bg-[#ff6a17] border-2 border-[#0b0b0f] text-xs sm:text-[13px] font-black text-[#0b0b0f] inline-flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5" />
                <span>{team.players.length} Players ({verifiedCount} Verified)</span>
              </span>
            </div>

            {(team.website || team.instagram) && (
              <div className="flex items-center gap-3 text-xs pt-1">
                {team.website && (
                  <a
                    href={team.website.startsWith('http') ? team.website : 'https://' + team.website}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3 py-1 rounded-full bg-white text-[#0b0b0f] hover:bg-[#ff6a17] font-black uppercase tracking-wider transition-colors"
                  >
                    Website ↗
                  </a>
                )}
                {team.instagram && (
                  <a
                    href={team.instagram.startsWith('http') ? team.instagram : 'https://instagram.com/' + team.instagram.replace('@', '')}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3 py-1 rounded-full bg-white text-[#0b0b0f] hover:bg-[#ff6a17] font-black uppercase tracking-wider transition-colors"
                  >
                    Instagram ↗
                  </a>
                )}
              </div>
            )}
          </div>

          {/* RIGHT COLUMN (6 Cols): Orange-Backed Sticker Squad Photo with Interactive Drag/Slide/Fit */}
          <div className="lg:col-span-6 relative">
            {/* Vibrant Orange Angled Backing Block (Concept B Signature) */}
            <div className="pointer-events-none absolute -inset-2 rounded-2xl bg-[#ff6a17] rotate-[1.8deg] border-[3px] border-[#0b0b0f] shadow-[6px_6px_0px_#0b0b0f]" />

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
              className={`relative rounded-xl min-h-[250px] sm:min-h-[310px] lg:min-h-[340px] overflow-hidden group bg-[#0b0b0f] border-[3px] border-[#0b0b0f] ${
                isAdjustingPhoto ? 'cursor-grab active:cursor-grabbing touch-none select-none ring-4 ring-[#ff6a17]' : 'cursor-pointer'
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

              {isAdjustingPhoto ? (
                <>
                  <div
                    onClick={(e) => e.stopPropagation()}
                    className="absolute top-3 left-1/2 -translate-x-1/2 z-20 px-3 py-1 rounded-full bg-[#0b0b0f]/90 border-2 border-[#ff6a17] text-[11px] font-bold text-white flex items-center gap-1.5 whitespace-nowrap shadow-lg"
                  >
                    <Move className="w-3.5 h-3.5 text-[#ff6a17]" />
                    <span>Drag photo or slide below to fit everyone</span>
                  </div>

                  <div
                    onClick={(e) => e.stopPropagation()}
                    onPointerDown={(e) => e.stopPropagation()}
                    className="absolute bottom-3 left-3 right-3 z-20 p-3 rounded-xl bg-[#0b0b0f]/95 backdrop-blur-md border-2 border-white/20 shadow-2xl space-y-2.5 cursor-default"
                  >
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-[11px] text-slate-200">
                      <label className="flex items-center gap-2">
                        <span className="w-14 shrink-0 font-bold text-slate-300">Left–Right</span>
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
                        <span className="w-14 shrink-0 font-bold text-slate-300">Up–Down</span>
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
                        <span className="w-10 shrink-0 font-bold text-slate-300">Zoom</span>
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

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-white/15">
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setPhotoFit(photoFit === 'cover' ? 'contain' : 'cover');
                            if (photoFit === 'cover') setPhotoZoom(1);
                          }}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-black flex items-center gap-1 border transition-colors cursor-pointer ${
                            photoFit === 'contain'
                              ? 'bg-[#ff6a17] text-[#0b0b0f] border-[#ff6a17]'
                              : 'bg-white/10 hover:bg-white/20 text-white border-white/20'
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
                          className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-slate-200 text-[11px] font-bold flex items-center gap-1 border border-white/20 cursor-pointer"
                        >
                          <RotateCcw className="w-3 h-3" />
                          <span>Reset</span>
                        </button>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={handleCancelPhotoFrame}
                          className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-slate-200 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                        >
                          <X className="w-3 h-3" />
                          <span>Cancel</span>
                        </button>
                        <button
                          type="button"
                          onClick={handleSavePhotoFrame}
                          className="px-3 py-1 rounded-lg bg-[#ff6a17] hover:bg-white text-[#0b0b0f] text-[11px] font-black flex items-center gap-1 cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>Save Position</span>
                        </button>
                      </div>
                    </div>
                  </div>
                </>
              ) : (
                <div className="absolute bottom-3 right-3 z-10 flex items-center gap-2">
                  {isAuthorized && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setIsAdjustingPhoto(true);
                      }}
                      className="px-3 py-1.5 rounded-full bg-[#0b0b0f]/90 hover:bg-[#ff6a17] text-white hover:text-[#0b0b0f] border-2 border-white/30 text-[11px] font-black flex items-center gap-1.5 transition-all cursor-pointer"
                    >
                      <Move className="w-3.5 h-3.5" />
                      <span>Move / Fit Pic</span>
                    </button>
                  )}

                  <span className="px-3 py-1.5 rounded-full bg-[#0b0b0f]/90 border-2 border-white/30 text-[11px] font-black text-white flex items-center gap-1.5">
                    <Camera className="w-3.5 h-3.5 text-[#ff6a17]" />
                    <span>{isAuthorized ? 'Change Photo' : 'Captain Login'}</span>
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* PROFILE NAVIGATION TABS (Bold Ink-Bordered Poster Pills) */}
      <div className="flex items-center gap-2 border-b-2 border-[#0b0b0f] pb-3 overflow-x-auto no-scrollbar">
        <button
          onClick={() => setActiveTabKey('squad')}
          className={'px-4 py-2 rounded-full font-black uppercase tracking-wider text-xs border-2 border-[#0b0b0f] transition-all flex items-center gap-2 shrink-0 cursor-pointer ' + (
            activeTabKey === 'squad'
              ? 'bg-[#0b0b0f] text-[#f4efe6] shadow-[3px_3px_0px_#ff6a17]'
              : 'bg-white text-[#0b0b0f] hover:bg-[#ff6a17]'
          )}
        >
          <Users className="w-4 h-4" />
          <span>Squad Roster ({team.players.length})</span>
        </button>

        <button
          onClick={() => setActiveTabKey('overview')}
          className={'px-4 py-2 rounded-full font-black uppercase tracking-wider text-xs border-2 border-[#0b0b0f] transition-all flex items-center gap-2 shrink-0 cursor-pointer ' + (
            activeTabKey === 'overview'
              ? 'bg-[#0b0b0f] text-[#f4efe6] shadow-[3px_3px_0px_#ff6a17]'
              : 'bg-white text-[#0b0b0f] hover:bg-[#ff6a17]'
          )}
        >
          <Info className="w-4 h-4" />
          <span>Team Overview &amp; Captain</span>
        </button>

        <button
          onClick={() => setActiveTabKey('matches')}
          className={'px-4 py-2 rounded-full font-black uppercase tracking-wider text-xs border-2 border-[#0b0b0f] transition-all flex items-center gap-2 shrink-0 cursor-pointer ' + (
            activeTabKey === 'matches'
              ? 'bg-[#0b0b0f] text-[#f4efe6] shadow-[3px_3px_0px_#ff6a17]'
              : 'bg-white text-[#0b0b0f] hover:bg-[#ff6a17]'
          )}
        >
          <Calendar className="w-4 h-4" />
          <span>Schedule &amp; Results ({teamMatches.length})</span>
        </button>

        <button
          onClick={() => setActiveTabKey('media')}
          className={'px-4 py-2 rounded-full font-black uppercase tracking-wider text-xs border-2 border-[#0b0b0f] transition-all flex items-center gap-2 shrink-0 cursor-pointer ' + (
            activeTabKey === 'media'
              ? 'bg-[#0b0b0f] text-[#f4efe6] shadow-[3px_3px_0px_#ff6a17]'
              : 'bg-white text-[#0b0b0f] hover:bg-[#ff6a17]'
          )}
        >
          <Camera className="w-4 h-4" />
          <span>Team Photos &amp; Colors</span>
        </button>
      </div>

      {/* TAB 1: SQUAD ROSTER (BRIGHT HOLOGRAPHIC COLLECTIBLE TRADING CARDS) */}
      {activeTabKey === 'squad' && (
        <div className="space-y-6">
          
          {/* Carousel / Filter Toolbar (Poster Style) */}
          <div className="poster-card bg-white p-4 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="font-stadium text-[32px] sm:text-[38px] text-[#0b0b0f] flex items-center gap-2.5 leading-none">
                  <span>Squad Roster</span>
                  <span className="px-2.5 py-0.5 rounded-full bg-[#ff6a17] text-[#0b0b0f] border-2 border-[#0b0b0f] text-xs font-mono font-black">
                    {filteredPlayers.length}
                  </span>
                </h2>
                <p className="text-xs font-semibold text-[#575252] mt-1">
                  Scroll horizontally or click Prev / Next · Tap any holographic card for full stats &amp; photo positioning
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {squadLayout === 'carousel' && (
                  <div className="flex items-center gap-1.5 mr-1">
                    <button
                      type="button"
                      onClick={() => scrollCarousel('prev')}
                      aria-label="Previous Players"
                      className="w-9 h-9 rounded-full border-2 border-[#0b0b0f] bg-white hover:bg-[#0b0b0f] hover:text-white text-[#0b0b0f] flex items-center justify-center transition-colors cursor-pointer"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => scrollCarousel('next')}
                      aria-label="Next Players"
                      className="w-9 h-9 rounded-full border-2 border-[#0b0b0f] bg-[#ff6a17] hover:bg-[#0b0b0f] text-[#0b0b0f] hover:text-white flex items-center justify-center transition-colors cursor-pointer"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                )}

                <div className="flex items-center bg-[#f4efe6] p-0.5 rounded-xl border-2 border-[#0b0b0f]">
                  <button
                    type="button"
                    onClick={() => setSquadLayout('carousel')}
                    className={`px-2.5 py-1 rounded-lg text-xs font-black flex items-center gap-1 cursor-pointer transition-all ${
                      squadLayout === 'carousel' ? 'bg-[#0b0b0f] text-white' : 'text-[#575252]'
                    }`}
                  >
                    <GalleryHorizontalEnd className="w-3.5 h-3.5" />
                    <span>Slider</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSquadLayout('grid')}
                    className={`px-2.5 py-1 rounded-lg text-xs font-black flex items-center gap-1 cursor-pointer transition-all ${
                      squadLayout === 'grid' ? 'bg-[#0b0b0f] text-white' : 'text-[#575252]'
                    }`}
                  >
                    <LayoutGrid className="w-3.5 h-3.5" />
                    <span>Grid</span>
                  </button>
                </div>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-3 border-t border-[#0b0b0f]/10">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-[#575252] absolute left-3.5 top-2.5" />
                <input
                  type="text"
                  placeholder="Search player by name, jersey #, or tournament ID..."
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 rounded-xl border-2 border-[#0b0b0f] bg-[#f4efe6]/50 focus:bg-white text-[#0b0b0f] placeholder-[#736e6e] outline-none font-bold text-xs transition-colors"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2 text-xs">
                <select
                  value={roleFilter}
                  onChange={e => setRoleFilter(e.target.value)}
                  className="border-2 border-[#0b0b0f] bg-[#f4efe6] rounded-xl px-3 py-2 text-[#0b0b0f] font-bold outline-none cursor-pointer"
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
                  className="border-2 border-[#0b0b0f] bg-[#f4efe6] rounded-xl px-3 py-2 text-[#0b0b0f] font-bold outline-none cursor-pointer"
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
                    className="px-3.5 py-2 rounded-xl bg-[#ff6a17] hover:bg-[#0b0b0f] text-[#0b0b0f] hover:text-white border-2 border-[#0b0b0f] font-black text-xs uppercase tracking-wider flex items-center gap-1.5 transition-all cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Add Player</span>
                  </button>
                ) : (
                  <button
                    onClick={() => openAuthModal(team.id)}
                    className="px-3.5 py-2 rounded-xl bg-[#0b0b0f] hover:bg-[#ff6a17] text-white hover:text-[#0b0b0f] border-2 border-[#0b0b0f] font-black text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <Lock className="w-3.5 h-3.5" />
                    <span>Captain Auth</span>
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Horizontal Scrollable Holographic Collectible Trading-Card Deck */}
          <div className="relative">
            <div
              ref={carouselRef}
              className={
                squadLayout === 'carousel'
                  ? 'flex gap-5 overflow-x-auto snap-x snap-mandatory scroll-smooth pb-4 pt-1 px-0.5'
                  : 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5'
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
                      ? 'w-[285px] sm:w-[305px] shrink-0 snap-start'
                      : 'w-full'
                  }
                >
                  <HoloTiltCard
                    isSpecial={player.isCaptain}
                    className="h-full cursor-pointer group"
                    onClick={() => setEnlargedPlayer(player)}
                  >
                    {/* Concept B Bright Holographic Collectible Trading Card */}
                    <div
                      className={`h-full poster-holo-card ${
                        player.isCaptain ? 'poster-holo-card-captain' : ''
                      }`}
                    >
                      <div className="bg-white text-[#0b0b0f] rounded-[12px] overflow-hidden flex flex-col justify-between h-full border-2 border-[#0b0b0f]">
                        {/* Upper Bright Trading-Card Stage: Giant Jersey # Left + Portrait Right */}
                        <div className="relative h-52 bg-gradient-to-br from-[#faf8f5] via-white to-[#eef2ff] poster-halftone overflow-hidden">
                          {/* Top Role / Captain Badges */}
                          <div className="absolute top-2.5 left-2.5 right-2.5 z-20 flex items-center justify-between gap-1">
                            <div className="flex items-center gap-1">
                              {player.isCaptain && (
                                <span className="px-2 py-0.5 rounded bg-[#ff6a17] text-[#0b0b0f] border border-[#0b0b0f] text-[9px] font-black uppercase">
                                  Captain
                                </span>
                              )}
                              {player.isViceCaptain && !player.isCaptain && (
                                <span className="px-2 py-0.5 rounded bg-[#1d5bff] text-white border border-[#0b0b0f] text-[9px] font-black uppercase">
                                  VC
                                </span>
                              )}
                              {player.isWicketKeeper && (
                                <span className="px-2 py-0.5 rounded bg-[#7c2ae8] text-white border border-[#0b0b0f] text-[9px] font-black uppercase">
                                  WK
                                </span>
                              )}
                              <span className="px-2 py-0.5 rounded bg-[#0b0b0f] text-white text-[9px] font-mono font-bold uppercase">
                                {getRoleShortLabel(player.role)}
                              </span>
                            </div>

                            {player.isAuthenticated && (
                              <span
                                className="w-5 h-5 rounded-full bg-emerald-500 text-white border border-[#0b0b0f] flex items-center justify-center text-[10px] font-black"
                                title="Verified Player"
                              >
                                ✓
                              </span>
                            )}
                          </div>

                          {/* Giant Bold Jersey Number Left */}
                          <div className="absolute left-3 bottom-2 z-10 select-none">
                            <div className="font-stadium text-[84px] leading-[0.82] text-[#0b0b0f] tracking-tighter">
                              {paddedJersey}
                            </div>
                          </div>

                          {/* Framed Player Portrait Right */}
                          <div className="absolute right-0 bottom-0 top-6 w-[62%] overflow-hidden">
                            <img
                              src={player.photoUrl || player.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=500&h=600&q=80'}
                              alt={player.name}
                              style={{
                                objectPosition: `${player.photoPosX ?? 50}% ${player.photoPosY ?? 20}%`,
                                transform: `scale(${player.photoZoom ?? 1})`,
                                transformOrigin: `${player.photoPosX ?? 50}% ${player.photoPosY ?? 20}%`,
                              }}
                              className="w-full h-full object-cover rounded-tl-2xl border-t-2 border-l-2 border-[#0b0b0f] shadow-md transition-transform duration-500"
                              onError={(e) => {
                                e.currentTarget.onerror = null;
                                (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=500&h=600&q=80';
                              }}
                            />
                          </div>
                        </div>

                        {/* Bold Ink Black Nameplate Banner */}
                        <div className="bg-[#0b0b0f] text-white px-3.5 py-2.5 border-t-2 border-[#0b0b0f]">
                          <h3 className="font-stadium text-[25px] leading-none tracking-wide truncate text-white group-hover:text-[#ff6a17] transition-colors">
                            {player.name}
                          </h3>
                        </div>

                        {/* Crisp 3-Column Trading-Card Stat Strip */}
                        <div className="grid grid-cols-3 divide-x-2 divide-white/15 bg-[#0b0b0f] text-white text-center py-2.5 border-t border-white/15">
                          <div className="px-1">
                            <div className="font-stadium text-[26px] leading-none">{player.matchesPlayed ?? 0}</div>
                            <div className="text-[9px] font-bold uppercase tracking-widest text-slate-400 mt-1">MAT</div>
                          </div>
                          <div className="px-1">
                            <div className="font-stadium text-[26px] text-[#ff6a17] leading-none">
                              {isBowler ? (player.wicketsTaken || 0) : (player.runsScored || 0)}
                            </div>
                            <div className="text-[9px] font-bold uppercase tracking-widest text-slate-400 mt-1">
                              {isBowler ? 'WKTS' : 'RUNS'}
                            </div>
                          </div>
                          <div className="px-1">
                            <div className="font-stadium text-[26px] text-[#f4efe6] leading-none">
                              {isBowler ? (player.economy ? player.economy.toFixed(1) : '0.0') : Math.round(player.strikeRate || 0)}
                            </div>
                            <div className="text-[9px] font-bold uppercase tracking-widest text-slate-400 mt-1">
                              {isBowler ? 'ECON' : 'SR'}
                            </div>
                          </div>
                        </div>

                        {/* Compact Secondary Stats + Footer Actions */}
                        <div
                          className="px-3.5 py-2.5 bg-[#f4efe6] border-t-2 border-[#0b0b0f] flex items-center justify-between gap-2 text-xs"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <button
                            onClick={() => setEnlargedPlayer(player)}
                            className="text-[11px] font-black uppercase tracking-wider text-[#0b0b0f] hover:text-[#ff6a17] transition-colors cursor-pointer"
                          >
                            Card · HS {player.highestScore || 0}
                          </button>

                          <div className="flex items-center gap-1">
                            <button
                              onClick={() => setSelectedCertPlayer(player)}
                              className="px-2 py-0.5 rounded bg-white hover:bg-[#0b0b0f] text-[#0b0b0f] hover:text-white text-[10px] font-black border border-[#0b0b0f] transition-colors cursor-pointer"
                              title="View Official Player ID"
                            >
                              ID
                            </button>

                            {isAuthorized && (
                              <>
                                <label
                                  htmlFor={'direct-photo-' + player.id}
                                  className="cursor-pointer p-1 rounded bg-white hover:bg-[#ff6a17] text-[#0b0b0f] border border-[#0b0b0f] transition-all"
                                  title="Upload or change player photo"
                                >
                                  <Camera className="w-3 h-3" />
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
                                  className="p-1 rounded bg-white hover:bg-[#1d5bff] text-[#0b0b0f] hover:text-white border border-[#0b0b0f] transition-all cursor-pointer"
                                  title="Edit & Position Player Photo"
                                >
                                  <Edit3 className="w-3 h-3" />
                                </button>

                                <button
                                  onClick={() => {
                                    if (window.confirm(`Are you sure you want to remove ${player.name} from ${team.name}?`)) {
                                      deletePlayer(team.id, player.id);
                                    }
                                  }}
                                  className="p-1 rounded bg-rose-100 hover:bg-rose-600 text-rose-700 hover:text-white border border-rose-700 transition-all cursor-pointer"
                                  title="Delete Player from Squad"
                                >
                                  <Trash2 className="w-3 h-3" />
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

          {/* CLUB REELS & VIDEOS SOCIAL FEED (Bold Color-Blocked Poster Frames) */}
          <div className="poster-card bg-white p-5 sm:p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b-2 border-[#0b0b0f]/15 pb-4">
              <div>
                <span className="inline-block px-2.5 py-0.5 rounded bg-[#ff6a17] text-[#0b0b0f] border border-[#0b0b0f] text-[10px] font-black uppercase tracking-widest">
                  Match Highlights &amp; Clips
                </span>
                <h3 className="font-stadium text-[32px] sm:text-[40px] text-[#0b0b0f] flex items-center gap-2 mt-1 leading-none">
                  <Video className="w-6 h-6 text-[#1d5bff]" />
                  <span>Reels &amp; Videos</span>
                </h3>
                <p className="text-xs font-semibold text-[#575252] mt-1">
                  Watch YouTube match highlights and Instagram reels shared by {team.name}.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {team.instagram && (
                  <a
                    href={team.instagram.startsWith('http') ? team.instagram : 'https://instagram.com/' + team.instagram.replace('@', '')}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3.5 py-1.5 rounded-full bg-[#ff2e88] hover:bg-[#0b0b0f] text-white border-2 border-[#0b0b0f] text-xs font-black uppercase inline-flex items-center gap-1.5 transition-colors"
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
                    className="px-3.5 py-1.5 rounded-full bg-[#1d5bff] hover:bg-[#0b0b0f] text-white border-2 border-[#0b0b0f] text-xs font-black uppercase inline-flex items-center gap-1.5 transition-colors"
                  >
                    <span>Facebook</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
                {!isAuthorized && (
                  <button
                    type="button"
                    onClick={() => openAuthModal(team.id)}
                    className="px-3.5 py-1.5 rounded-full bg-[#ff6a17] hover:bg-[#0b0b0f] text-[#0b0b0f] hover:text-white border-2 border-[#0b0b0f] text-xs font-black uppercase inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Captain Login to Post</span>
                  </button>
                )}
              </div>
            </div>

            {isAuthorized && (
              <form onSubmit={handleAddTeamSocialPost} className="p-3.5 rounded-xl bg-[#f4efe6] border-2 border-[#0b0b0f] space-y-2.5">
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                  <input
                    type="url"
                    required
                    value={socialPostUrl}
                    onChange={(e) => { setSocialPostUrl(e.target.value); setSocialPostError(''); }}
                    placeholder="Paste YouTube video/Shorts or Instagram post/Reel URL..."
                    className="sm:col-span-6 px-3 py-2 rounded-lg bg-white border-2 border-[#0b0b0f] text-xs text-[#0b0b0f] font-semibold placeholder-[#736e6e] outline-none"
                  />
                  <input
                    type="text"
                    value={socialPostTitle}
                    onChange={(e) => setSocialPostTitle(e.target.value)}
                    placeholder="Caption or match title (optional)"
                    className="sm:col-span-4 px-3 py-2 rounded-lg bg-white border-2 border-[#0b0b0f] text-xs text-[#0b0b0f] font-semibold placeholder-[#736e6e] outline-none"
                  />
                  <button
                    type="submit"
                    className="sm:col-span-2 px-3 py-2 rounded-lg bg-[#ff6a17] hover:bg-[#0b0b0f] text-[#0b0b0f] hover:text-white border-2 border-[#0b0b0f] text-xs font-black uppercase flex items-center justify-center gap-1 cursor-pointer transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Video</span>
                  </button>
                </div>
                {socialPostError && (
                  <p className="text-[11px] text-rose-600 font-bold">{socialPostError}</p>
                )}
              </form>
            )}

            {team.socialFeed && team.socialFeed.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {team.socialFeed.map((post, idx) => {
                  const yt = parseYouTubeUrl(post.url);
                  const ig = parseInstagramUrl(post.url);
                  const frameColors = ['#1d5bff', '#ff6a17', '#7c2ae8', '#ff2e88'];
                  const frameBg = frameColors[idx % frameColors.length];
                  return (
                    <div
                      key={post.id}
                      className="rounded-xl p-1.5 border-[2.5px] border-[#0b0b0f] shadow-[4px_4px_0px_#0b0b0f] flex flex-col justify-between"
                      style={{ backgroundColor: frameBg }}
                    >
                      <div className="rounded-lg overflow-hidden bg-[#0b0b0f] flex-1 flex flex-col justify-between">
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
                              scrolling="no"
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

                        <div className="px-3.5 py-2.5 flex items-center justify-between gap-2 bg-[#0b0b0f] text-white">
                          <div className="min-w-0">
                            <div className="text-[10px] font-black uppercase tracking-wider text-[#ff6a17]">
                              {post.platform === 'youtube' ? 'YouTube' : 'Instagram'}
                              {post.addedAt ? ` · ${post.addedAt}` : ''}
                            </div>
                            <div className="font-stadium text-[19px] leading-tight text-white truncate">
                              {post.title || 'Club Highlight'}
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            <a
                              href={post.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="p-1.5 rounded-lg bg-white/10 hover:bg-[#ff6a17] text-white hover:text-[#0b0b0f] transition-colors"
                              title="Open Original Post"
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                            </a>
                            {isAuthorized && (
                              <button
                                type="button"
                                onClick={() => handleRemoveTeamSocialPost(post.id)}
                                className="p-1.5 rounded-lg bg-rose-500/20 hover:bg-rose-500 text-rose-200 hover:text-white transition-colors cursor-pointer"
                                title="Remove from feed"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="py-8 px-4 rounded-xl border-2 border-dashed border-[#0b0b0f]/25 bg-[#f4efe6]/60 text-center space-y-2">
                <p className="font-stadium text-[24px] text-[#0b0b0f] leading-none">
                  No match reels or highlight videos added yet
                </p>
                <p className="text-xs font-semibold text-[#575252] max-w-md mx-auto">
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
