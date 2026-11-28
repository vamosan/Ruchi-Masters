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
  ExternalLink,
  GripVertical,
  Award,
  Sparkles,
  Image as ImageIcon,
  ArrowUpDown,
  Flame,
  Zap,
  Target,
  TrendingUp
} from 'lucide-react';
import { Team, Player, PlayerRole, BattingStyle, BowlingStyle, TeamSocialPost, TeamTitleEntry } from '../../types/cricket';
import { useTournament } from '../../context/TournamentContext';
import { processPlayerPhoto, processBannerPhoto, processLogoPhoto } from '../../utils/imageUtils';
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

  const [activeTabKey, setActiveTabKey] = useState<'squad' | 'stats' | 'titles' | 'overview' | 'matches' | 'media'>('squad');
  const [clubStatCategory, setClubStatCategory] = useState<'runs' | 'wickets' | 'mvp' | 'boundaries'>('runs');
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
  const [showAddVideoForm, setShowAddVideoForm] = useState(false);

  // Drag-and-Drop Player Order & Carousel Scroll State
  const [isReorderMode, setIsReorderMode] = useState(false);
  const [draggedPlayerId, setDraggedPlayerId] = useState<string | null>(null);
  const [dragOverPlayerId, setDragOverPlayerId] = useState<string | null>(null);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [brokenPhotoIds, setBrokenPhotoIds] = useState<Record<string, boolean>>({});

  // Titles & History Form State
  const [showAddTitleForm, setShowAddTitleForm] = useState(false);
  const [titleName, setTitleName] = useState('');
  const [titleYear, setTitleYear] = useState(String(new Date().getFullYear()));
  const [titleTournament, setTitleTournament] = useState('');
  const [titleResult, setTitleResult] = useState<TeamTitleEntry['result']>('champion');
  const [titleOpponent, setTitleOpponent] = useState('');
  const [titleCaptain, setTitleCaptain] = useState('');
  const [titleNotes, setTitleNotes] = useState('');
  const [titlePhoto, setTitlePhoto] = useState('');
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

  // Combined Titles & History (Official Hall of Fame + Club Custom History)
  const combinedTitles = useMemo(() => {
    const normalizedName = team.name.trim().toLowerCase();
    const official: (TeamTitleEntry & { isOfficial?: boolean })[] = [];

    hallOfFame.forEach((h) => {
      if (h.championTeamId === team.id || h.championTeamName.trim().toLowerCase() === normalizedName) {
        official.push({
          id: `hof-champ-${h.id}`,
          title: `${h.editionName || 'Ruchi Masters T20'} Champions`,
          year: String(h.year),
          tournament: h.editionName || 'Ruchi Masters T20',
          result: 'champion',
          opponent: h.runnerUpTeamName ? `Defeated ${h.runnerUpTeamName}${h.margin ? ` (${h.margin})` : ''}` : h.margin,
          captain: h.captainName,
          notes: h.highestRunScorer ? `Top Scorer: ${h.highestRunScorer}` : h.story || undefined,
          photoUrl: h.trophyPhotoUrl,
          isOfficial: true,
        });
      } else if (h.runnerUpTeamName && h.runnerUpTeamName.trim().toLowerCase() === normalizedName) {
        official.push({
          id: `hof-ru-${h.id}`,
          title: `${h.editionName || 'Ruchi Masters T20'} Finalists`,
          year: String(h.year),
          tournament: h.editionName || 'Ruchi Masters T20',
          result: 'runner_up',
          opponent: `Final vs ${h.championTeamName}`,
          isOfficial: true,
        });
      }
    });

    const custom = (team.titlesHistory || []).map(item => ({ ...item, isOfficial: false }));
    return [...custom, ...official].sort((a, b) => Number(b.year || 0) - Number(a.year || 0));
  }, [team.id, team.name, team.titlesHistory, hallOfFame]);

  // Trophy Cabinet honors (custom club overrides + Titles History + Hall of Fame records)
  const { trophySummary, hasTrophies, championshipCount, runnerUpCount } = useMemo(() => {
    const champs = combinedTitles.filter(t => t.result === 'champion');
    const runnerUps = combinedTitles.filter(t => t.result === 'runner_up');

    if (team.trophyCabinet && team.trophyCabinet.trim() && combinedTitles.length === 0) {
      return {
        trophySummary: team.trophyCabinet.trim(),
        hasTrophies: true,
        championshipCount: 1,
        runnerUpCount: 0,
      };
    }

    const badges: string[] = [];
    if (champs.length > 0) {
      badges.push(champs.length === 1 ? `1 TITLE (${champs[0].year})` : `${champs.length}× CHAMPIONS`);
    }
    if (runnerUps.length > 0 && champs.length === 0) {
      badges.push(`${runnerUps.length}× RUNNER-UP`);
    }
    if (badges.length === 0 && combinedTitles.length > 0) {
      badges.push(`${combinedTitles.length} HONORS`);
    }

    return {
      trophySummary: badges.length > 0 ? badges.join(' · ') : '0 TITLES',
      hasTrophies: combinedTitles.length > 0,
      championshipCount: champs.length,
      runnerUpCount: runnerUps.length,
    };
  }, [team.trophyCabinet, combinedTitles]);

  // Filter matches involving this club
  const teamMatches = matches.filter(m => m.teamAId === team.id || m.teamBId === team.id);
  const verifiedCount = team.players.filter(p => p.isAuthenticated).length;
  const hasImageCrest = Boolean(team.logo && (team.logo.startsWith('http') || team.logo.startsWith('data:')));

  const nameScale = team.nameScale ?? 1.15;
  const heroPhotoStyle: 'framed' | 'background' = team.heroPhotoStyle || 'background';

  const handleStepNameScale = (delta: number) => {
    if (!isAuthorized) return;
    const next = Number(Math.max(0.75, Math.min(1.65, nameScale + delta)).toFixed(2));
    updateTeam({ ...team, nameScale: next });
  };

  const handleToggleHeroPhotoStyle = () => {
    if (!isAuthorized) return;
    updateTeam({
      ...team,
      heroPhotoStyle: heroPhotoStyle === 'background' ? 'framed' : 'background',
    });
  };

  const handleDirectTeamLogo = async (file: File) => {
    try {
      const base64 = await processLogoPhoto(file);
      updateTeam({ ...team, logo: base64 });
    } catch (err) {
      console.error(err);
      alert('Could not upload team logo. Please choose a PNG or JPG image.');
    }
  };

  // Mouse wheel horizontal scrolling & progress tracking for Squad Carousel
  useEffect(() => {
    const el = carouselRef.current;
    if (!el || squadLayout !== 'carousel' || activeTabKey !== 'squad') return;

    const updateProgress = () => {
      const maxScroll = el.scrollWidth - el.clientWidth;
      setScrollProgress(maxScroll > 0 ? Math.round((el.scrollLeft / maxScroll) * 100) : 0);
    };

    const handleWheel = (e: WheelEvent) => {
      const maxScroll = el.scrollWidth - el.clientWidth;
      if (maxScroll <= 0) return;
      if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
        const atStart = el.scrollLeft <= 1 && e.deltaY < 0;
        const atEnd = el.scrollLeft >= maxScroll - 1 && e.deltaY > 0;
        if (!atStart && !atEnd) {
          e.preventDefault();
          el.scrollLeft += e.deltaY * 1.15;
          updateProgress();
        }
      }
    };

    updateProgress();
    el.addEventListener('wheel', handleWheel, { passive: false });
    el.addEventListener('scroll', updateProgress, { passive: true });
    return () => {
      el.removeEventListener('wheel', handleWheel);
      el.removeEventListener('scroll', updateProgress);
    };
  }, [squadLayout, activeTabKey, team.id, team.players.length]);

  const handleScrubCarousel = (pct: number) => {
    const el = carouselRef.current;
    if (!el) return;
    const maxScroll = el.scrollWidth - el.clientWidth;
    if (maxScroll > 0) {
      el.scrollLeft = (pct / 100) * maxScroll;
      setScrollProgress(pct);
    }
  };

  const getBaseSortedPlayers = (playersList: Player[]) => {
    if (team.useCustomPlayerOrder) return [...playersList];
    return [...playersList].sort((a, b) => {
      if (a.isCaptain && !b.isCaptain) return -1;
      if (!a.isCaptain && b.isCaptain) return 1;
      if (a.isViceCaptain && !b.isViceCaptain) return -1;
      if (!a.isViceCaptain && b.isViceCaptain) return 1;
      return ((b.mvpPoints || 0) - (a.mvpPoints || 0)) || ((b.runsScored || 0) - (a.runsScored || 0));
    });
  };

  const handleReorderPlayers = (sourceId: string, targetId: string) => {
    if (!isAuthorized || !sourceId || !targetId || sourceId === targetId) return;
    const ordered = getBaseSortedPlayers(team.players);
    const fromIdx = ordered.findIndex(p => p.id === sourceId);
    const toIdx = ordered.findIndex(p => p.id === targetId);
    if (fromIdx === -1 || toIdx === -1) return;
    const [moved] = ordered.splice(fromIdx, 1);
    ordered.splice(toIdx, 0, moved);
    updateTeam({
      ...team,
      players: ordered,
      useCustomPlayerOrder: true,
    });
  };

  const handleNudgePlayer = (playerId: string, delta: -1 | 1) => {
    if (!isAuthorized) return;
    const ordered = getBaseSortedPlayers(team.players);
    const idx = ordered.findIndex(p => p.id === playerId);
    const nextIdx = idx + delta;
    if (idx === -1 || nextIdx < 0 || nextIdx >= ordered.length) return;
    const [moved] = ordered.splice(idx, 1);
    ordered.splice(nextIdx, 0, moved);
    updateTeam({
      ...team,
      players: ordered,
      useCustomPlayerOrder: true,
    });
  };

  const handleResetPlayerOrder = () => {
    if (!isAuthorized) return;
    updateTeam({
      ...team,
      useCustomPlayerOrder: false,
    });
  };

  const handleAddTitleEntry = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAuthorized || !titleName.trim()) return;
    const entry: TeamTitleEntry = {
      id: `title-${Date.now()}`,
      title: titleName.trim(),
      year: titleYear.trim() || String(new Date().getFullYear()),
      tournament: titleTournament.trim() || undefined,
      result: titleResult,
      opponent: titleOpponent.trim() || undefined,
      captain: titleCaptain.trim() || captain?.name || undefined,
      notes: titleNotes.trim() || undefined,
      photoUrl: titlePhoto || undefined,
    };
    updateTeam({
      ...team,
      titlesHistory: [entry, ...(team.titlesHistory || [])],
    });
    setTitleName('');
    setTitleTournament('');
    setTitleOpponent('');
    setTitleCaptain('');
    setTitleNotes('');
    setTitlePhoto('');
    setShowAddTitleForm(false);
  };

  const handleDeleteTitleEntry = (titleId: string) => {
    if (!isAuthorized) return;
    if (!window.confirm('Remove this title from team history?')) return;
    updateTeam({
      ...team,
      titlesHistory: (team.titlesHistory || []).filter(t => t.id !== titleId),
    });
  };

  const hasRealPlayerPhoto = (p: Player) => {
    if (brokenPhotoIds[p.id]) return false;
    const src = p.photoUrl || p.avatar || '';
    return Boolean(src) && !src.includes('photo-1534528741775-53994a69daeb');
  };

  const getPlayerIdPassNo = (p: Player, idx: number) => {
    const rawCode = (team.code || team.name.replace(/[^A-Za-z]/g, '').slice(0, 3) || 'CLB').toUpperCase();
    const clubTag = rawCode === 'TIT' || team.id === 'team-tsgn-titans' ? 'TT' : rawCode.slice(0, 3);
    if (p.idProofNumber && p.idProofNumber.trim()) {
      return p.idProofNumber.trim().replace(/-TIT-/g, '-TT-');
    }
    const num = String(p.jerseyNumber || idx + 1).padStart(2, '0');
    return `RM26-${clubTag}-${num}`;
  };

  // Motivating Club Top Performers & Internal Squad Leaderboards
  const clubStats = useMemo(() => {
    const players = team.players || [];
    const totalRuns = players.reduce((s, p) => s + (p.runsScored || 0), 0);
    const totalWickets = players.reduce((s, p) => s + (p.wicketsTaken || 0), 0);
    const totalSixes = players.reduce((s, p) => s + (p.sixes || 0), 0);
    const totalFours = players.reduce((s, p) => s + (p.fours || 0), 0);
    const totalCatches = players.reduce((s, p) => s + (p.catches || 0), 0);

    const battingLeaders = [...players].sort(
      (a, b) => (b.runsScored || 0) - (a.runsScored || 0) || (b.strikeRate || 0) - (a.strikeRate || 0)
    );
    const bowlingLeaders = [...players].sort(
      (a, b) =>
        (b.wicketsTaken || 0) - (a.wicketsTaken || 0) ||
        ((a.economy || 99) - (b.economy || 99))
    );
    const mvpLeaders = [...players].sort(
      (a, b) =>
        (b.mvpPoints || 0) - (a.mvpPoints || 0) ||
        ((b.runsScored || 0) + (b.wicketsTaken || 0) * 20) - ((a.runsScored || 0) + (a.wicketsTaken || 0) * 20)
    );
    const boundaryLeaders = [...players].sort((a, b) => {
      const bPow = (b.sixes || 0) * 6 + (b.fours || 0) * 4;
      const aPow = (a.sixes || 0) * 6 + (a.fours || 0) * 4;
      return bPow - aPow || (b.strikeRate || 0) - (a.strikeRate || 0);
    });

    return {
      totalRuns,
      totalWickets,
      totalSixes,
      totalFours,
      totalCatches,
      topScorer: battingLeaders[0] || null,
      topWicketTaker: bowlingLeaders[0] || null,
      topMvp: mvpLeaders[0] || null,
      topPowerHitter: boundaryLeaders[0] || null,
      battingLeaders,
      bowlingLeaders,
      mvpLeaders,
      boundaryLeaders,
    };
  }, [team.players]);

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

  const displayedPlayers = getBaseSortedPlayers(filteredPlayers);
  const heroPhotoSrc =
    team.teamPhotoUrl ||
    team.bannerUrl ||
    'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?auto=format&fit=crop&w=1600&q=80';

  const heroTitleFontSize = `clamp(${Math.round(38 * nameScale)}px, ${(7.4 * nameScale).toFixed(2)}vw, ${Math.round(112 * nameScale)}px)`;

  return (
    <div className="w-full min-h-screen bg-[#f4efe6] text-[#0b0b0f] animate-in fade-in duration-300 overflow-x-hidden">
      {/* FULL-BLEED MATCHDAY POSTER HERO (Supports Cinematic Background Fade OR Oversized Framed Squad Photo) */}
      <section
        ref={heroPhotoStyle === 'background' ? photoBoxRef : undefined}
        onPointerDown={heroPhotoStyle === 'background' ? handlePhotoPointerDown : undefined}
        onPointerMove={heroPhotoStyle === 'background' ? handlePhotoPointerMove : undefined}
        onPointerUp={heroPhotoStyle === 'background' ? handlePhotoPointerUp : undefined}
        onPointerCancel={heroPhotoStyle === 'background' ? handlePhotoPointerUp : undefined}
        className={`relative w-full overflow-hidden bg-[#0b0b0f] text-white border-b-[3px] border-[#0b0b0f] ${
          heroPhotoStyle === 'background'
            ? 'min-h-[370px] sm:min-h-[460px] lg:min-h-[520px] flex flex-col justify-between'
            : ''
        } ${
          heroPhotoStyle === 'background' && isAdjustingPhoto
            ? 'cursor-grab active:cursor-grabbing touch-none select-none'
            : ''
        }`}
      >
        {heroPhotoStyle === 'background' ? (
          <>
            {/* Full-Bleed Faded Squad Background Photograph — Crisp & Prominent on Right/Top, Smooth Fade Behind Name */}
            <div className="pointer-events-none absolute inset-0 overflow-hidden bg-[#0b0b0f]">
              <img
                src={heroPhotoSrc}
                alt={team.name}
                draggable={false}
                style={{
                  objectPosition: `${photoPosX}% ${photoPosY}%`,
                  transform: `scale(${photoZoom})`,
                  transformOrigin: `${photoPosX}% ${photoPosY}%`,
                }}
                className={`w-full h-full ${
                  photoFit === 'contain' ? 'object-contain object-top sm:object-right' : 'object-cover'
                } ${isAdjustingPhoto ? 'transition-none' : 'transition-transform duration-700'}`}
                onError={(e) => {
                  e.currentTarget.onerror = null;
                  (e.target as HTMLImageElement).src =
                    'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?auto=format&fit=crop&w=1600&q=80';
                }}
              />
              {/* Mobile Vertical Fade (Top Photo Clear -> Bottom Ink) */}
              <div
                className="sm:hidden absolute inset-0"
                style={{
                  background: 'linear-gradient(to top, #0b0b0f 0%, rgba(11, 11, 15, 0.88) 38%, rgba(11, 11, 15, 0.28) 68%, rgba(11, 11, 15, 0.15) 100%)',
                }}
              />
              {/* Desktop Left-to-Right Fade so Team Photo Shines Brightly on Right While Text & Logo Pop on Left */}
              <div
                className="hidden sm:block absolute inset-0"
                style={{
                  background: `linear-gradient(96deg, #0b0b0f 0%, rgba(11, 11, 15, 0.90) 24%, rgba(11, 11, 15, 0.52) 45%, rgba(11, 11, 15, 0.12) 66%, rgba(11, 11, 15, 0.03) 100%)`,
                }}
              />
              {/* Club Color Atmospheric Glow Top-Left */}
              <div
                className="absolute inset-0 opacity-70"
                style={{
                  background: `radial-gradient(ellipse 56% 78% at 6% 14%, ${heroAccentColor}cc 0%, transparent 70%)`,
                }}
              />
              {/* Subtle Bottom Vignette for Chips & Controls */}
              <div
                className="absolute inset-x-0 bottom-0 h-28"
                style={{
                  background: 'linear-gradient(to top, rgba(11, 11, 15, 0.85) 0%, transparent 100%)',
                }}
              />
            </div>
          </>
        ) : (
          <>
            {/* Top ~54% Vibrant Club Color Band with Halftone Fade (Framed Mode) */}
            <div
              className="pointer-events-none absolute inset-x-0 top-0 h-[54%]"
              style={{ backgroundColor: heroAccentColor }}
            >
              <div className="absolute inset-0 poster-halftone-light opacity-55" />
              <div
                className="absolute inset-x-0 bottom-0 h-16"
                style={{
                  background: 'linear-gradient(to bottom, transparent, rgba(11, 11, 15, 0.35))',
                }}
              />
            </div>
            <div
              className="pointer-events-none absolute left-0 bottom-0 w-72 h-32 opacity-30 poster-halftone-light"
              style={{
                background: `radial-gradient(ellipse at 0% 100%, ${heroAccentColor} 0%, transparent 72%)`,
              }}
            />
            <div
              className="pointer-events-none absolute right-0 bottom-0 w-72 h-32 opacity-30 poster-halftone-light"
              style={{
                background: `radial-gradient(ellipse at 100% 100%, ${heroAccentColor} 0%, transparent 72%)`,
              }}
            />
          </>
        )}

        {/* Slim Floating Utility Bar */}
        <div
          className="relative z-20 max-w-[1320px] w-full mx-auto px-5 sm:px-8 pt-3.5 pb-1 flex flex-wrap items-center justify-between gap-2.5"
          onPointerDown={(e) => e.stopPropagation()}
        >
          <div className="flex items-center gap-2">
            <button
              onClick={onBack}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#0b0b0f]/75 hover:bg-[#0b0b0f] border border-white/25 text-[11px] font-black uppercase tracking-wider text-white transition-colors cursor-pointer backdrop-blur-sm"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>All Squads</span>
            </button>

            {isAuthorized && (
              <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#0b0b0f]/80 border border-[#ff6a17]/70 text-[10px] font-mono font-bold text-[#ff6a17]">
                <ShieldCheck className="w-3 h-3" />
                <span>{currentUser.role === 'admin' ? 'ADMIN EDIT' : 'CAPTAIN ACCESS'}</span>
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            <select
              value={team.id}
              onChange={(e) => {
                const found = teams.find(t => t.id === e.target.value);
                if (found) onSelectTeam(found);
              }}
              aria-label="Switch Team"
              className="px-3 py-1 rounded-full border border-white/25 bg-[#0b0b0f]/75 hover:bg-[#0b0b0f] text-white font-bold text-[11px] outline-none cursor-pointer backdrop-blur-sm"
            >
              {teams.map(t => (
                <option key={t.id} value={t.id} className="bg-[#0b0b0f] text-white">
                  {t.name}
                </option>
              ))}
            </select>

            {isAuthorized ? (
              <>
                {/* Team Name Size Quick Controls (A- / A+) */}
                <div
                  className="inline-flex items-center rounded-full bg-[#0b0b0f]/80 border border-white/25 p-0.5 text-[10px] font-black text-white backdrop-blur-sm"
                  title="Adjust Team Name Size"
                >
                  <button
                    type="button"
                    onClick={() => handleStepNameScale(-0.1)}
                    className="px-2 py-0.5 rounded-full hover:bg-white/15 transition-colors cursor-pointer"
                    aria-label="Decrease Team Name Size"
                  >
                    A-
                  </button>
                  <span className="px-1 text-white/50 font-mono text-[9px]">{Math.round(nameScale * 100)}%</span>
                  <button
                    type="button"
                    onClick={() => handleStepNameScale(0.1)}
                    className="px-2 py-0.5 rounded-full hover:bg-[#ff6a17] hover:text-[#0b0b0f] transition-colors cursor-pointer"
                    aria-label="Increase Team Name Size"
                  >
                    A+
                  </button>
                </div>

                {/* Hero Photo Mode Toggle (BG Fade vs Poster Frame) */}
                <button
                  type="button"
                  onClick={handleToggleHeroPhotoStyle}
                  className="px-2.5 py-1 rounded-full bg-[#0b0b0f]/80 hover:bg-white text-white hover:text-[#0b0b0f] border border-white/25 font-black text-[10px] uppercase tracking-wider flex items-center gap-1 transition-all cursor-pointer backdrop-blur-sm"
                  title="Switch between Full Background Fade and Framed Squad Card"
                >
                  <ImageIcon className="w-3 h-3 text-[#ff6a17]" />
                  <span>{heroPhotoStyle === 'background' ? 'Framed Card' : 'BG Fade'}</span>
                </button>

                <button
                  onClick={() => setShowEditModal(true)}
                  className="px-3 py-1 rounded-full bg-white text-[#0b0b0f] hover:bg-[#ff6a17] font-black text-[11px] flex items-center gap-1 transition-all cursor-pointer"
                >
                  <Edit3 className="w-3 h-3" />
                  <span>Edit</span>
                </button>
                <label
                  htmlFor="team-direct-photo-upload"
                  className="cursor-pointer px-3 py-1 rounded-full bg-[#ff6a17] hover:bg-white text-[#0b0b0f] font-black text-[11px] flex items-center gap-1 transition-all"
                >
                  <Camera className="w-3 h-3" />
                  <span>Squad Pic</span>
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
                className="px-3 py-1 rounded-full bg-[#ff6a17] hover:bg-white text-[#0b0b0f] text-[11px] font-black flex items-center gap-1.5 transition-all cursor-pointer"
              >
                <KeyRound className="w-3 h-3" />
                <span>Captain Login</span>
              </button>
            )}
          </div>
        </div>

        {/* Main Hero Content */}
        <div
          className={`relative z-10 max-w-[1320px] w-full mx-auto px-5 sm:px-8 ${
            heroPhotoStyle === 'background'
              ? 'pt-10 pb-8 sm:pt-14 sm:pb-10 flex flex-col justify-end flex-1'
              : 'pt-3 pb-7 sm:pb-9 grid grid-cols-1 lg:grid-cols-12 items-center gap-6 lg:gap-8'
          }`}
        >
          {/* CLUB IDENTITY BLOCK: Logo Upload Crest + Adjustable Giant Team Name + Outlined Info Chips */}
          <div
            className={
              heroPhotoStyle === 'background'
                ? 'max-w-2xl space-y-5'
                : 'lg:col-span-5 space-y-5'
            }
          >
            {/* Team Logo Crest + Giant Team Name (No Season Sticker Covering Name!) */}
            <div className="flex items-center gap-4 sm:gap-5">
              {(hasImageCrest || isAuthorized) && (
                <div className="shrink-0">
                  {isAuthorized ? (
                    <label
                      htmlFor="team-direct-logo-upload"
                      className={`group relative flex flex-col items-center justify-center rounded-2xl cursor-pointer transition-all overflow-hidden ${
                        hasImageCrest
                          ? 'w-20 h-20 sm:w-24 sm:h-24 bg-white/15 backdrop-blur-md border-2 border-white/40 hover:border-[#ff6a17] p-2 shadow-xl'
                          : 'w-20 h-20 sm:w-24 sm:h-24 bg-[#0b0b0f]/60 hover:bg-[#ff6a17] border-2 border-dashed border-white/45 hover:border-[#0b0b0f] text-white hover:text-[#0b0b0f]'
                      }`}
                      title={hasImageCrest ? 'Click to change team logo' : 'Upload team logo'}
                      onPointerDown={(e) => e.stopPropagation()}
                    >
                      {hasImageCrest ? (
                        <>
                          <img
                            src={team.logo}
                            alt={`${team.name} logo`}
                            className="w-full h-full object-contain drop-shadow"
                          />
                          <div className="absolute inset-0 bg-[#0b0b0f]/75 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center text-white text-[10px] font-black uppercase gap-1">
                            <Upload className="w-4 h-4 text-[#ff6a17]" />
                            <span>Logo</span>
                          </div>
                        </>
                      ) : (
                        <div className="flex flex-col items-center justify-center gap-1 px-2 text-center">
                          <Upload className="w-5 h-5" />
                          <span className="text-[10px] font-black uppercase tracking-wider leading-tight">
                            Upload Logo
                          </span>
                        </div>
                      )}
                      <input
                        id="team-direct-logo-upload"
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => {
                          const f = e.target.files && e.target.files[0];
                          if (f) handleDirectTeamLogo(f);
                        }}
                      />
                    </label>
                  ) : hasImageCrest ? (
                    <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl bg-white/15 backdrop-blur-md border-2 border-white/40 p-2 shadow-xl flex items-center justify-center">
                      <img
                        src={team.logo}
                        alt={`${team.name} logo`}
                        className="w-full h-full object-contain drop-shadow"
                      />
                    </div>
                  ) : null}
                </div>
              )}

              <div className="min-w-0">
                <h1
                  style={{ fontSize: heroTitleFontSize }}
                  className="font-stadium text-[#f4efe6] leading-[0.84] tracking-[-0.015em] drop-shadow-[0_6px_0_rgba(11,11,15,0.75)] break-words"
                >
                  {team.name}
                </h1>
                {team.slogan && (
                  <p className="text-xs sm:text-sm font-bold text-white/80 mt-2 drop-shadow">
                    {team.slogan}
                  </p>
                )}
              </div>
            </div>

            {/* Crisp Row of Outlined White Pill Chips (Trophy Chip Jumps to Titles & History!) */}
            <div className="flex flex-wrap items-center gap-2 sm:gap-2.5 pt-1">
              <span className="px-3.5 py-1 rounded-full bg-[#0b0b0f]/90 border-[1.5px] border-white/85 font-stadium tracking-[0.04em] text-[14px] sm:text-[16px] text-white leading-tight backdrop-blur-sm">
                CAPTAIN: {captain?.name || 'TBD'}
              </span>

              <span className="px-3.5 py-1 rounded-full bg-[#0b0b0f]/90 border-[1.5px] border-white/85 font-stadium tracking-[0.04em] text-[14px] sm:text-[16px] text-white leading-tight backdrop-blur-sm">
                VC: {viceCaptain?.name || 'TBD'}
              </span>

              <button
                type="button"
                onClick={() => setActiveTabKey('titles')}
                onPointerDown={(e) => e.stopPropagation()}
                className={`px-3.5 py-1 rounded-full border-[1.5px] font-stadium tracking-[0.04em] text-[14px] sm:text-[16px] leading-tight inline-flex items-center gap-1.5 transition-colors cursor-pointer backdrop-blur-sm ${
                  hasTrophies
                    ? 'bg-[#ff6a17] border-[#ff6a17] text-[#0b0b0f] hover:bg-white hover:border-white'
                    : 'bg-[#0b0b0f]/90 border-white/85 text-white hover:bg-[#ff6a17] hover:text-[#0b0b0f] hover:border-[#ff6a17]'
                }`}
                title="View Titles & Team History"
              >
                <Trophy className="w-3.5 h-3.5 shrink-0" />
                <span>{trophySummary}</span>
              </button>

              <span className="px-3.5 py-1 rounded-full bg-[#0b0b0f]/90 border-[1.5px] border-white/85 font-stadium tracking-[0.04em] text-[14px] sm:text-[16px] text-white leading-tight backdrop-blur-sm">
                HOME GROUND: {team.homeGround || 'TBD'}
              </span>

              <span className="px-3.5 py-1 rounded-full bg-[#0b0b0f]/90 border-[1.5px] border-white/85 font-stadium tracking-[0.04em] text-[14px] sm:text-[16px] text-white leading-tight backdrop-blur-sm">
                {team.players.length} PLAYERS
              </span>

              {team.website && (
                <a
                  href={team.website.startsWith('http') ? team.website : 'https://' + team.website}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-1 rounded-full bg-white text-[#0b0b0f] hover:bg-[#ff6a17] font-stadium tracking-[0.04em] text-[14px] leading-tight transition-colors"
                >
                  WEB ↗
                </a>
              )}
              {team.instagram && (
                <a
                  href={team.instagram.startsWith('http') ? team.instagram : 'https://instagram.com/' + team.instagram.replace('@', '')}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-1 rounded-full bg-white text-[#0b0b0f] hover:bg-[#ff6a17] font-stadium tracking-[0.04em] text-[14px] leading-tight transition-colors"
                >
                  IG ↗
                </a>
              )}
            </div>
          </div>

          {/* FRAMED MODE: OVERSIZED ORANGE POSTER SQUAD PHOTO (7 Cols — Much Bigger!) */}
          {heroPhotoStyle === 'framed' && (
            <div className="lg:col-span-7 relative">
              <div
                className={`relative p-[10px] sm:p-[12px] bg-[#ff6a17] shadow-[0_18px_40px_rgba(0,0,0,0.55)] transition-all ${
                  isAdjustingPhoto ? 'rounded-2xl' : 'poster-squad-frame'
                }`}
              >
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
                  className={`relative min-h-[300px] sm:min-h-[370px] lg:min-h-[410px] overflow-hidden group bg-[#0b0b0f] ${
                    isAdjustingPhoto
                      ? 'rounded-xl cursor-grab active:cursor-grabbing touch-none select-none ring-2 ring-white'
                      : 'poster-squad-cut cursor-pointer'
                  }`}
                >
                  <img
                    src={heroPhotoSrc}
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
                      isAdjustingPhoto ? 'transition-none' : 'group-hover:scale-[1.03] transition-transform duration-500'
                    }`}
                    onError={(e) => {
                      e.currentTarget.onerror = null;
                      (e.target as HTMLImageElement).src =
                        'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?auto=format&fit=crop&w=1600&q=80';
                    }}
                  />

                  {!isAdjustingPhoto && (
                    <div className="absolute bottom-3 right-3 z-10 flex items-center gap-1.5">
                      {isAuthorized && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setIsAdjustingPhoto(true);
                          }}
                          className="px-3 py-1.5 rounded-full bg-[#0b0b0f]/90 hover:bg-[#ff6a17] text-white hover:text-[#0b0b0f] border border-white/30 text-[11px] font-black flex items-center gap-1 transition-all cursor-pointer"
                        >
                          <Move className="w-3.5 h-3.5" />
                          <span>Move / Fit</span>
                        </button>
                      )}
                      <span className="px-3 py-1.5 rounded-full bg-[#0b0b0f]/90 border border-white/30 text-[11px] font-black text-white flex items-center gap-1">
                        <Camera className="w-3.5 h-3.5 text-[#ff6a17]" />
                        <span>{isAuthorized ? 'Change' : 'Captain'}</span>
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* BACKGROUND FADE MODE: Mobile-Friendly In-Flow / Desktop Floating Move & Photo Controls */}
          {heroPhotoStyle === 'background' && !isAdjustingPhoto && isAuthorized && (
            <div
              className="mt-4 sm:mt-0 sm:absolute sm:bottom-4 sm:right-8 z-20 flex flex-wrap items-center gap-2"
              onPointerDown={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                onClick={() => setIsAdjustingPhoto(true)}
                className="px-3 py-1.5 rounded-full bg-[#0b0b0f]/85 hover:bg-[#ff6a17] text-white hover:text-[#0b0b0f] border border-white/30 text-[11px] font-black flex items-center gap-1.5 transition-all cursor-pointer backdrop-blur-sm"
              >
                <Move className="w-3.5 h-3.5" />
                <span>Move / Fit Backdrop</span>
              </button>
              <button
                type="button"
                onClick={() => document.getElementById('team-direct-photo-upload')?.click()}
                className="px-3 py-1.5 rounded-full bg-[#0b0b0f]/85 hover:bg-white text-white hover:text-[#0b0b0f] border border-white/30 text-[11px] font-black flex items-center gap-1.5 transition-all cursor-pointer backdrop-blur-sm"
              >
                <Camera className="w-3.5 h-3.5 text-[#ff6a17]" />
                <span>Change Photo</span>
              </button>
            </div>
          )}
        </div>

        {/* Shared Interactive Photo Position / Zoom / Fit Bar (Works in Both BG Fade & Framed Modes!) */}
        {isAdjustingPhoto && (
          <div
            onClick={(e) => e.stopPropagation()}
            onPointerDown={(e) => e.stopPropagation()}
            className="relative z-30 max-w-[1320px] w-full mx-auto px-5 sm:px-8 pb-5"
          >
            <div className="p-3.5 rounded-2xl bg-[#0b0b0f]/95 backdrop-blur-md border-2 border-[#ff6a17] shadow-2xl space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-white font-bold">
                <span className="inline-flex items-center gap-1.5 text-[#ff6a17]">
                  <Move className="w-3.5 h-3.5" />
                  Drag anywhere on the photo or adjust sliders below to frame your squad
                </span>
                <span className="font-mono text-white/60">
                  X:{Math.round(photoPosX)}% · Y:{Math.round(photoPosY)}% · {photoZoom.toFixed(2)}×
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-[11px] text-slate-200">
                <label className="flex items-center gap-2">
                  <span className="w-16 shrink-0 font-bold text-slate-300">Left–Right</span>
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
                  <span className="w-16 shrink-0 font-bold text-slate-300">Up–Down</span>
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
                  <span className="w-12 shrink-0 font-bold text-slate-300">Zoom</span>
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

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1.5 border-t border-white/15">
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
                    className="px-3.5 py-1 rounded-lg bg-[#ff6a17] hover:bg-white text-[#0b0b0f] text-[11px] font-black flex items-center gap-1 cursor-pointer"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>Save Position</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* WARM CREAM POSTER BODY BELOW HERO */}
      <div className="max-w-[1320px] mx-auto px-5 sm:px-8 pt-6 pb-14 space-y-8">
        {/* Profile Sub-Navigation (Includes Club Stats & Titles & History!) */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5 max-w-full">
            <button
              onClick={() => setActiveTabKey('squad')}
              className={'px-3.5 py-1.5 rounded-full font-black uppercase tracking-wider text-[11px] border-2 border-[#0b0b0f] transition-all flex items-center gap-1.5 shrink-0 cursor-pointer ' + (
                activeTabKey === 'squad'
                  ? 'bg-[#0b0b0f] text-[#f4efe6]'
                  : 'bg-white/80 text-[#0b0b0f] hover:bg-[#ff6a17]'
              )}
            >
              <Users className="w-3.5 h-3.5" />
              <span>Squad ({team.players.length})</span>
            </button>

            <button
              onClick={() => setActiveTabKey('stats')}
              className={'px-3.5 py-1.5 rounded-full font-black uppercase tracking-wider text-[11px] border-2 border-[#0b0b0f] transition-all flex items-center gap-1.5 shrink-0 cursor-pointer ' + (
                activeTabKey === 'stats'
                  ? 'bg-[#1d5bff] text-white shadow-[2px_2px_0px_#0b0b0f]'
                  : 'bg-white/80 text-[#0b0b0f] hover:bg-[#1d5bff] hover:text-white'
              )}
            >
              <Flame className="w-3.5 h-3.5" />
              <span>Club Stats</span>
            </button>

            <button
              onClick={() => setActiveTabKey('titles')}
              className={'px-3.5 py-1.5 rounded-full font-black uppercase tracking-wider text-[11px] border-2 border-[#0b0b0f] transition-all flex items-center gap-1.5 shrink-0 cursor-pointer ' + (
                activeTabKey === 'titles'
                  ? 'bg-[#ff6a17] text-[#0b0b0f] shadow-[2px_2px_0px_#0b0b0f]'
                  : 'bg-white/80 text-[#0b0b0f] hover:bg-[#ff6a17]'
              )}
            >
              <Trophy className="w-3.5 h-3.5" />
              <span>Titles ({combinedTitles.length})</span>
            </button>

            <button
              onClick={() => setActiveTabKey('overview')}
              className={'px-3.5 py-1.5 rounded-full font-black uppercase tracking-wider text-[11px] border-2 border-[#0b0b0f] transition-all flex items-center gap-1.5 shrink-0 cursor-pointer ' + (
                activeTabKey === 'overview'
                  ? 'bg-[#0b0b0f] text-[#f4efe6]'
                  : 'bg-white/80 text-[#0b0b0f] hover:bg-[#ff6a17]'
              )}
            >
              <Info className="w-3.5 h-3.5" />
              <span>Overview</span>
            </button>

            <button
              onClick={() => setActiveTabKey('matches')}
              className={'px-3.5 py-1.5 rounded-full font-black uppercase tracking-wider text-[11px] border-2 border-[#0b0b0f] transition-all flex items-center gap-1.5 shrink-0 cursor-pointer ' + (
                activeTabKey === 'matches'
                  ? 'bg-[#0b0b0f] text-[#f4efe6]'
                  : 'bg-white/80 text-[#0b0b0f] hover:bg-[#ff6a17]'
              )}
            >
              <Calendar className="w-3.5 h-3.5" />
              <span>Fixtures ({teamMatches.length})</span>
            </button>

            <button
              onClick={() => setActiveTabKey('media')}
              className={'px-3.5 py-1.5 rounded-full font-black uppercase tracking-wider text-[11px] border-2 border-[#0b0b0f] transition-all flex items-center gap-1.5 shrink-0 cursor-pointer ' + (
                activeTabKey === 'media'
                  ? 'bg-[#0b0b0f] text-[#f4efe6]'
                  : 'bg-white/80 text-[#0b0b0f] hover:bg-[#ff6a17]'
              )}
            >
              <Camera className="w-3.5 h-3.5" />
              <span>Kit</span>
            </button>
          </div>

          <div className="flex items-center gap-2 text-[11px] font-mono font-bold text-[#575252]">
            {!isAuthorized ? (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white border border-[#0b0b0f]/20 text-[#575252]">
                <Lock className="w-3 h-3 text-[#ff6a17]" />
                <span>Visitor View · Captain/Admin Edit Only</span>
              </span>
            ) : (
              <span className="hidden sm:inline">
                {verifiedCount}/{team.players.length} Verified · Scroll wheel or drag bar to browse
              </span>
            )}
          </div>
        </div>

        {/* TAB 1: SQUAD ROSTER + REELS & VIDEOS */}
        {activeTabKey === 'squad' && (
          <div className="space-y-10">
            {/* SQUAD ROSTER SECTION — Bigger Collector Cards, Visible Orange Scrollbar, Wheel Scroll & Drag-to-Reorder */}
            <section className="space-y-4">
              <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-3">
                <div className="flex items-baseline gap-3">
                  <h2 className="font-stadium text-[40px] sm:text-[48px] leading-[0.88] text-[#0b0b0f] tracking-tight">
                    SQUAD ROSTER
                  </h2>
                  <span className="text-xs font-mono font-bold text-[#575252]">
                    {displayedPlayers.length} PLAYERS
                  </span>
                </div>

                {/* Inline Controls Directly on Cream */}
                <div className="flex flex-wrap items-center gap-2 w-full lg:w-auto">
                  <div className="relative flex-1 sm:flex-initial min-w-[170px]">
                    <Search className="w-3.5 h-3.5 text-[#575252] absolute left-3 top-2.5" />
                    <input
                      type="text"
                      placeholder="Search player or #..."
                      value={searchQuery}
                      onChange={e => setSearchQuery(e.target.value)}
                      className="w-full sm:w-52 pl-8 pr-3 py-1.5 rounded-full border-2 border-[#0b0b0f]/20 focus:border-[#0b0b0f] bg-white text-[#0b0b0f] placeholder-[#736e6e] outline-none font-bold text-xs transition-colors"
                    />
                  </div>

                  <select
                    value={roleFilter}
                    onChange={e => setRoleFilter(e.target.value)}
                    className="border-2 border-[#0b0b0f]/20 hover:border-[#0b0b0f] bg-white rounded-full px-3 py-1.5 text-[#0b0b0f] font-bold text-xs outline-none cursor-pointer"
                  >
                    <option value="all">All Roles</option>
                    <option value="pure_batter">Batters</option>
                    <option value="wk_batter">WK Batters</option>
                    <option value="pace_allrounder">Pace All-rounders</option>
                    <option value="spin_allrounder">Spin All-rounders</option>
                    <option value="fast_bowler">Fast Bowlers</option>
                    <option value="spin_bowler">Spin Bowlers</option>
                  </select>

                  <select
                    value={authFilter}
                    onChange={e => setAuthFilter(e.target.value as any)}
                    className="border-2 border-[#0b0b0f]/20 hover:border-[#0b0b0f] bg-white rounded-full px-3 py-1.5 text-[#0b0b0f] font-bold text-xs outline-none cursor-pointer hidden sm:block"
                  >
                    <option value="all">All Status</option>
                    <option value="verified">Verified</option>
                    <option value="pending">Pending</option>
                  </select>

                  {isAuthorized && (
                    <button
                      type="button"
                      onClick={() => setIsReorderMode(v => !v)}
                      className={`px-3 py-1.5 rounded-full border-2 border-[#0b0b0f] text-[11px] font-black uppercase tracking-wider flex items-center gap-1 transition-all cursor-pointer ${
                        isReorderMode
                          ? 'bg-[#1d5bff] text-white shadow-[2px_2px_0px_#0b0b0f]'
                          : 'bg-white text-[#0b0b0f] hover:bg-[#0b0b0f] hover:text-white'
                      }`}
                      title="Drag & drop player cards to change squad display order"
                    >
                      <ArrowUpDown className="w-3.5 h-3.5" />
                      <span>{isReorderMode ? 'Done Ordering' : 'Reorder'}</span>
                    </button>
                  )}

                  {isAuthorized && team.useCustomPlayerOrder && (
                    <button
                      type="button"
                      onClick={handleResetPlayerOrder}
                      className="px-2.5 py-1.5 rounded-full bg-white hover:bg-slate-200 border border-[#0b0b0f]/25 text-[10px] font-bold text-[#575252] cursor-pointer"
                      title="Reset back to default Captain/MVP sort"
                    >
                      Auto-Sort
                    </button>
                  )}

                  <div className="flex items-center bg-white p-0.5 rounded-full border-2 border-[#0b0b0f]">
                    <button
                      type="button"
                      onClick={() => setSquadLayout('carousel')}
                      className={`px-2.5 py-1 rounded-full text-[11px] font-black flex items-center gap-1 cursor-pointer transition-all ${
                        squadLayout === 'carousel' ? 'bg-[#0b0b0f] text-white' : 'text-[#575252]'
                      }`}
                    >
                      <GalleryHorizontalEnd className="w-3 h-3" />
                      <span>Slider</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setSquadLayout('grid')}
                      className={`px-2.5 py-1 rounded-full text-[11px] font-black flex items-center gap-1 cursor-pointer transition-all ${
                        squadLayout === 'grid' ? 'bg-[#0b0b0f] text-white' : 'text-[#575252]'
                      }`}
                    >
                      <LayoutGrid className="w-3 h-3" />
                      <span>Grid</span>
                    </button>
                  </div>

                  {isAuthorized && (
                    <button
                      onClick={() => {
                        setEditingPlayer(null);
                        setPlayerName('');
                        setShowAddPlayer(true);
                      }}
                      className="px-3.5 py-1.5 rounded-full bg-[#ff6a17] hover:bg-[#0b0b0f] text-[#0b0b0f] hover:text-white border-2 border-[#0b0b0f] font-black text-[11px] uppercase tracking-wider flex items-center gap-1 transition-all cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add</span>
                    </button>
                  )}
                </div>
              </div>

              {isAuthorized && isReorderMode && (
                <div className="px-4 py-2.5 rounded-xl bg-[#1d5bff] text-white border-2 border-[#0b0b0f] shadow-[4px_4px_0px_#0b0b0f] flex flex-wrap items-center justify-between gap-2 text-xs font-bold">
                  <span className="inline-flex items-center gap-2">
                    <GripVertical className="w-4 h-4 shrink-0" />
                    Drag and drop any player card onto another card (or use the ← / → buttons) to set your exact squad lineup order. Saved automatically!
                  </span>
                  <button
                    type="button"
                    onClick={() => setIsReorderMode(false)}
                    className="px-3 py-1 rounded-full bg-white text-[#0b0b0f] font-black text-[11px] uppercase cursor-pointer"
                  >
                    Done
                  </button>
                </div>
              )}

              {/* Bigger, Richer Collector Holographic Trading-Card Deck with Visible Chunky Scrollbar + Drag Reorder */}
              <div className="relative group/deck">
                {/* Floating Left / Right Quick-Scroll Buttons on Slider */}
                {squadLayout === 'carousel' && displayedPlayers.length > 3 && (
                  <>
                    <button
                      type="button"
                      onClick={() => scrollCarousel('prev')}
                      aria-label="Scroll Squad Left"
                      className="hidden sm:flex absolute -left-3 top-[42%] -translate-y-1/2 z-30 w-11 h-11 rounded-full bg-[#0b0b0f] hover:bg-[#ff6a17] text-white hover:text-[#0b0b0f] border-2 border-white shadow-xl items-center justify-center transition-all cursor-pointer"
                    >
                      <ChevronLeft className="w-6 h-6" />
                    </button>
                    <button
                      type="button"
                      onClick={() => scrollCarousel('next')}
                      aria-label="Scroll Squad Right"
                      className="hidden sm:flex absolute -right-3 top-[42%] -translate-y-1/2 z-30 w-11 h-11 rounded-full bg-[#ff6a17] hover:bg-[#0b0b0f] text-[#0b0b0f] hover:text-white border-2 border-[#0b0b0f] shadow-xl items-center justify-center transition-all cursor-pointer"
                    >
                      <ChevronRight className="w-6 h-6" />
                    </button>
                  </>
                )}

                <div
                  ref={carouselRef}
                  className={
                    squadLayout === 'carousel'
                      ? 'roster-scrollbar flex gap-4 sm:gap-5 overflow-x-auto snap-x snap-mandatory sm:snap-none scroll-smooth pb-5 pt-1.5 px-1'
                      : 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5'
                  }
                >
                  {displayedPlayers.map((player, index) => {
                    const isBowler = player.role === 'fast_bowler' || player.role === 'spin_bowler';
                    const paddedJersey = String(player.jerseyNumber ?? 0).padStart(2, '0');
                    const realPhoto = hasRealPlayerPhoto(player);
                    const isBeingDragged = draggedPlayerId === player.id;
                    const isDropTarget = dragOverPlayerId === player.id && draggedPlayerId !== player.id;

                    return (
                      <div
                        key={player.id}
                        draggable={isAuthorized}
                        onDragStart={(e) => {
                          if (!isAuthorized) return;
                          setDraggedPlayerId(player.id);
                          e.dataTransfer.effectAllowed = 'move';
                          e.dataTransfer.setData('text/plain', player.id);
                        }}
                        onDragOver={(e) => {
                          if (!isAuthorized || !draggedPlayerId || draggedPlayerId === player.id) return;
                          e.preventDefault();
                          e.dataTransfer.dropEffect = 'move';
                          if (dragOverPlayerId !== player.id) setDragOverPlayerId(player.id);
                        }}
                        onDragLeave={() => {
                          if (dragOverPlayerId === player.id) setDragOverPlayerId(null);
                        }}
                        onDrop={(e) => {
                          e.preventDefault();
                          const sourceId = draggedPlayerId || e.dataTransfer.getData('text/plain');
                          if (sourceId && sourceId !== player.id) {
                            handleReorderPlayers(sourceId, player.id);
                          }
                          setDraggedPlayerId(null);
                          setDragOverPlayerId(null);
                        }}
                        onDragEnd={() => {
                          setDraggedPlayerId(null);
                          setDragOverPlayerId(null);
                        }}
                        className={`${
                          squadLayout === 'carousel'
                            ? 'w-[82vw] max-w-[328px] sm:w-[320px] shrink-0 snap-start'
                            : 'w-full'
                        } transition-all duration-200 ${
                          isBeingDragged ? 'opacity-45 scale-[0.97]' : ''
                        } ${
                          isDropTarget ? 'ring-4 ring-[#1d5bff] rounded-2xl scale-[1.02]' : ''
                        }`}
                      >
                        <HoloTiltCard
                          isSpecial={player.isCaptain}
                          className={`h-full group ${isReorderMode ? 'cursor-grab active:cursor-grabbing' : 'cursor-pointer'}`}
                          onClick={() => {
                            if (isReorderMode) return;
                            setEnlargedPlayer(player);
                          }}
                        >
                          {/* Upgraded Larger Holographic Collector Trading Card */}
                          <div
                            className={`h-full poster-holo-card ${
                              player.isCaptain ? 'poster-holo-card-captain' : ''
                            }`}
                          >
                            <div className="bg-white text-[#0b0b0f] rounded-[11px] overflow-hidden flex flex-col justify-between h-full border border-[#0b0b0f]/25">
                              {/* Upper Crisp Holographic Stage (Taller & Richer) */}
                              <div className="relative h-52 sm:h-56 bg-gradient-to-br from-[#ffffff] via-[#faf8f5] to-[#eef2ff] overflow-hidden">
                                {/* Diagonal Club-Color Accent Slash Behind Portrait */}
                                <div
                                  className="pointer-events-none absolute -right-10 -top-10 w-56 h-72 rotate-12 opacity-15 poster-halftone"
                                  style={{ backgroundColor: heroAccentColor }}
                                />

                                {/* Top-Left Role / Leadership Badges + Drag Handle */}
                                <div className="absolute top-2.5 left-2.5 right-2.5 z-20 flex items-start justify-between gap-1.5">
                                  <div className="flex flex-wrap items-center gap-1 max-w-[60%]">
                                    {player.isCaptain && (
                                      <span className="px-2 py-0.5 rounded bg-[#ff6a17] text-[#0b0b0f] border border-[#0b0b0f] text-[10px] font-black uppercase leading-none">
                                        CAPTAIN
                                      </span>
                                    )}
                                    {player.isViceCaptain && !player.isCaptain && (
                                      <span className="px-2 py-0.5 rounded bg-[#1d5bff] text-white border border-[#0b0b0f] text-[10px] font-black uppercase leading-none">
                                        VC
                                      </span>
                                    )}
                                    {player.isWicketKeeper && (
                                      <span className="px-2 py-0.5 rounded bg-[#7c2ae8] text-white border border-[#0b0b0f] text-[10px] font-black uppercase leading-none">
                                        WK
                                      </span>
                                    )}
                                    <span className="px-2 py-0.5 rounded bg-[#0b0b0f] text-white text-[9px] font-mono font-bold uppercase leading-none">
                                      {getRoleShortLabel(player.role)}
                                    </span>
                                  </div>

                                  {isAuthorized && (
                                    <div
                                      onClick={(e) => e.stopPropagation()}
                                      className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md border text-[10px] font-black cursor-grab active:cursor-grabbing ${
                                        isReorderMode
                                          ? 'bg-[#1d5bff] text-white border-[#0b0b0f] shadow'
                                          : 'bg-white/90 text-[#0b0b0f]/70 border-[#0b0b0f]/20 hover:bg-[#0b0b0f] hover:text-white'
                                      }`}
                                      title="Drag card to reorder player"
                                    >
                                      <GripVertical className="w-3.5 h-3.5" />
                                      <span className="font-mono text-[9px]">#{index + 1}</span>
                                    </div>
                                  )}
                                </div>

                                {/* Batting / Bowling Style Tag Mid-Left */}
                                <div className="absolute left-3 top-11 z-10 max-w-[44%]">
                                  <div className="text-[10px] font-bold uppercase tracking-wider text-[#575252] leading-tight">
                                    {player.battingStyle === 'Left-hand Bat' ? 'LHB' : 'RHB'}
                                    {player.bowlingStyle && player.bowlingStyle !== 'None'
                                      ? ` · ${player.bowlingStyle.replace('Right-arm ', 'RA ').replace('Left-arm ', 'LA ')}`
                                      : ''}
                                  </div>
                                </div>

                                {/* Giant Bold Condensed Jersey Number Left */}
                                <div className="absolute left-3 bottom-1 z-10 select-none">
                                  <div className="font-stadium text-[92px] sm:text-[104px] leading-[0.78] text-[#0b0b0f] tracking-tighter">
                                    {paddedJersey}
                                  </div>
                                </div>

                                {/* Player Portrait Right (Or Bespoke Cricket Silhouette — Zero Broken Images!) */}
                                <div className="absolute right-0 bottom-0 top-0 w-[58%] overflow-hidden">
                                  {realPhoto ? (
                                    <img
                                      src={player.photoUrl || player.avatar}
                                      alt={player.name}
                                      draggable={false}
                                      onError={() =>
                                        setBrokenPhotoIds(prev => (prev[player.id] ? prev : { ...prev, [player.id]: true }))
                                      }
                                      style={{
                                        objectPosition: `${player.photoPosX ?? 50}% ${player.photoPosY ?? 20}%`,
                                        transform: `scale(${player.photoZoom ?? 1})`,
                                        transformOrigin: `${player.photoPosX ?? 50}% ${player.photoPosY ?? 20}%`,
                                      }}
                                      className="w-full h-full object-cover transition-transform duration-500"
                                    />
                                  ) : (
                                    <div
                                      className="w-full h-full flex flex-col items-center justify-end pt-6 px-3 relative overflow-hidden"
                                      style={{
                                        background: `linear-gradient(155deg, ${heroAccentColor}22 0%, ${heroAccentColor}44 100%)`,
                                      }}
                                    >
                                      {/* Clean Athletic Cricket Player Silhouette */}
                                      <svg
                                        viewBox="0 0 180 210"
                                        className="w-full h-[88%] drop-shadow-sm"
                                        aria-hidden="true"
                                      >
                                        <circle cx="90" cy="56" r="30" fill="#1e2230" />
                                        <path
                                          d="M32 210 C34 142 54 114 90 114 C126 114 146 142 148 210 Z"
                                          fill={heroAccentColor}
                                        />
                                        <path
                                          d="M68 117 L90 144 L112 117"
                                          fill="none"
                                          stroke="#f4efe6"
                                          strokeWidth="6"
                                          strokeLinecap="round"
                                          strokeLinejoin="round"
                                        />
                                        <text
                                          x="90"
                                          y="184"
                                          textAnchor="middle"
                                          fill="#ffffff"
                                          opacity="0.9"
                                          fontFamily="Barlow Condensed, sans-serif"
                                          fontWeight="900"
                                          fontSize="36"
                                        >
                                          {paddedJersey}
                                        </text>
                                      </svg>
                                      {isAuthorized && (
                                        <span className="absolute bottom-2 right-2 px-2 py-0.5 rounded-full bg-[#0b0b0f]/80 text-white text-[9px] font-bold">
                                          + Photo
                                        </span>
                                      )}
                                    </div>
                                  )}
                                </div>
                              </div>

                              {/* Solid Jet-Black Nameplate Bar */}
                              <div className="bg-[#0b0b0f] text-white px-3.5 py-2 flex items-center justify-between gap-2">
                                <h3 className="font-stadium text-[26px] sm:text-[28px] leading-none tracking-wide truncate text-white group-hover:text-[#ff6a17] transition-colors">
                                  {player.name}
                                </h3>
                                {player.isAuthenticated && (
                                  <span
                                    className="w-5 h-5 rounded-full bg-emerald-500/20 border border-emerald-400/50 text-emerald-300 flex items-center justify-center text-[10px] font-black shrink-0"
                                    title="Verified Player"
                                  >
                                    ✓
                                  </span>
                                )}
                              </div>

                              {/* Crisp 3-Column Black Trading-Card Primary Stat Bar */}
                              <div className="grid grid-cols-3 divide-x divide-white/20 bg-[#0b0b0f] text-white text-center py-2.5 border-t border-white/15">
                                <div className="px-1">
                                  <div className="font-stadium text-[28px] leading-none">{player.matchesPlayed ?? 0}</div>
                                  <div className="text-[9px] font-bold uppercase tracking-widest text-white/60 mt-1">MAT</div>
                                </div>
                                <div className="px-1">
                                  <div className="font-stadium text-[28px] leading-none text-[#ff6a17]">
                                    {isBowler ? (player.wicketsTaken || 0) : (player.runsScored || 0)}
                                  </div>
                                  <div className="text-[9px] font-bold uppercase tracking-widest text-white/60 mt-1">
                                    {isBowler ? 'WKTS' : 'RUNS'}
                                  </div>
                                </div>
                                <div className="px-1">
                                  <div className="font-stadium text-[28px] leading-none text-white">
                                    {isBowler ? (player.economy ? player.economy.toFixed(1) : '0.0') : Math.round(player.strikeRate || 0)}
                                  </div>
                                  <div className="text-[9px] font-bold uppercase tracking-widest text-white/60 mt-1">
                                    {isBowler ? 'ECON' : 'SR'}
                                  </div>
                                </div>
                              </div>

                              {/* Rich Secondary Collector Stat Strip (HS / Best / Boundaries / MVP) */}
                              <div className="px-3.5 py-1.5 bg-[#16161e] border-t border-white/10 flex items-center justify-between text-[10px] font-mono text-white/70">
                                <span>
                                  {isBowler
                                    ? `BEST ${player.bestBowling || '0/0'}`
                                    : `HS ${player.highestScore || 0} · 4s/6s ${player.fours || 0}/${player.sixes || 0}`}
                                </span>
                                <span className="text-[#ff6a17] font-bold">
                                  {player.mvpPoints ? `${player.mvpPoints.toFixed(1)} MVP` : getRoleLabel(player.role)}
                                </span>
                              </div>

                              {/* Action Strip (ID Pass + Number + Reorder Nudge + Captain Photo/Edit/Delete) */}
                              <div
                                className="px-3 py-2 bg-[#0b0b0f] border-t border-white/10 flex items-center justify-between gap-1.5 text-[10px]"
                                onClick={(e) => e.stopPropagation()}
                              >
                                <div className="flex items-center gap-1.5 min-w-0">
                                  <button
                                    onClick={() => setSelectedCertPlayer(player)}
                                    className="px-2 py-1 rounded bg-white/10 hover:bg-[#ff6a17] text-white hover:text-[#0b0b0f] font-black uppercase tracking-wider transition-colors cursor-pointer inline-flex items-center gap-1.5 max-w-full"
                                    title="View Official Player ID Pass (Captains/Admins can edit ID number via player card)"
                                  >
                                    <span className="text-[#ff6a17] group-hover:text-current shrink-0">ID</span>
                                    <span className="font-mono text-[10px] tracking-tight truncate">
                                      {getPlayerIdPassNo(player, index)}
                                    </span>
                                  </button>

                                  {isAuthorized && isReorderMode && (
                                    <div className="inline-flex items-center gap-1 ml-1">
                                      <button
                                        type="button"
                                        onClick={() => handleNudgePlayer(player.id, -1)}
                                        className="px-1.5 py-1 rounded bg-[#1d5bff] hover:bg-white text-white hover:text-[#0b0b0f] font-black cursor-pointer"
                                        title="Move Earlier"
                                      >
                                        ←
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => handleNudgePlayer(player.id, 1)}
                                        className="px-1.5 py-1 rounded bg-[#1d5bff] hover:bg-white text-white hover:text-[#0b0b0f] font-black cursor-pointer"
                                        title="Move Later"
                                      >
                                        →
                                      </button>
                                    </div>
                                  )}
                                </div>

                                <div className="flex items-center gap-1">
                                  {isAuthorized && (
                                    <>
                                      <label
                                        htmlFor={'direct-photo-' + player.id}
                                        className="cursor-pointer p-1.5 rounded bg-white/10 hover:bg-[#ff6a17] text-white hover:text-[#0b0b0f] transition-all"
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
                                        className="p-1.5 rounded bg-white/10 hover:bg-[#1d5bff] text-white transition-all cursor-pointer"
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
                                        className="p-1.5 rounded bg-rose-500/20 hover:bg-rose-600 text-rose-200 hover:text-white transition-all cursor-pointer"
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

                {/* Interactive Mouse-Friendly Scrubber Control Bar Under Slider */}
                {squadLayout === 'carousel' && displayedPlayers.length > 3 && (
                  <div className="mt-3 flex items-center gap-3 px-1">
                    <button
                      type="button"
                      onClick={() => scrollCarousel('prev')}
                      className="px-3 py-1 rounded-full bg-white hover:bg-[#0b0b0f] hover:text-white border-2 border-[#0b0b0f] text-xs font-black flex items-center gap-1 cursor-pointer transition-colors shrink-0"
                    >
                      <ChevronLeft className="w-3.5 h-3.5" />
                      <span>Prev</span>
                    </button>

                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={scrollProgress}
                      onChange={(e) => handleScrubCarousel(Number(e.target.value))}
                      aria-label="Scroll through squad roster"
                      className="flex-1 accent-[#ff6a17] h-2 cursor-pointer"
                    />

                    <button
                      type="button"
                      onClick={() => scrollCarousel('next')}
                      className="px-3 py-1 rounded-full bg-[#ff6a17] hover:bg-[#0b0b0f] text-[#0b0b0f] hover:text-white border-2 border-[#0b0b0f] text-xs font-black flex items-center gap-1 cursor-pointer transition-colors shrink-0"
                    >
                      <span>Next</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>
            </section>

            {/* MOTIVATING CLUB TOP PERFORMERS SPOTLIGHT (4 Poster Podium Cards) */}
            <section className="space-y-4">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div className="flex items-baseline gap-3">
                  <h3 className="font-stadium text-[36px] sm:text-[44px] leading-[0.88] text-[#0b0b0f] tracking-tight">
                    CLUB TOP PERFORMERS
                  </h3>
                  <span className="text-xs font-mono font-bold text-[#575252] hidden sm:inline">
                    SEASON LEADERS · {clubStats.totalRuns} RUNS · {clubStats.totalWickets} WKTS
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => setActiveTabKey('stats')}
                  className="px-4 py-1.5 rounded-full bg-[#0b0b0f] hover:bg-[#ff6a17] text-white hover:text-[#0b0b0f] border-2 border-[#0b0b0f] text-[11px] font-black uppercase tracking-wider inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <TrendingUp className="w-3.5 h-3.5" />
                  <span>Full Club Stats ↗</span>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  {
                    key: 'runs',
                    label: 'ORANGE CROWN · TOP SCORER',
                    player: clubStats.topScorer,
                    metric: clubStats.topScorer?.runsScored ?? 0,
                    unit: 'RUNS',
                    sub: clubStats.topScorer
                      ? `SR ${Math.round(clubStats.topScorer.strikeRate || 0)} · HS ${clubStats.topScorer.highestScore || 0}`
                      : 'Season opening',
                    bg: '#ff6a17',
                    text: '#0b0b0f',
                    icon: <Flame className="w-4 h-4" />,
                  },
                  {
                    key: 'wickets',
                    label: 'PURPLE CROWN · TOP BOWLER',
                    player: clubStats.topWicketTaker,
                    metric: clubStats.topWicketTaker?.wicketsTaken ?? 0,
                    unit: 'WKTS',
                    sub: clubStats.topWicketTaker
                      ? `ECON ${(clubStats.topWicketTaker.economy || 0).toFixed(1)} · BEST ${clubStats.topWicketTaker.bestBowling || '0/0'}`
                      : 'Season opening',
                    bg: '#7c2ae8',
                    text: '#ffffff',
                    icon: <Target className="w-4 h-4" />,
                  },
                  {
                    key: 'mvp',
                    label: 'CLUB MVP · IMPACT LEADER',
                    player: clubStats.topMvp,
                    metric: clubStats.topMvp?.mvpPoints ? Number(clubStats.topMvp.mvpPoints.toFixed(1)) : 0,
                    unit: 'MVP PTS',
                    sub: clubStats.topMvp
                      ? `${clubStats.topMvp.runsScored || 0}R · ${clubStats.topMvp.wicketsTaken || 0}W · ${clubStats.topMvp.matchesPlayed || 0} MAT`
                      : 'Season opening',
                    bg: '#1d5bff',
                    text: '#ffffff',
                    icon: <Crown className="w-4 h-4" />,
                  },
                  {
                    key: 'power',
                    label: 'POWER HITTER · BOUNDARIES',
                    player: clubStats.topPowerHitter,
                    metric: clubStats.topPowerHitter
                      ? (clubStats.topPowerHitter.sixes || 0) + (clubStats.topPowerHitter.fours || 0)
                      : 0,
                    unit: '4s + 6s',
                    sub: clubStats.topPowerHitter
                      ? `${clubStats.topPowerHitter.sixes || 0} SIXES · ${clubStats.topPowerHitter.fours || 0} FOURS`
                      : 'Season opening',
                    bg: '#ff2e88',
                    text: '#ffffff',
                    icon: <Zap className="w-4 h-4" />,
                  },
                ].map((card) => (
                  <button
                    key={card.key}
                    type="button"
                    onClick={() => card.player && setEnlargedPlayer(card.player)}
                    className="poster-card text-left overflow-hidden flex flex-col justify-between bg-[#0b0b0f] text-white cursor-pointer group"
                  >
                    <div
                      className="px-4 py-2.5 flex items-center justify-between gap-2 border-b-2 border-[#0b0b0f]"
                      style={{ backgroundColor: card.bg, color: card.text }}
                    >
                      <span className="text-[10px] font-black uppercase tracking-wider truncate">
                        {card.label}
                      </span>
                      {card.icon}
                    </div>

                    <div className="p-4 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <div className="font-stadium text-[26px] leading-[0.9] text-white group-hover:text-[#ff6a17] transition-colors truncate">
                          {card.player?.name || 'TBD'}
                        </div>
                        <div className="text-[10px] font-mono text-white/65 mt-1.5">
                          {card.sub}
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <div className="font-stadium text-[42px] leading-[0.82]" style={{ color: card.bg === '#7c2ae8' ? '#c084fc' : card.bg === '#1d5bff' ? '#60a5fa' : card.bg }}>
                          {card.metric}
                        </div>
                        <div className="text-[9px] font-black uppercase tracking-widest text-white/60 mt-1">
                          {card.unit}
                        </div>
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </section>

            {/* REELS & VIDEOS SECTION — Directly on Warm Cream (4-Column Bold Color Frames) */}
            <section className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-baseline gap-3">
                  <h3 className="font-stadium text-[38px] sm:text-[44px] leading-[0.88] text-[#0b0b0f] tracking-tight">
                    REELS &amp; VIDEOS
                  </h3>
                  <span className="text-xs font-mono font-bold text-[#575252] hidden sm:inline">
                    YOUTUBE &amp; INSTAGRAM HIGHLIGHTS
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {team.instagram && (
                    <a
                      href={team.instagram.startsWith('http') ? team.instagram : 'https://instagram.com/' + team.instagram.replace('@', '')}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3.5 py-1.5 rounded-full bg-[#ff2e88] hover:bg-[#0b0b0f] text-white border-2 border-[#0b0b0f] text-[11px] font-black uppercase inline-flex items-center gap-1.5 transition-colors"
                    >
                      <span>Instagram</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                  {team.facebook && (
                    <a
                      href={team.facebook.startsWith('http') ? team.facebook : 'https://facebook.com/' + team.facebook}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3.5 py-1.5 rounded-full bg-[#1d5bff] hover:bg-[#0b0b0f] text-white border-2 border-[#0b0b0f] text-[11px] font-black uppercase inline-flex items-center gap-1.5 transition-colors"
                    >
                      <span>Facebook</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                  {isAuthorized ? (
                    <button
                      type="button"
                      onClick={() => setShowAddVideoForm(v => !v)}
                      className="px-3.5 py-1.5 rounded-full bg-[#ff6a17] hover:bg-[#0b0b0f] text-[#0b0b0f] hover:text-white border-2 border-[#0b0b0f] text-[11px] font-black uppercase inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>{showAddVideoForm ? 'Close' : 'Add Reel / Video'}</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => openAuthModal(team.id)}
                      className="px-3.5 py-1.5 rounded-full bg-[#0b0b0f] hover:bg-[#ff6a17] text-white hover:text-[#0b0b0f] border-2 border-[#0b0b0f] text-[11px] font-black uppercase inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                    >
                      <Video className="w-3.5 h-3.5" />
                      <span>Captain Login to Post</span>
                    </button>
                  )}
                </div>
              </div>

              {isAuthorized && (showAddVideoForm || !team.socialFeed || team.socialFeed.length === 0) && (
                <form onSubmit={handleAddTeamSocialPost} className="p-3.5 rounded-xl bg-white border-2 border-[#0b0b0f] shadow-[4px_4px_0px_#0b0b0f] space-y-2.5">
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                    <input
                      type="url"
                      required
                      value={socialPostUrl}
                      onChange={(e) => { setSocialPostUrl(e.target.value); setSocialPostError(''); }}
                      placeholder="Paste YouTube video/Shorts or Instagram post/Reel URL..."
                      className="sm:col-span-6 px-3 py-2 rounded-lg bg-[#f4efe6]/60 focus:bg-white border-2 border-[#0b0b0f]/25 focus:border-[#0b0b0f] text-xs text-[#0b0b0f] font-semibold placeholder-[#736e6e] outline-none"
                    />
                    <input
                      type="text"
                      value={socialPostTitle}
                      onChange={(e) => setSocialPostTitle(e.target.value)}
                      placeholder="Headline e.g. LAST BALL SIX, MATCHDAY HYPE..."
                      className="sm:col-span-4 px-3 py-2 rounded-lg bg-[#f4efe6]/60 focus:bg-white border-2 border-[#0b0b0f]/25 focus:border-[#0b0b0f] text-xs text-[#0b0b0f] font-semibold placeholder-[#736e6e] outline-none"
                    />
                    <button
                      type="submit"
                      className="sm:col-span-2 px-3 py-2 rounded-lg bg-[#ff6a17] hover:bg-[#0b0b0f] text-[#0b0b0f] hover:text-white border-2 border-[#0b0b0f] text-xs font-black uppercase flex items-center justify-center gap-1 cursor-pointer transition-colors"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add Clip</span>
                    </button>
                  </div>
                  {socialPostError && (
                    <p className="text-[11px] text-rose-600 font-bold">{socialPostError}</p>
                  )}
                </form>
              )}

              {team.socialFeed && team.socialFeed.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  {team.socialFeed.map((post, idx) => {
                    const yt = parseYouTubeUrl(post.url);
                    const ig = parseInstagramUrl(post.url);
                    const frameColors = ['#1d5bff', '#1d5bff', '#ff6a17', '#ff6a17', '#7c2ae8', '#ff2e88'];
                    const frameBg = frameColors[idx % frameColors.length];
                    return (
                      <div
                        key={post.id}
                        className="rounded-2xl p-[6px] shadow-[0_10px_24px_-10px_rgba(11,11,15,0.35)] flex flex-col justify-between transition-transform hover:-translate-y-1"
                        style={{ backgroundColor: frameBg }}
                      >
                        <div className="rounded-xl overflow-hidden bg-[#0b0b0f] flex-1 flex flex-col justify-between">
                          {/* Bold Poster Headline Header Inside Frame (Matches Mockup) */}
                          <div className="px-3 py-2 bg-[#0b0b0f] flex items-center justify-between gap-2 border-b border-white/10">
                            <div className="font-stadium text-[22px] leading-none text-white truncate">
                              {post.title || 'MATCHDAY HYPE'}
                            </div>
                            <div className="flex items-center gap-1 shrink-0">
                              <a
                                href={post.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="p-1 rounded bg-white/10 hover:bg-[#ff6a17] text-white hover:text-[#0b0b0f] transition-colors"
                                title="Open Original Post"
                              >
                                <ExternalLink className="w-3 h-3" />
                              </a>
                              {isAuthorized && (
                                <button
                                  type="button"
                                  onClick={() => handleRemoveTeamSocialPost(post.id)}
                                  className="p-1 rounded bg-rose-500/20 hover:bg-rose-500 text-rose-200 hover:text-white transition-colors cursor-pointer"
                                  title="Remove from feed"
                                >
                                  <Trash2 className="w-3 h-3" />
                                </button>
                              )}
                            </div>
                          </div>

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
                            <div className="relative h-[340px] bg-white overflow-hidden">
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
                              className="h-40 flex flex-col items-center justify-center gap-2 bg-white/5 hover:bg-white/10 transition-colors p-4 text-center"
                            >
                              <ExternalLink className="w-5 h-5 text-[#ff6a17]" />
                              <span className="text-xs font-bold text-white">Open Post</span>
                            </a>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  {[
                    { title: 'LAST BALL SIX', color: '#1d5bff', sub: 'Paste a YouTube highlight link' },
                    { title: 'MATCH HIGHLIGHTS', color: '#1d5bff', sub: 'Showcase big batting & bowling spells' },
                    { title: 'MATCHDAY HYPE', color: '#ff6a17', sub: 'Embed your Instagram Reels' },
                    { title: 'BEST CATCHES', color: '#ff6a17', sub: 'Share top fielding moments' },
                  ].map((slot) => (
                    <button
                      key={slot.title}
                      type="button"
                      onClick={() => {
                        if (isAuthorized) {
                          setShowAddVideoForm(true);
                        } else {
                          openAuthModal(team.id);
                        }
                      }}
                      className="rounded-2xl p-[6px] text-left group cursor-pointer transition-transform hover:-translate-y-1 shadow-[0_10px_24px_-10px_rgba(11,11,15,0.28)]"
                      style={{ backgroundColor: slot.color }}
                    >
                      <div className="rounded-xl bg-[#0b0b0f] px-4 py-5 h-36 flex flex-col justify-between relative overflow-hidden">
                        <div className="pointer-events-none absolute inset-0 poster-halftone-light opacity-15" />
                        <div className="relative z-10 font-stadium text-[24px] leading-none text-white group-hover:text-[#ff6a17] transition-colors">
                          {slot.title}
                        </div>
                        <div className="relative z-10 flex items-center justify-between gap-2">
                          <span className="text-[11px] font-medium text-white/65">{slot.sub}</span>
                          <span className="w-8 h-8 rounded-full bg-white/15 group-hover:bg-[#ff6a17] text-white group-hover:text-[#0b0b0f] flex items-center justify-center shrink-0 transition-colors">
                            <Plus className="w-4 h-4" />
                          </span>
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </section>
          </div>
        )}

        {/* TAB: CLUB STATS & INTERNAL SQUAD LEADERBOARDS */}
        {activeTabKey === 'stats' && (
          <div className="space-y-6">
            {/* Club Aggregate Season Totals Banner */}
            <div className="poster-card bg-[#0b0b0f] text-white p-5 sm:p-8 relative overflow-hidden">
              <div
                className="pointer-events-none absolute -right-12 -top-12 w-72 h-72 rounded-full opacity-25 blur-3xl"
                style={{ backgroundColor: heroAccentColor }}
              />
              <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                <div className="space-y-2">
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#1d5bff] text-white text-[10px] font-black uppercase tracking-widest">
                    <Flame className="w-3 h-3" />
                    <span>Squad Performance Hub</span>
                  </div>
                  <h2 className="font-stadium text-[40px] sm:text-[54px] leading-[0.86] text-[#f4efe6]">
                    {team.name} — CLUB STATS
                  </h2>
                  <p className="text-xs sm:text-sm text-white/70 max-w-xl font-medium">
                    Track top run scorers, wicket takers, power hitters, and MVP leaders across the {team.name} squad. Tap any player row to inspect their collector card.
                  </p>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3">
                  <div className="px-3.5 py-3 rounded-xl bg-white/10 border border-white/15 text-center">
                    <div className="font-stadium text-[34px] sm:text-[38px] leading-none text-[#ff6a17]">{clubStats.totalRuns}</div>
                    <div className="text-[9px] font-bold uppercase tracking-wider text-white/70 mt-1">Total Runs</div>
                  </div>
                  <div className="px-3.5 py-3 rounded-xl bg-white/10 border border-white/15 text-center">
                    <div className="font-stadium text-[34px] sm:text-[38px] leading-none text-[#c084fc]">{clubStats.totalWickets}</div>
                    <div className="text-[9px] font-bold uppercase tracking-wider text-white/70 mt-1">Wickets</div>
                  </div>
                  <div className="px-3.5 py-3 rounded-xl bg-white/10 border border-white/15 text-center">
                    <div className="font-stadium text-[34px] sm:text-[38px] leading-none text-[#ff2e88]">{clubStats.totalSixes} / {clubStats.totalFours}</div>
                    <div className="text-[9px] font-bold uppercase tracking-wider text-white/70 mt-1">6s / 4s</div>
                  </div>
                  <div className="px-3.5 py-3 rounded-xl bg-white/10 border border-white/15 text-center">
                    <div className="font-stadium text-[34px] sm:text-[38px] leading-none text-[#60a5fa]">{clubStats.totalCatches}</div>
                    <div className="text-[9px] font-bold uppercase tracking-wider text-white/70 mt-1">Catches</div>
                  </div>
                </div>
              </div>
            </div>

            {/* Category Switcher Pills */}
            <div className="flex flex-wrap items-center gap-2">
              {[
                { id: 'runs' as const, label: 'Top Batters', color: '#ff6a17', text: '#0b0b0f', icon: <Flame className="w-3.5 h-3.5" /> },
                { id: 'wickets' as const, label: 'Top Bowlers', color: '#7c2ae8', text: '#ffffff', icon: <Target className="w-3.5 h-3.5" /> },
                { id: 'mvp' as const, label: 'Club MVP', color: '#1d5bff', text: '#ffffff', icon: <Crown className="w-3.5 h-3.5" /> },
                { id: 'boundaries' as const, label: 'Power Hitters (4s & 6s)', color: '#ff2e88', text: '#ffffff', icon: <Zap className="w-3.5 h-3.5" /> },
              ].map((cat) => {
                const active = clubStatCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setClubStatCategory(cat.id)}
                    style={active ? { backgroundColor: cat.color, color: cat.text } : undefined}
                    className={`px-4 py-2 rounded-full border-2 border-[#0b0b0f] text-xs font-black uppercase tracking-wider inline-flex items-center gap-1.5 transition-all cursor-pointer ${
                      active ? 'shadow-[3px_3px_0px_#0b0b0f]' : 'bg-white text-[#0b0b0f] hover:bg-[#0b0b0f] hover:text-white'
                    }`}
                  >
                    {cat.icon}
                    <span>{cat.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Ranked Leaderboard Table with Visual Motivation Progress Bars */}
            {(() => {
              const list =
                clubStatCategory === 'runs'
                  ? clubStats.battingLeaders
                  : clubStatCategory === 'wickets'
                  ? clubStats.bowlingLeaders
                  : clubStatCategory === 'mvp'
                  ? clubStats.mvpLeaders
                  : clubStats.boundaryLeaders;

              const getPrimaryVal = (p: Player) =>
                clubStatCategory === 'runs'
                  ? p.runsScored || 0
                  : clubStatCategory === 'wickets'
                  ? p.wicketsTaken || 0
                  : clubStatCategory === 'mvp'
                  ? Number((p.mvpPoints || 0).toFixed(1))
                  : (p.sixes || 0) * 6 + (p.fours || 0) * 4;

              const maxVal = Math.max(1, ...list.map(getPrimaryVal));
              const barColor =
                clubStatCategory === 'runs'
                  ? '#ff6a17'
                  : clubStatCategory === 'wickets'
                  ? '#7c2ae8'
                  : clubStatCategory === 'mvp'
                  ? '#1d5bff'
                  : '#ff2e88';

              return (
                <div className="poster-card bg-white overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse min-w-[540px]">
                      <thead>
                        <tr className="bg-[#0b0b0f] text-white text-[10px] font-mono uppercase tracking-wider">
                          <th className="py-3 px-4 w-14">Rank</th>
                          <th className="py-3 px-4">Player</th>
                          <th className="py-3 px-3 text-center">MAT</th>
                          {clubStatCategory === 'runs' && (
                            <>
                              <th className="py-3 px-3 text-center">RUNS</th>
                              <th className="py-3 px-3 text-center">HS</th>
                              <th className="py-3 px-3 text-center">SR</th>
                            </>
                          )}
                          {clubStatCategory === 'wickets' && (
                            <>
                              <th className="py-3 px-3 text-center">WKTS</th>
                              <th className="py-3 px-3 text-center">BEST</th>
                              <th className="py-3 px-3 text-center">ECON</th>
                            </>
                          )}
                          {clubStatCategory === 'mvp' && (
                            <>
                              <th className="py-3 px-3 text-center">MVP</th>
                              <th className="py-3 px-3 text-center">RUNS</th>
                              <th className="py-3 px-3 text-center">WKTS</th>
                            </>
                          )}
                          {clubStatCategory === 'boundaries' && (
                            <>
                              <th className="py-3 px-3 text-center">6s</th>
                              <th className="py-3 px-3 text-center">4s</th>
                              <th className="py-3 px-3 text-center">BNDRY RUNS</th>
                            </>
                          )}
                          <th className="py-3 px-4 w-44 hidden sm:table-cell">Race to #1</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#0b0b0f]/10 text-xs">
                        {list.slice(0, 15).map((p, i) => {
                          const val = getPrimaryVal(p);
                          const pct = Math.min(100, Math.round((val / maxVal) * 100));
                          const rankBadge =
                            i === 0
                              ? 'bg-[#ff6a17] text-[#0b0b0f]'
                              : i === 1
                              ? 'bg-[#0b0b0f] text-white'
                              : i === 2
                              ? 'bg-[#1d5bff] text-white'
                              : 'bg-[#f4efe6] text-[#575252]';

                          return (
                            <tr
                              key={p.id}
                              onClick={() => setEnlargedPlayer(p)}
                              className="hover:bg-[#f4efe6]/70 transition-colors cursor-pointer"
                            >
                              <td className="py-3 px-4">
                                <span className={`inline-flex items-center justify-center w-7 h-7 rounded-full font-stadium text-[17px] leading-none border border-[#0b0b0f]/20 ${rankBadge}`}>
                                  {i + 1}
                                </span>
                              </td>
                              <td className="py-3 px-4">
                                <div className="flex items-center gap-2.5">
                                  <span className="font-mono text-[11px] font-bold text-[#575252] w-7">
                                    #{String(p.jerseyNumber ?? 0).padStart(2, '0')}
                                  </span>
                                  <div>
                                    <div className="font-bold text-[#0b0b0f] text-sm leading-tight">
                                      {p.name}
                                    </div>
                                    <div className="text-[10px] font-semibold text-[#575252]">
                                      {getRoleLabel(p.role)}
                                    </div>
                                  </div>
                                </div>
                              </td>
                              <td className="py-3 px-3 text-center font-mono font-bold text-[#575252]">
                                {p.matchesPlayed ?? 0}
                              </td>
                              {clubStatCategory === 'runs' && (
                                <>
                                  <td className="py-3 px-3 text-center font-stadium text-[24px] leading-none text-[#ff6a17]">
                                    {p.runsScored || 0}
                                  </td>
                                  <td className="py-3 px-3 text-center font-mono font-bold text-[#0b0b0f]">
                                    {p.highestScore || 0}
                                  </td>
                                  <td className="py-3 px-3 text-center font-mono font-bold text-[#575252]">
                                    {Math.round(p.strikeRate || 0)}
                                  </td>
                                </>
                              )}
                              {clubStatCategory === 'wickets' && (
                                <>
                                  <td className="py-3 px-3 text-center font-stadium text-[24px] leading-none text-[#7c2ae8]">
                                    {p.wicketsTaken || 0}
                                  </td>
                                  <td className="py-3 px-3 text-center font-mono font-bold text-[#0b0b0f]">
                                    {p.bestBowling || '0/0'}
                                  </td>
                                  <td className="py-3 px-3 text-center font-mono font-bold text-[#575252]">
                                    {(p.economy || 0).toFixed(1)}
                                  </td>
                                </>
                              )}
                              {clubStatCategory === 'mvp' && (
                                <>
                                  <td className="py-3 px-3 text-center font-stadium text-[24px] leading-none text-[#1d5bff]">
                                    {(p.mvpPoints || 0).toFixed(1)}
                                  </td>
                                  <td className="py-3 px-3 text-center font-mono font-bold text-[#0b0b0f]">
                                    {p.runsScored || 0}
                                  </td>
                                  <td className="py-3 px-3 text-center font-mono font-bold text-[#575252]">
                                    {p.wicketsTaken || 0}
                                  </td>
                                </>
                              )}
                              {clubStatCategory === 'boundaries' && (
                                <>
                                  <td className="py-3 px-3 text-center font-stadium text-[24px] leading-none text-[#ff2e88]">
                                    {p.sixes || 0}
                                  </td>
                                  <td className="py-3 px-3 text-center font-mono font-bold text-[#0b0b0f]">
                                    {p.fours || 0}
                                  </td>
                                  <td className="py-3 px-3 text-center font-mono font-bold text-[#575252]">
                                    {(p.sixes || 0) * 6 + (p.fours || 0) * 4}
                                  </td>
                                </>
                              )}
                              <td className="py-3 px-4 hidden sm:table-cell">
                                <div className="w-full h-2.5 rounded-full bg-[#f4efe6] border border-[#0b0b0f]/20 overflow-hidden">
                                  <div
                                    className="h-full rounded-full transition-all duration-500"
                                    style={{ width: `${val > 0 ? Math.max(8, pct) : 0}%`, backgroundColor: barColor }}
                                  />
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              );
            })()}
          </div>
        )}

        {/* TAB: TITLES & TEAM HISTORY (Previous Wins, Trophies & Club Legacy) */}
        {activeTabKey === 'titles' && (
          <div className="space-y-6">
            {/* Club Legacy Banner & Trophy Counters */}
            <div className="poster-card bg-[#0b0b0f] text-white p-6 sm:p-8 relative overflow-hidden">
              <div
                className="pointer-events-none absolute -right-16 -top-16 w-72 h-72 rounded-full opacity-25 blur-3xl"
                style={{ backgroundColor: heroAccentColor }}
              />
              <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                <div className="space-y-2">
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#ff6a17] text-[#0b0b0f] text-[10px] font-black uppercase tracking-widest">
                    <Sparkles className="w-3 h-3" />
                    <span>Club Honours &amp; Trophy Cabinet</span>
                  </div>
                  <h2 className="font-stadium text-[44px] sm:text-[56px] leading-[0.86] text-[#f4efe6]">
                    {team.name} — TITLES &amp; HISTORY
                  </h2>
                  <p className="text-xs sm:text-sm text-white/70 max-w-xl font-medium">
                    Championship wins, finals appearances, and tournament milestones achieved by {team.name} since {team.establishedYear || 2022}.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <div className="px-4 py-3 rounded-xl bg-white/10 border border-white/15 text-center min-w-[92px]">
                    <div className="font-stadium text-[38px] leading-none text-[#ff6a17]">{championshipCount}</div>
                    <div className="text-[10px] font-bold uppercase tracking-wider text-white/70 mt-1">Titles Won</div>
                  </div>
                  <div className="px-4 py-3 rounded-xl bg-white/10 border border-white/15 text-center min-w-[92px]">
                    <div className="font-stadium text-[38px] leading-none text-[#60a5fa]">{runnerUpCount}</div>
                    <div className="text-[10px] font-bold uppercase tracking-wider text-white/70 mt-1">Finals / RU</div>
                  </div>
                  <div className="px-4 py-3 rounded-xl bg-white/10 border border-white/15 text-center min-w-[92px]">
                    <div className="font-stadium text-[38px] leading-none text-[#f4efe6]">{team.establishedYear || 2022}</div>
                    <div className="text-[10px] font-bold uppercase tracking-wider text-white/70 mt-1">Founded</div>
                  </div>
                </div>
              </div>

              <div className="relative z-10 mt-6 pt-4 border-t border-white/15 flex flex-wrap items-center justify-between gap-3">
                <span className="text-xs text-white/60 font-medium">
                  {combinedTitles.length > 0
                    ? `${combinedTitles.length} recorded honour${combinedTitles.length > 1 ? 's' : ''} in ${team.name}'s history`
                    : 'No previous wins recorded yet — add your club’s championships & milestones below.'}
                </span>

                {isAuthorized ? (
                  <button
                    type="button"
                    onClick={() => setShowAddTitleForm(v => !v)}
                    className="px-4 py-2 rounded-full bg-[#ff6a17] hover:bg-white text-[#0b0b0f] font-black text-xs uppercase tracking-wider inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>{showAddTitleForm ? 'Close Form' : 'Add Previous Win / Title'}</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => openAuthModal(team.id)}
                    className="px-4 py-2 rounded-full bg-white/15 hover:bg-[#ff6a17] text-white hover:text-[#0b0b0f] border border-white/25 font-black text-xs uppercase tracking-wider inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <KeyRound className="w-3.5 h-3.5" />
                    <span>Captain Login to Add Titles</span>
                  </button>
                )}
              </div>
            </div>

            {/* Add Previous Win / Title Form (Captains & Admins) */}
            {isAuthorized && (showAddTitleForm || combinedTitles.length === 0) && (
              <form
                onSubmit={handleAddTitleEntry}
                className="poster-card bg-white p-5 sm:p-6 space-y-4"
              >
                <div className="flex items-center justify-between border-b-2 border-[#0b0b0f]/10 pb-3">
                  <h3 className="font-stadium text-[28px] leading-none text-[#0b0b0f] flex items-center gap-2">
                    <Trophy className="w-5 h-5 text-[#ff6a17]" />
                    <span>Add Club Title or Tournament Milestone</span>
                  </h3>
                  {combinedTitles.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setShowAddTitleForm(false)}
                      className="text-xs font-bold text-[#575252] hover:text-[#0b0b0f] cursor-pointer"
                    >
                      Close ✕
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 text-xs">
                  <div className="sm:col-span-5">
                    <label className="block font-black uppercase tracking-wider text-[10px] text-[#575252] mb-1">
                      Title / Achievement Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={titleName}
                      onChange={(e) => setTitleName(e.target.value)}
                      placeholder="e.g. Hessen T20 Cup Champions"
                      className="w-full px-3 py-2 rounded-xl border-2 border-[#0b0b0f]/20 focus:border-[#0b0b0f] bg-[#f4efe6]/50 focus:bg-white font-bold outline-none"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block font-black uppercase tracking-wider text-[10px] text-[#575252] mb-1">
                      Year *
                    </label>
                    <input
                      type="text"
                      required
                      value={titleYear}
                      onChange={(e) => setTitleYear(e.target.value)}
                      placeholder="2025"
                      className="w-full px-3 py-2 rounded-xl border-2 border-[#0b0b0f]/20 focus:border-[#0b0b0f] bg-[#f4efe6]/50 focus:bg-white font-mono font-bold outline-none"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block font-black uppercase tracking-wider text-[10px] text-[#575252] mb-1">
                      Finish / Type
                    </label>
                    <select
                      value={titleResult}
                      onChange={(e) => setTitleResult(e.target.value as TeamTitleEntry['result'])}
                      className="w-full px-3 py-2 rounded-xl border-2 border-[#0b0b0f]/20 focus:border-[#0b0b0f] bg-[#f4efe6]/50 focus:bg-white font-bold outline-none cursor-pointer"
                    >
                      <option value="champion">🏆 Champion</option>
                      <option value="runner_up">🥈 Runner-Up</option>
                      <option value="semi_finalist">🥉 Semi-Finalist</option>
                      <option value="award">⭐ Special Award</option>
                    </select>
                  </div>

                  <div className="sm:col-span-3">
                    <label className="block font-black uppercase tracking-wider text-[10px] text-[#575252] mb-1">
                      Tournament / League
                    </label>
                    <input
                      type="text"
                      value={titleTournament}
                      onChange={(e) => setTitleTournament(e.target.value)}
                      placeholder="e.g. Ruchi Masters Season 04"
                      className="w-full px-3 py-2 rounded-xl border-2 border-[#0b0b0f]/20 focus:border-[#0b0b0f] bg-[#f4efe6]/50 focus:bg-white font-bold outline-none"
                    />
                  </div>

                  <div className="sm:col-span-5">
                    <label className="block font-black uppercase tracking-wider text-[10px] text-[#575252] mb-1">
                      Final Match / Winning Margin
                    </label>
                    <input
                      type="text"
                      value={titleOpponent}
                      onChange={(e) => setTitleOpponent(e.target.value)}
                      placeholder="e.g. Defeated Frankfurt Strikers by 6 wickets"
                      className="w-full px-3 py-2 rounded-xl border-2 border-[#0b0b0f]/20 focus:border-[#0b0b0f] bg-[#f4efe6]/50 focus:bg-white font-semibold outline-none"
                    />
                  </div>

                  <div className="sm:col-span-3">
                    <label className="block font-black uppercase tracking-wider text-[10px] text-[#575252] mb-1">
                      Captain
                    </label>
                    <input
                      type="text"
                      value={titleCaptain}
                      onChange={(e) => setTitleCaptain(e.target.value)}
                      placeholder={captain?.name || 'Captain Name'}
                      className="w-full px-3 py-2 rounded-xl border-2 border-[#0b0b0f]/20 focus:border-[#0b0b0f] bg-[#f4efe6]/50 focus:bg-white font-semibold outline-none"
                    />
                  </div>

                  <div className="sm:col-span-4">
                    <label className="block font-black uppercase tracking-wider text-[10px] text-[#575252] mb-1">
                      Trophy / Celebration Photo (Optional)
                    </label>
                    <div className="flex items-center gap-2">
                      <label className="cursor-pointer px-3 py-2 rounded-xl bg-[#0b0b0f] hover:bg-[#ff6a17] text-white hover:text-[#0b0b0f] font-black text-[11px] inline-flex items-center gap-1.5 transition-colors">
                        <Upload className="w-3.5 h-3.5" />
                        <span>{titlePhoto ? 'Change Photo' : 'Upload Photo'}</span>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={async (e) => {
                            const f = e.target.files && e.target.files[0];
                            if (f) {
                              try {
                                const b64 = await processBannerPhoto(f);
                                setTitlePhoto(b64);
                              } catch (err) {
                                console.error(err);
                              }
                            }
                          }}
                        />
                      </label>
                      {titlePhoto && (
                        <img
                          src={titlePhoto}
                          alt="Trophy preview"
                          className="w-10 h-10 rounded-lg object-cover border-2 border-[#0b0b0f]"
                        />
                      )}
                    </div>
                  </div>

                  <div className="sm:col-span-12">
                    <label className="block font-black uppercase tracking-wider text-[10px] text-[#575252] mb-1">
                      Memorable Highlights / Story (Optional)
                    </label>
                    <textarea
                      rows={2}
                      value={titleNotes}
                      onChange={(e) => setTitleNotes(e.target.value)}
                      placeholder="Share standout performances, unbeaten streak, or special memories from this victory..."
                      className="w-full px-3 py-2 rounded-xl border-2 border-[#0b0b0f]/20 focus:border-[#0b0b0f] bg-[#f4efe6]/50 focus:bg-white font-medium outline-none"
                    />
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="submit"
                    className="px-5 py-2.5 rounded-full bg-[#ff6a17] hover:bg-[#0b0b0f] text-[#0b0b0f] hover:text-white border-2 border-[#0b0b0f] font-black text-xs uppercase tracking-wider inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <Trophy className="w-4 h-4" />
                    <span>Save to Team History</span>
                  </button>
                </div>
              </form>
            )}

            {/* Trophy & Club History Showcase Cards */}
            {combinedTitles.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {combinedTitles.map((item) => {
                  const accent =
                    item.result === 'champion'
                      ? { bg: '#ff6a17', badge: 'CHAMPIONS', text: '#0b0b0f' }
                      : item.result === 'runner_up'
                      ? { bg: '#1d5bff', badge: 'RUNNER-UP', text: '#ffffff' }
                      : item.result === 'semi_finalist'
                      ? { bg: '#7c2ae8', badge: 'SEMI-FINALIST', text: '#ffffff' }
                      : { bg: '#ff2e88', badge: 'CLUB HONOUR', text: '#ffffff' };

                  return (
                    <div
                      key={item.id}
                      className="poster-card bg-white overflow-hidden flex flex-col justify-between"
                    >
                      <div>
                        {/* Colored Top Band */}
                        <div
                          className="px-5 py-3.5 flex items-center justify-between gap-2 border-b-2 border-[#0b0b0f]"
                          style={{ backgroundColor: accent.bg, color: accent.text }}
                        >
                          <div className="flex items-center gap-2">
                            {item.result === 'champion' ? (
                              <Trophy className="w-4 h-4 shrink-0" />
                            ) : (
                              <Award className="w-4 h-4 shrink-0" />
                            )}
                            <span className="text-[11px] font-black uppercase tracking-widest">
                              {accent.badge}
                            </span>
                          </div>
                          <span className="px-2.5 py-0.5 rounded-full bg-[#0b0b0f] text-white font-stadium text-[18px] leading-none">
                            {item.year}
                          </span>
                        </div>

                        {item.photoUrl && (
                          <div className="h-44 overflow-hidden bg-[#0b0b0f] border-b-2 border-[#0b0b0f]">
                            <img
                              src={item.photoUrl}
                              alt={item.title}
                              className="w-full h-full object-cover"
                            />
                          </div>
                        )}

                        <div className="p-5 space-y-2.5">
                          {item.tournament && (
                            <div className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#575252]">
                              {item.tournament}
                            </div>
                          )}
                          <h4 className="font-stadium text-[28px] leading-[0.92] text-[#0b0b0f]">
                            {item.title}
                          </h4>
                          {item.opponent && (
                            <p className="text-xs font-bold text-[#0b0b0f]/80">
                              {item.opponent}
                            </p>
                          )}
                          {item.captain && (
                            <p className="text-[11px] font-semibold text-[#575252] flex items-center gap-1.5">
                              <Crown className="w-3.5 h-3.5 text-[#ff6a17]" />
                              <span>Captain: {item.captain}</span>
                            </p>
                          )}
                          {item.notes && (
                            <p className="text-xs text-[#575252] leading-relaxed pt-1 border-t border-[#0b0b0f]/10">
                              {item.notes}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="px-5 py-3 bg-[#f4efe6] border-t border-[#0b0b0f]/15 flex items-center justify-between text-[10px] font-bold">
                        <span className="uppercase tracking-wider text-[#575252]">
                          {item.isOfficial ? 'Official Ruchi Masters Record' : 'Club History Archive'}
                        </span>
                        {isAuthorized && !item.isOfficial && (
                          <button
                            type="button"
                            onClick={() => handleDeleteTitleEntry(item.id)}
                            className="inline-flex items-center gap-1 text-rose-600 hover:text-rose-800 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Remove</span>
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="poster-card bg-white p-8 text-center space-y-2">
                <Trophy className="w-10 h-10 text-[#ff6a17] mx-auto" />
                <h4 className="font-stadium text-[30px] leading-none text-[#0b0b0f]">
                  Start Building {team.name}&apos;s Trophy Room
                </h4>
                <p className="text-xs text-[#575252] max-w-md mx-auto font-medium">
                  Showcase previous tournament victories, finals runs, and club milestones so visitors and rival teams can explore your full cricket legacy.
                </p>
              </div>
            )}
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
      </div>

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
