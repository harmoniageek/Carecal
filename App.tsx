
import { Camera, Check, Coins, Ghost, Info, LayoutGrid, Package, ShieldAlert, Sparkles, Trophy, User, X, Box, Heart, AlertTriangle, RefreshCcw } from 'lucide-react';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { BASE_QUESTS, ALTERNATIVE_QUESTS, getRankForLevel, LEVEL_UP_COINS, MATERIALS, ROLL_COST } from './constants';
import { MaterialReward, PlayerStats, Quest } from './types';

const App: React.FC = () => {
  // Helper to get Brasilia Midnight timestamp
  const getNextMidnightBrasilia = () => {
    const now = new Date();
    const brString = now.toLocaleString("en-US", { timeZone: "America/Sao_Paulo" });
    const brTime = new Date(brString);
    const nextMidnight = new Date(brTime);
    nextMidnight.setHours(24, 0, 0, 0);
    const diff = nextMidnight.getTime() - brTime.getTime();
    return Date.now() + diff;
  };

  // --- ESTADO INICIAL / PERSISTÊNCIA ---
  const [stats, setStats] = useState<PlayerStats>(() => {
    const saved = localStorage.getItem('sl_system_stats');
    if (saved) {
      const parsed = JSON.parse(saved);
      if (parsed.carecaCoins === undefined) parsed.carecaCoins = 100;
      if (!parsed.inventory) parsed.inventory = {};
      return parsed;
    }
    return {
      level: 1,
      xp: 0,
      maxXp: 15,
      streak: 0,
      name: 'SUNG JIN-WOO',
      rank: 'Rank-E',
      lastUpdate: Date.now(),
      isPenaltyActive: false,
      profileImage: null,
      hadRecentPenalty: false,
      carecaCoins: 100,
      inventory: {},
    };
  });

  const [quests, setQuests] = useState<Quest[]>(() => {
    const saved = localStorage.getItem('sl_system_quests');
    if (saved) return JSON.parse(saved);
    const initialLevel = 1;
    return BASE_QUESTS.map(q => {
        let count = q.baseCount;
        if (q.unit === 'reps') count = 10 + (initialLevel - 1) * 5;
        else if (q.unit === 'km') count = initialLevel;
        return {
          ...q,
          baseCount: count,
          currentCount: 0,
          completed: false,
        }
    });
  });

  const [rewardClaimedToday, setRewardClaimedToday] = useState<boolean>(() => {
    const saved = localStorage.getItem('sl_system_reward_claimed');
    return saved === 'true';
  });

  const [resetTime, setResetTime] = useState<number>(() => {
    const saved = localStorage.getItem('sl_system_reset_time_v2');
    return saved ? Number(saved) : getNextMidnightBrasilia();
  });

  const [timeLeft, setTimeLeft] = useState<number>(0);
  const [showLevelUp, setShowLevelUp] = useState(false);
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [showGacha, setShowGacha] = useState(false);
  const [showInventory, setShowInventory] = useState(false);
  const [isRolling, setIsRolling] = useState(false);
  const [rolledItem, setRolledItem] = useState<MaterialReward | null>(null);
  const [showCoinReward, setShowCoinReward] = useState(false);
  
  // Alternative Quest State
  const [showAlternativeDialog, setShowAlternativeDialog] = useState(false);
  const [currentAlternatives, setCurrentAlternatives] = useState<string[]>([]);
  const [rerollsUsed, setRerollsUsed] = useState(0);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // --- PERSISTÊNCIA ---
  useEffect(() => {
    localStorage.setItem('sl_system_stats', JSON.stringify(stats));
  }, [stats]);

  useEffect(() => {
    localStorage.setItem('sl_system_quests', JSON.stringify(quests));
  }, [quests]);

  useEffect(() => {
    localStorage.setItem('sl_system_reset_time_v2', resetTime.toString());
  }, [resetTime]);

  useEffect(() => {
    localStorage.setItem('sl_system_reward_claimed', rewardClaimedToday.toString());
  }, [rewardClaimedToday]);

  const getScaledQuests = useCallback((level: number, isPenalty: boolean) => {
    return BASE_QUESTS.map(q => {
      let count = q.baseCount;
      if (q.unit === 'reps') {
        count = 10 + (level - 1) * 5;
      } else if (q.unit === 'km') {
        count = level;
      }
      const finalCount = isPenalty ? count * 2 : count;
      return {
        ...q,
        baseCount: finalCount,
        currentCount: 0,
        completed: false,
      };
    });
  }, []);

  const checkLevelUp = useCallback((currentStats: PlayerStats) => {
    const requiredDays = currentStats.hadRecentPenalty ? 5 : 15;
    if (currentStats.streak >= requiredDays) {
      const newLevel = currentStats.level + 1;
      setShowLevelUp(true);
      setTimeout(() => setShowLevelUp(false), 4000);
      const updatedStats = {
        ...currentStats,
        level: newLevel,
        streak: 0,
        hadRecentPenalty: false,
        carecaCoins: currentStats.carecaCoins + LEVEL_UP_COINS,
        rank: getRankForLevel(newLevel)
      };
      setQuests(getScaledQuests(newLevel, updatedStats.isPenaltyActive));
      return updatedStats;
    }
    return currentStats;
  }, [getScaledQuests]);

  const handleDayReset = useCallback((isSuccess: boolean) => {
    const nextMidnight = getNextMidnightBrasilia();
    setResetTime(nextMidnight);
    setRewardClaimedToday(false);
    setStats(prev => {
      let newStats = { ...prev };
      if (isSuccess) {
        newStats.streak += 1;
        newStats.isPenaltyActive = false;
        newStats = checkLevelUp(newStats);
      } else {
        newStats.streak = 0;
        newStats.isPenaltyActive = true;
        newStats.hadRecentPenalty = true;
      }
      setQuests(getScaledQuests(newStats.level, newStats.isPenaltyActive));
      return newStats;
    });
  }, [checkLevelUp, getScaledQuests]);

  useEffect(() => {
    const timer = setInterval(() => {
      const now = Date.now();
      const remaining = resetTime - now;
      if (remaining <= 0) {
        const allDone = quests.every(q => q.completed);
        handleDayReset(allDone);
      } else {
        setTimeLeft(remaining);
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [resetTime, quests, handleDayReset]);

  const rollGacha = () => {
    if (stats.carecaCoins < ROLL_COST) return;
    setShowGacha(true);
    setIsRolling(true);
    setRolledItem(null);
    setTimeout(() => {
      const random = Math.random();
      let cumulative = 0;
      let selected: MaterialReward = MATERIALS[0];
      for (const m of MATERIALS) {
        cumulative += m.chance;
        if (random <= cumulative) {
          selected = m;
          break;
        }
      }
      setRolledItem(selected);
      setIsRolling(false);
      setStats(prev => {
        const newInv = { ...prev.inventory };
        newInv[selected.id] = (newInv[selected.id] || 0) + 1;
        return {
          ...prev,
          carecaCoins: prev.carecaCoins - ROLL_COST,
          inventory: newInv
        };
      });
    }, 1500);
  };

  const updateProgress = (id: string, amount: number) => {
    setQuests(prev => {
      const updated = prev.map(q => {
        if (q.id === id) {
          const newCount = Math.min(q.baseCount, Math.max(0, q.currentCount + amount));
          return { ...q, currentCount: newCount, completed: newCount >= q.baseCount };
        }
        return q;
      });
      const allCompleted = updated.every(q => q.completed);
      if (allCompleted && !rewardClaimedToday) {
        setRewardClaimedToday(true);
        setStats(s => ({ ...s, carecaCoins: s.carecaCoins + 20 }));
        setShowCoinReward(true);
        setTimeout(() => setShowCoinReward(false), 3000);
      }
      return updated;
    });
  };

  const openAlternativeDialog = () => {
    // Reset rerolls and pick initial 3 random quests
    setRerollsUsed(0);
    const shuffled = [...ALTERNATIVE_QUESTS].sort(() => 0.5 - Math.random());
    setCurrentAlternatives(shuffled.slice(0, 3));
    setShowAlternativeDialog(true);
  };

  const rerollAlternatives = () => {
    if (rerollsUsed >= 2) return;
    
    setRerollsUsed(prev => prev + 1);
    const shuffled = [...ALTERNATIVE_QUESTS].sort(() => 0.5 - Math.random());
    setCurrentAlternatives(shuffled.slice(0, 3));
  };

  const selectAlternative = () => {
    // When an alternative is chosen, mark all as done
    setQuests(prev => {
      const updated = prev.map(q => ({ ...q, currentCount: q.baseCount, completed: true }));
      if (!rewardClaimedToday) {
        setRewardClaimedToday(true);
        setStats(s => ({ ...s, carecaCoins: s.carecaCoins + 20 }));
        setShowCoinReward(true);
        setTimeout(() => setShowCoinReward(false), 3000);
      }
      return updated;
    });
    setShowAlternativeDialog(false);
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setStats(prev => ({ ...prev, profileImage: reader.result as string }));
      };
      reader.readAsDataURL(file);
    }
  };

  const formatTime = (ms: number) => {
    const totalSec = Math.floor(Math.max(0, ms) / 1000);
    const h = Math.floor(totalSec / 3600);
    const m = Math.floor((totalSec % 3600) / 60);
    const s = totalSec % 60;
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const requiredDays = stats.hadRecentPenalty ? 5 : 15;

  return (
    <div className={`min-h-screen relative flex flex-col p-4 max-w-md mx-auto overflow-hidden transition-all duration-1000 ${stats.isPenaltyActive ? 'bg-red-950/30' : 'bg-[#010409]'}`}>
      <div className="scanline"></div>

      {showCoinReward && (
        <div className="fixed top-24 left-1/2 -translate-x-1/2 z-[1000] bg-yellow-400 text-black font-system font-black px-4 py-2 rounded shadow-[0_0_20px_rgba(255,255,0,0.5)] flex items-center gap-2 animate-bounce">
          <Sparkles size={16} /> +20 CARECA COINS! <Coins size={16} />
        </div>
      )}

      <header className="mb-6 flex flex-col items-center">
        <div className="relative group mb-4">
          <div 
            className={`w-20 h-20 rounded-full border-2 p-1 overflow-hidden transition-all duration-500 bg-black/40 cursor-pointer ${stats.isPenaltyActive ? 'border-red-500 shadow-[0_0_15px_rgba(255,0,0,0.4)]' : 'border-[#00a2ff] shadow-[0_0_15px_rgba(0,162,255,0.4)]'}`}
            onClick={() => setIsEditingProfile(true)}
          >
            {stats.profileImage ? (
              <img src={stats.profileImage} alt="Profile" className="w-full h-full object-cover rounded-full" />
            ) : (
              <div className="w-full h-full flex items-center justify-center bg-blue-900/20 rounded-full">
                <User size={32} className="text-[#00a2ff]" />
              </div>
            )}
          </div>
          <div className="absolute -bottom-1 -right-1 bg-[#010409] border border-[#00a2ff]/50 px-2 py-0.5 rounded text-[8px] font-system text-white tracking-widest">
            {stats.rank}
          </div>
        </div>
        <h2 className="text-sm font-system font-black tracking-[0.3em] text-white mb-2 uppercase italic">{stats.name}</h2>
        <div className="w-full max-w-[240px] space-y-1">
          <div className="flex justify-between items-center text-[8px] font-system tracking-widest text-[#00a2ff]">
            <span>NÍVEL {stats.level}</span>
            <span className="opacity-60">{stats.streak} / {requiredDays} DIAS</span>
          </div>
          <div className="h-1 bg-blue-900/30 rounded-full border border-[#00a2ff]/30 overflow-hidden">
            <div 
              className="h-full bg-[#00a2ff] shadow-[0_0_8px_#00a2ff] transition-all duration-1000"
              style={{ width: `${(stats.streak / requiredDays) * 100}%` }}
            />
          </div>
        </div>
      </header>

      <main className="flex-1 flex flex-col gap-6 overflow-y-auto pb-24 custom-scrollbar pr-1">
        <div className="flex items-center justify-between px-2 gap-2">
           <h1 className={`text-xl sm:text-2xl font-system font-black tracking-tighter italic uppercase whitespace-nowrap ${stats.isPenaltyActive ? 'text-red-500 neon-text-red animate-pulse' : 'text-white neon-text'}`}>
              {stats.isPenaltyActive ? 'Sobrevivência' : 'Missões Diárias'}
           </h1>
           <div className="flex items-center gap-1 text-yellow-400 font-system text-[8px] sm:text-[10px] tracking-tight uppercase whitespace-nowrap bg-yellow-400/5 px-2 py-1.5 border border-yellow-400/20 rounded-sm">
              <Coins size={10} /> <span>Careca coins: <span className="text-white font-black">{stats.carecaCoins}</span></span>
           </div>
        </div>

        <div className={`p-6 relative flex flex-col system-gradient backdrop-blur-sm ${stats.isPenaltyActive ? 'neon-border-red penalty-gradient' : 'neon-border'}`}>
          <div className="flex items-center justify-between mb-6 border-b border-[#00a2ff]/20 pb-3">
            <div className="flex items-center gap-2">
              <Info className={stats.isPenaltyActive ? 'text-red-500' : 'text-[#00a2ff]'} size={18} />
              <span className={`font-system font-bold text-[10px] tracking-[0.3em] ${stats.isPenaltyActive ? 'text-red-500' : 'text-[#00a2ff]'}`}>
                INFORMAÇÕES DA MISSÃO
              </span>
            </div>
            {!quests.every(q => q.completed) && (
              <button 
                onClick={openAlternativeDialog}
                className="flex items-center gap-1.5 px-2 py-1 bg-white/5 border border-white/10 text-[9px] font-system font-black text-white hover:bg-white/10 active:scale-95 transition-all italic tracking-tighter"
              >
                <AlertTriangle size={10} className="text-yellow-500" /> PULAR MISSÃO
              </button>
            )}
          </div>

          <div className="space-y-8">
            {quests.map((q) => (
              <div key={q.id} className="flex items-start gap-4 group">
                <div 
                    onClick={() => updateProgress(q.id, 1)}
                    className={`w-10 h-10 border-2 shrink-0 transition-all duration-300 flex items-center justify-center cursor-pointer mt-1 ${
                      q.completed 
                      ? (stats.isPenaltyActive ? 'bg-red-500 border-red-500 shadow-[0_0_10px_rgba(255,0,0,0.5)]' : 'bg-[#00a2ff] border-[#00a2ff] shadow-[0_0_10px_rgba(0,162,255,0.5)]') 
                      : 'border-white/30 group-hover:border-white/60'
                    }`}
                  >
                    {q.completed && <Check size={28} className="text-black stroke-[4px]" />}
                </div>
                <div className="flex-1 flex flex-col justify-center">
                  <div className="flex items-center justify-between">
                    <span className={`font-system text-base sm:text-lg font-black tracking-widest transition-all uppercase ${
                      q.completed ? 'opacity-20' : 'opacity-100 text-white'
                    }`}>
                      {q.baseCount}{q.unit === 'km' ? 'KM' : ''} {q.name}
                    </span>
                    <div className="flex items-center gap-2">
                       <button onClick={(e) => { e.stopPropagation(); updateProgress(q.id, -1); }} className="w-6 h-6 rounded bg-white/5 border border-white/10 flex items-center justify-center text-[10px] hover:bg-white/10 transition-colors opacity-40 hover:opacity-100">-</button>
                       <button onClick={(e) => { e.stopPropagation(); updateProgress(q.id, 1); }} className="w-6 h-6 rounded bg-white/5 border border-white/10 flex items-center justify-center text-[10px] hover:bg-white/10 transition-colors opacity-40 hover:opacity-100">+</button>
                    </div>
                  </div>
                  <span className={`font-system text-[10px] sm:text-[12px] tracking-widest uppercase mt-1 ${stats.isPenaltyActive ? 'text-red-400' : 'text-[#00a2ff]'}`}>
                    PROGRESSO: {q.currentCount} / {q.baseCount}
                  </span>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-10 pt-6 border-t border-[#00a2ff]/20 flex flex-col items-center">
             <div className="flex items-center gap-2 text-[9px] font-system text-white/40 tracking-[0.3em] mb-2">
                REDEFINIÇÃO À MEIA-NOITE (BRT)
             </div>
             <div className={`text-4xl font-system font-black tracking-tight ${stats.isPenaltyActive ? 'text-red-500 animate-pulse' : 'text-white neon-text'}`}>
                {formatTime(timeLeft)}
             </div>
          </div>
        </div>

        <div className="space-y-4">
           <div className="flex items-center justify-between px-2">
              <h3 className="font-system text-xs tracking-[0.3em] text-[#00a2ff] opacity-80 uppercase italic">Sistema de Troca</h3>
              <div className="flex items-center gap-4">
                 <button 
                   onClick={() => setShowInventory(true)}
                   className="flex items-center gap-2 px-3 py-1.5 border border-[#00a2ff]/30 bg-[#00a2ff]/5 hover:bg-[#00a2ff]/20 transition-all text-[#00a2ff] font-system text-[9px] tracking-[0.1em] uppercase"
                 >
                   <LayoutGrid size={14} /> INVENTÁRIO
                 </button>
              </div>
           </div>
           <div className="neon-border p-5 system-gradient bg-[#00a2ff]/5 flex flex-col items-center gap-4">
              <button 
                onClick={rollGacha}
                disabled={stats.carecaCoins < ROLL_COST}
                className={`w-full py-4 font-system font-black tracking-[0.5em] text-xs transition-all uppercase flex items-center justify-center gap-3 ${
                  stats.carecaCoins < ROLL_COST 
                  ? 'bg-gray-800 text-gray-500 cursor-not-allowed border-gray-700' 
                  : 'bg-[#00a2ff] text-black hover:bg-[#00a2ff]/80 active:scale-[0.98]'
                }`}
              >
                <Box size={16} /> SORTEAR RECOMPENSA
              </button>
           </div>
        </div>
      </main>

      {/* Alternative Missions Dialog */}
      {showAlternativeDialog && (
        <div className="fixed inset-0 z-[800] bg-black/95 backdrop-blur-xl flex items-center justify-center p-6 animate-in fade-in zoom-in-95 duration-300">
           <div className="w-full max-w-sm bg-[#010409] neon-border p-6 relative flex flex-col">
              <button onClick={() => setShowAlternativeDialog(false)} className="absolute top-4 right-4 text-white/40 hover:text-white">
                <X size={24} />
              </button>
              
              <div className="flex flex-col items-center gap-2 mb-6 text-center">
                <Heart className="text-red-500 animate-pulse" size={40} />
                <h2 className="font-system text-xl font-black italic text-[#00a2ff] tracking-tighter uppercase underline decoration-red-500/50">MUNDO DE PENALIDADE: CASAL</h2>
                <p className="text-[9px] font-system text-white/50 tracking-widest uppercase mt-2">MISSÃO DE EMERGÊNCIA DETECTADA. <br/> ESCOLHA UM CASTIGO PARA NÃO PERDER O STREAK.</p>
              </div>

              <div className="space-y-4">
                {currentAlternatives.map((alt, idx) => (
                  <button 
                    key={idx}
                    onClick={() => selectAlternative()}
                    className="w-full text-left p-4 bg-white/5 border border-white/10 hover:border-[#00a2ff] hover:bg-[#00a2ff]/5 transition-all group"
                  >
                    <div className="flex items-center gap-3">
                       <div className="w-6 h-6 rounded-full border border-white/20 flex items-center justify-center text-[10px] font-black group-hover:border-[#00a2ff] group-hover:text-[#00a2ff] transition-all">0{idx+1}</div>
                       <p className="font-system text-[11px] leading-relaxed text-white tracking-tight uppercase group-hover:text-[#00a2ff] transition-all">
                         {alt}
                       </p>
                    </div>
                  </button>
                ))}
              </div>

              <div className="mt-8 pt-4 border-t border-white/10 flex flex-col gap-2">
                 <button 
                  onClick={() => rerollAlternatives()}
                  disabled={rerollsUsed >= 2}
                  className={`w-full py-3 flex items-center justify-center gap-2 border font-system font-black text-[9px] tracking-[0.4em] uppercase transition-all ${
                    rerollsUsed >= 2 
                    ? 'bg-gray-900 border-gray-800 text-gray-600 cursor-not-allowed' 
                    : 'bg-red-600/10 border-red-600/30 text-red-500 hover:bg-red-600/20'
                  }`}
                 >
                   <RefreshCcw size={12} className={rerollsUsed < 2 ? 'animate-spin-once' : ''} />
                   {rerollsUsed >= 2 ? 'LIMITE DE TROCAS ATINGIDO' : `TROCAR OPÇÕES (${2 - rerollsUsed} RESTANTES)`}
                 </button>
                 <p className="text-[7px] font-system text-center text-white/20 tracking-[0.2em] uppercase">UMA VEZ ESCOLHIDA, A MISSÃO FÍSICA SERÁ CONSIDERADA CONCLUÍDA PELO SISTEMA.</p>
              </div>
           </div>
        </div>
      )}

      {showInventory && (
        <div className="fixed inset-0 z-[550] bg-black/95 backdrop-blur-xl flex items-center justify-center p-6 animate-in fade-in duration-300">
          <div className="w-full max-w-sm bg-[#010409] neon-border p-6 relative flex flex-col h-[80vh]">
            <button onClick={() => setShowInventory(false)} className="absolute top-4 right-4 text-white/40 hover:text-white transition-colors">
              <X size={24} />
            </button>
            <div className="flex items-center gap-3 mb-8 border-b border-[#00a2ff]/20 pb-4">
               <Package className="text-[#00a2ff]" size={20} />
               <h2 className="font-system text-lg font-black italic text-[#00a2ff] tracking-[0.2em] uppercase">Inventário de Ratos</h2>
            </div>
            <div className="flex-1 overflow-y-auto custom-scrollbar pr-2 space-y-4">
               {MATERIALS.map(m => {
                 const quantity = stats.inventory[m.id] || 0;
                 return (
                   <div 
                    key={m.id} 
                    className={`flex items-center justify-between p-4 bg-white/5 border transition-all ${quantity > 0 ? 'opacity-100 border-white/20' : 'opacity-30 border-white/5'}`}
                    style={{ borderColor: quantity > 0 ? m.color + '44' : undefined }}
                   >
                     <div className="flex items-center gap-4">
                        <div 
                          className="w-12 h-12 flex items-center justify-center border-2 rounded-lg bg-black/40 overflow-hidden"
                          style={{ borderColor: quantity > 0 ? m.color : 'rgba(255,255,255,0.1)' }}
                        >
                           {m.image ? (
                             <img src={m.image} className="w-full h-full object-contain p-1" style={{ opacity: quantity > 0 ? 1 : 0.2 }} alt={m.name} />
                           ) : (
                             <Package size={24} style={{ color: quantity > 0 ? m.color : 'rgba(255,255,255,0.2)' }} />
                           )}
                        </div>
                        <div className="flex flex-col">
                           <span className="text-[8px] font-system tracking-[0.2em]" style={{ color: m.color }}>{m.rarity}</span>
                           <span className="text-xs font-system font-black tracking-widest text-white">{m.name}</span>
                        </div>
                     </div>
                     <div className="text-right">
                        <div className="text-[8px] font-system text-white/40 tracking-widest mb-1">QUANTIDADE</div>
                        <div className="text-lg font-system font-bold text-white">{quantity}</div>
                     </div>
                   </div>
                 );
               })}
            </div>
          </div>
        </div>
      )}

      {showGacha && (
        <div className="fixed inset-0 z-[500] bg-black/95 backdrop-blur-xl flex items-center justify-center p-6">
          <div className="w-full max-w-xs p-8 relative flex flex-col items-center">
            <div className="absolute inset-0 neon-border opacity-20 pointer-events-none"></div>
            {isRolling ? (
              <div className="text-center space-y-8 py-10">
                 <div className="w-32 h-32 mx-auto border-2 border-[#00a2ff] rounded-full flex items-center justify-center animate-spin-slow">
                    <Sparkles size={48} className="text-[#00a2ff]" />
                 </div>
                 <h2 className="text-sm font-system font-bold tracking-[0.5em] text-[#00a2ff] animate-pulse uppercase">Analisando Recompensa...</h2>
              </div>
            ) : rolledItem ? (
              <div className="text-center space-y-8 animate-in zoom-in-75 duration-500 w-full">
                 <div 
                   className="w-48 h-48 mx-auto border-4 rounded-3xl flex items-center justify-center shadow-2xl relative group overflow-hidden"
                   style={{ borderColor: rolledItem.color, boxShadow: `0 0 40px ${rolledItem.color}66` }}
                 >
                    <div className="absolute inset-0 opacity-10 rounded-2xl" style={{ backgroundColor: rolledItem.color }}></div>
                    {rolledItem.image ? (
                      <img src={rolledItem.image} className="w-4/5 h-4/5 object-contain drop-shadow-[0_0_15px_rgba(0,0,0,0.5)] z-10" alt={rolledItem.name} />
                    ) : (
                      <Package size={100} style={{ color: rolledItem.color }} className="drop-shadow-[0_0_15px_rgba(0,0,0,0.5)]" />
                    )}
                 </div>
                 <div className="space-y-2">
                   <div className="text-[9px] font-system tracking-[0.6em] uppercase" style={{ color: rolledItem.color }}>{rolledItem.rarity}</div>
                   <h3 className="text-3xl font-system font-black tracking-widest text-white italic">{rolledItem.name}</h3>
                 </div>
                 <button 
                   onClick={() => setShowGacha(false)}
                   className="w-full py-4 border font-system font-bold text-[10px] tracking-[0.4em] text-white hover:bg-white/5 transition-colors"
                   style={{ borderColor: rolledItem.color + '44' }}
                 >
                   CONFIRMAR RECEBIMENTO
                 </button>
              </div>
            ) : null}
          </div>
        </div>
      )}

      {isEditingProfile && (
        <div className="fixed inset-0 z-[600] bg-black/95 backdrop-blur-md flex items-center justify-center p-6">
          <div className="w-full max-w-xs bg-[#010409] neon-border p-8 relative">
            <button onClick={() => setIsEditingProfile(false)} className="absolute top-4 right-4 text-white/30 hover:text-white transition-colors">
              <X size={24} />
            </button>
            <h2 className="font-system text-sm mb-8 tracking-[0.4em] text-[#00a2ff] font-black italic uppercase">Configurações de Caçador</h2>
            <div className="flex flex-col items-center gap-8">
              <div className="relative group cursor-pointer" onClick={() => fileInputRef.current?.click()}>
                <div className="w-28 h-28 rounded-full border-2 border-[#00a2ff] overflow-hidden bg-black flex items-center justify-center p-1 shadow-[0_0_20px_#00a2ff33]">
                  {stats.profileImage ? (
                    <img src={stats.profileImage} className="w-full h-full object-cover rounded-full" />
                  ) : (
                    <User size={48} className="text-[#00a2ff]/20" />
                  )}
                </div>
                <div className="absolute inset-0 bg-[#00a2ff]/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all rounded-full">
                  <Camera size={28} className="text-white" />
                </div>
                <input type="file" ref={fileInputRef} onChange={handleImageUpload} accept="image/png, image/jpeg" className="hidden" />
              </div>
              <div className="w-full space-y-2">
                <label className="text-[8px] font-system text-[#00a2ff] tracking-[0.4em] uppercase">Codinome</label>
                <input 
                  type="text" 
                  value={stats.name}
                  onChange={(e) => setStats(prev => ({ ...prev, name: e.target.value.toUpperCase() }))}
                  className="w-full bg-blue-900/10 border border-[#00a2ff]/30 p-3 text-xs font-system tracking-[0.2em] outline-none focus:border-[#00a2ff] text-white"
                />
              </div>
              <button 
                onClick={() => setIsEditingProfile(false)} 
                className="w-full py-4 bg-[#00a2ff] text-black font-system font-black text-[10px] tracking-[0.4em] hover:bg-[#00a2ff]/90 transition-all active:scale-[0.98]"
              >
                SINCRONIZAR DADOS
              </button>
            </div>
          </div>
        </div>
      )}

      {showLevelUp && (
        <div className="fixed inset-0 z-[700] flex items-center justify-center bg-black/98 animate-in fade-in duration-700">
           <div className="text-center space-y-8 animate-in zoom-in-75 duration-700 p-8">
              <Trophy className="text-[#00a2ff] mx-auto drop-shadow-[0_0_30px_#00a2ff]" size={100} />
              <h2 className="text-6xl font-system font-black text-white italic tracking-tighter">LEVEL UP!</h2>
              <div className="text-5xl font-system text-white flex items-center justify-center gap-6">
                <span className="opacity-20 text-3xl italic">{stats.level - 1}</span>
                <span className="text-[#00a2ff] animate-bounce">→</span>
                <span className="font-black italic">{stats.level}</span>
              </div>
           </div>
        </div>
      )}

      {stats.isPenaltyActive && (
        <div className="fixed inset-0 z-[30] pointer-events-none border-[12px] border-red-600/20 shadow-[inset_0_0_150px_rgba(255,0,0,0.4)] animate-pulse-system">
           <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 opacity-[0.03]">
              <ShieldAlert size={500} className="text-red-600" />
           </div>
        </div>
      )}

      <style dangerouslySetInnerHTML={{ __html: `
        .animate-spin-slow { animation: spin 4s linear infinite; }
        @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
        .custom-scrollbar::-webkit-scrollbar { height: 4px; width: 4px; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: #00a2ff; border-radius: 10px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: rgba(255,255,255,0.05); }
      `}} />
    </div>
  );
};

export default App;
