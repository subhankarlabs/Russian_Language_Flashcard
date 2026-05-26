import React, { useState, useEffect, useMemo } from "react";
import { 
  Check, 
  X, 
  Volume2, 
  Sparkles, 
  BookOpen, 
  TrendingUp, 
  Layers, 
  RotateCw, 
  Search, 
  Calendar, 
  Award, 
  Clock, 
  AlertCircle, 
  GraduationCap, 
  HelpCircle, 
  Sliders, 
  ChevronRight, 
  BookMarked,
  RefreshCw,
  Zap,
  CheckCircle2,
  Play,
  Info
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { Flashcard, CardState } from "./types";
import { russianVocabulary } from "./data";

// List of Russian uppercase vowels indicating stress accent
const UPPERCASE_VOWELS = "АЕЁИОУЫЭЮЯ";

export default function App() {
  // --- STATE ---
  const [cardStates, setCardStates] = useState<Record<string, CardState>>(() => {
    try {
      const saved = localStorage.getItem("russian_srs_states");
      if (saved) {
        return JSON.parse(saved);
      }
    } catch (e) {
      console.error("Error reading srs states from localStorage", e);
    }
    
    // Seed default state for all vocabulary on first load
    const initial: Record<string, CardState> = {};
    russianVocabulary.forEach((card) => {
      initial[card.id] = {
        id: card.id,
        box: 1,
        nextReview: 0, // 0 means due immediately
      };
    });
    return initial;
  });

  // Simulated time offset in milliseconds (for the Developer's "Fast-Forward" feature)
  const [timeOffset, setTimeOffset] = useState<number>(() => {
    const saved = localStorage.getItem("russian_srs_time_offset");
    return saved ? parseInt(saved, 10) : 0;
  });

  // UI States
  const [activeId, setActiveId] = useState<string | null>(null);
  const [flipState, setFlipState] = useState<boolean>(false);
  const [tab, setTab] = useState<"study" | "explorer" | "analytics">("study");
  const [explorerSearch, setExplorerSearch] = useState<string>("");
  const [explorerFilter, setExplorerFilter] = useState<string>("all");
  const [showNotification, setShowNotification] = useState<{ message: string; type: "success" | "info" | "forgot" } | null>(null);
  const [autoSpeak, setAutoSpeak] = useState<boolean>(true);
  const [shakeCard, setShakeCard] = useState<boolean>(false);
  const [expandedCardId, setExpandedCardId] = useState<string | null>(null);
  
  // Total stats session trackers
  const [statsSessionReviewCount, setStatsSessionReviewCount] = useState<number>(0);
  const [statsHistory, setStatsHistory] = useState<{ remembered: number; forgot: number }>((() => {
    try {
      const saved = localStorage.getItem("russian_srs_history");
      return saved ? JSON.parse(saved) : { remembered: 0, forgot: 0 };
    } catch {
      return { remembered: 0, forgot: 0 };
    }
  })());

  // --- PERSISTENCE EFFECT ---
  useEffect(() => {
    localStorage.setItem("russian_srs_states", JSON.stringify(cardStates));
  }, [cardStates]);

  useEffect(() => {
    localStorage.setItem("russian_srs_time_offset", timeOffset.toString());
  }, [timeOffset]);

  useEffect(() => {
    localStorage.setItem("russian_srs_history", JSON.stringify(statsHistory));
  }, [statsHistory]);

  // --- DYNAMIC CLOCK & VIRTUAL TIME ---
  const [realTimeNow, setRealTimeNow] = useState<number>(Date.now());
  useEffect(() => {
    const interval = setInterval(() => {
      setRealTimeNow(Date.now());
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  const virtualNow = useMemo(() => {
    return realTimeNow + timeOffset;
  }, [realTimeNow, timeOffset]);

  // --- RENDER DYNAMIC TEXT WITH GLOWING STRESSED VOWELS ---
  const renderStressedText = (text: string) => {
    return (
      <span className="inline-block transition-colors">
        {text.split("").map((char, index) => {
          if (UPPERCASE_VOWELS.includes(char)) {
            return (
              <span 
                key={index} 
                className="text-[#fbbf24] font-extrabold underline decoration-[#fbbf24]/55 underline-offset-4 tracking-normal drop-shadow-[0_0_8px_rgba(251,191,36,0.25)]"
                title="Stressed Vowel"
              >
                {char}
              </span>
            );
          }
          return <span key={index}>{char}</span>;
        })}
      </span>
    );
  };

  // --- BROWSER TEXT-TO-SPEECH (RUSSIAN Voice Synthesizer) ---
  const speakRussianText = (text: string, e?: React.MouseEvent) => {
    if (e) {
      e.stopPropagation(); // Avoid flipping card when clicking speaker
    }
    if (!("speechSynthesis" in window)) {
      alert("Text-to-speech not supported in this browser.");
      return;
    }

    try {
      window.speechSynthesis.cancel();
      // Keep only Cyrillic characters and standard punctuations for the engine
      // Lowercase conversion provides smoother phonetic reading for the system TTS
      const cleanText = text
        .toLowerCase()
        .replace(/[^\u0400-\u04FF\s.,!?-]/g, "");

      const utterance = new SpeechSynthesisUtterance(cleanText);
      utterance.lang = "ru-RU";
      utterance.rate = 0.85; // Slightly slower, perfect for language learners

      // Find authentic Russian voice if available
      const voices = window.speechSynthesis.getVoices();
      const ruVoice = voices.find((v) => v.lang.startsWith("ru"));
      if (ruVoice) {
        utterance.voice = ruVoice;
      }

      window.speechSynthesis.speak(utterance);
    } catch (err) {
      console.error("TTS initiation failure", err);
    }
  };

  // Trigger auto-pronounce on card reveal if enabled
  useEffect(() => {
    if (flipState && activeId && autoSpeak) {
      const activeCard = russianVocabulary.find((c) => c.id === activeId);
      if (activeCard) {
        // Delay speaking slightly so the flip animation carries the screen momentum
        const speakTimer = setTimeout(() => {
          speakRussianText(activeCard.word);
        }, 300);
        return () => clearTimeout(speakTimer);
      }
    }
  }, [flipState, activeId, autoSpeak]);

  // --- DYNAMICS QUEUE CALCULATIONS (SRS engine) ---
  const vocabularyWithState = useMemo(() => {
    return russianVocabulary.map((card) => {
      const state = cardStates[card.id] || { id: card.id, box: 1, nextReview: 0 };
      const isDue = state.nextReview <= virtualNow;
      const hoursRemaining = !isDue ? Math.max(0, (state.nextReview - virtualNow) / (1000 * 60 * 60)) : 0;
      return {
        ...card,
        state,
        isDue,
        hoursRemaining,
      };
    });
  }, [cardStates, virtualNow]);

  const stats = useMemo(() => {
    const total = vocabularyWithState.length;
    const due = vocabularyWithState.filter((c) => c.isDue).length;
    const boxCounts = [0, 0, 0, 0, 0]; // Index maps to box level (box 1, 2, 3, 4, 5+)
    
    vocabularyWithState.forEach((c) => {
      const bIndex = Math.min(c.state.box, 5) - 1;
      boxCounts[bIndex] = (boxCounts[bIndex] || 0) + 1;
    });

    const learnedCount = vocabularyWithState.filter((c) => c.state.box > 1).length;
    const expertCount = vocabularyWithState.filter((c) => c.state.box >= 4).length;
    const masteryPercentage = Math.round((learnedCount / total) * 100);

    return {
      total,
      due,
      learnedCount,
      expertCount,
      masteryPercentage,
      box1: boxCounts[0] || 0,
      box2: boxCounts[1] || 0,
      box3: boxCounts[2] || 0,
      box4: boxCounts[3] || 0,
      box5: boxCounts[4] || 0,
    };
  }, [vocabularyWithState]);

  const dueQueueOrdered = useMemo(() => {
    // Return cards that are due, sorted primarily by Box level (rising) and secondarily by least nextReview time
    return vocabularyWithState
      .filter((c) => c.isDue)
      .sort((a, b) => {
        if (a.state.box !== b.state.box) {
          return a.state.box - b.state.box;
        }
        return a.state.nextReview - b.state.nextReview;
      });
  }, [vocabularyWithState]);

  // Set initial active card or pull next due card automatically
  useEffect(() => {
    if (dueQueueOrdered.length > 0) {
      // If active card is not set or its state is no longer due, bind the next due one
      if (!activeId || !vocabularyWithState.find((c) => c.id === activeId)?.isDue) {
        setActiveId(dueQueueOrdered[0].id);
        setFlipState(false);
      }
    } else {
      // No due cards
      if (activeId && !vocabularyWithState.find((c) => c.id === activeId)?.isDue) {
        setActiveId(null);
      }
    }
  }, [dueQueueOrdered, activeId, vocabularyWithState]);

  const currentFlashcard = useMemo(() => {
    if (!activeId) return null;
    return russianVocabulary.find((c) => c.id === activeId) || null;
  }, [activeId]);

  const currentCardState = useMemo(() => {
    if (!activeId) return null;
    return cardStates[activeId] || { id: activeId, box: 1, nextReview: 0 };
  }, [activeId, cardStates]);

  // --- ACTIONS ---
  
  // Grade: Remembered
  const handleRemembered = () => {
    if (!activeId || !currentCardState) return;

    const currentBox = currentCardState.box;
    const newBox = Math.min(currentBox + 1, 5); // Peak cap at Box 5

    // SRS Spacing Multipliers (user specific instructions):
    // Box 1 -> Box 2 = 1 day (24h)
    // Box 2 -> Box 3 = 3 days (72h)
    // Box 3 -> Box 4 = 7 days (168h)
    // Box 4 -> Box 5 = 14 days (336h)
    // Box 5 -> Box 5 = 30 days (720h)
    let reviewOffsetMs = 24 * 60 * 60 * 1000; // default 1 day
    if (newBox === 2) {
      reviewOffsetMs = 24 * 60 * 60 * 1000; // 1 day
    } else if (newBox === 3) {
      reviewOffsetMs = 3 * 24 * 60 * 60 * 1000; // 3 days
    } else if (newBox === 4) {
      reviewOffsetMs = 7 * 24 * 60 * 60 * 1000; // 7 days
    } else if (newBox === 5) {
      reviewOffsetMs = 14 * 24 * 60 * 60 * 1000; // 14 days
    }

    const nextReviewTimestamp = virtualNow + reviewOffsetMs;

    setCardStates((prev) => ({
      ...prev,
      [activeId]: {
        id: activeId,
        box: newBox,
        nextReview: nextReviewTimestamp,
      },
    }));

    setStatsHistory((prev) => ({ ...prev, remembered: prev.remembered + 1 }));
    setStatsSessionReviewCount((prev) => prev + 1);

    // Toast notification
    triggerNotification(`Remembered! Moved to Box ${newBox}`, "success");

    // Animate Card Out & Fetch Next Card
    processCardSwipeTransition();
  };

  // Grade: Forgot
  const handleForgot = () => {
    if (!activeId || !currentCardState) return;

    // "If the user clicks 'Forgot', reset box to 1, set nextReview to 1 minute from now, and move card to the back of the queue."
    const nextReviewTimestamp = virtualNow + 60 * 1000; // 1 minute from now

    setCardStates((prev) => ({
      ...prev,
      [activeId]: {
        id: activeId,
        box: 1,
        nextReview: nextReviewTimestamp,
      },
    }));

    setStatsHistory((prev) => ({ ...prev, forgot: prev.forgot + 1 }));
    setStatsSessionReviewCount((prev) => prev + 1);

    // Action visual shake
    setShakeCard(true);
    setTimeout(() => setShakeCard(false), 500);

    triggerNotification("Forgot! Reset to Box 1", "forgot");

    // Swipe card transition
    processCardSwipeTransition();
  };

  const processCardSwipeTransition = () => {
    // Delay flip reset to avoid revealing front during swipe transition
    setTimeout(() => {
      setFlipState(false);
      // Automatically focus on next due card if available
      const remainingDue = dueQueueOrdered.filter((c) => c.id !== activeId);
      if (remainingDue.length > 0) {
        setActiveId(remainingDue[0].id);
      } else {
        setActiveId(null);
      }
    }, 200);
  };

  const triggerNotification = (message: string, type: "success" | "info" | "forgot") => {
    setShowNotification({ message, type });
    const timer = setTimeout(() => {
      setShowNotification(null);
    }, 3000);
    return () => clearTimeout(timer);
  };

  // Simulated Fast Forward Functions
  const fastForwardTime = (hours: number) => {
    const milliseconds = hours * 60 * 60 * 1000;
    setTimeOffset((prev) => prev + milliseconds);
    triggerNotification(`Fast-Forwarded Time by +${hours} Hour${hours > 1 ? "s" : ""}`, "info");
  };

  const resetAllProgress = () => {
    if (window.confirm("Are you sure you want to completely reset all cards' SRS states and learning metrics back to Box 1?")) {
      const resetStates: Record<string, CardState> = {};
      russianVocabulary.forEach((card) => {
        resetStates[card.id] = {
          id: card.id,
          box: 1,
          nextReview: 0,
        };
      });
      setCardStates(resetStates);
      setTimeOffset(0);
      setStatsHistory({ remembered: 0, forgot: 0 });
      setStatsSessionReviewCount(0);
      setActiveId(russianVocabulary[0].id);
      setFlipState(false);
      triggerNotification("SRS study progress successfully reset!", "success");
    }
  };

  // Study Ahead / Practice specific card (One-off selection ignoring timer)
  const studySpecificCard = (id: string) => {
    setActiveId(id);
    setFlipState(false);
    setTab("study");
    triggerNotification("Loaded card for instant practice study!", "info");
  };

  // --- FILTERED LEXICON DICTIONARY ---
  const filteredVocabulary = useMemo(() => {
    return vocabularyWithState.filter((card) => {
      // 1. Search Query Match
      const search = explorerSearch.toLocaleLowerCase().trim();
      const matchesSearch =
        card.word.toLowerCase().includes(search) ||
        card.meaning.toLowerCase().includes(search) ||
        card.phonetic.toLowerCase().includes(search) ||
        card.sentence.toLowerCase().includes(search) ||
        card.sentenceEnglish.toLowerCase().includes(search);

      if (!matchesSearch) return false;

      // 2. Box Filter Match
      if (explorerFilter === "all") return true;
      if (explorerFilter === "due") return card.isDue;
      if (explorerFilter === "not_due") return !card.isDue;
      if (explorerFilter === "box1") return card.state.box === 1;
      if (explorerFilter === "box2") return card.state.box === 2;
      if (explorerFilter === "box3") return card.state.box === 3;
      if (explorerFilter === "box4") return card.state.box === 4;
      if (explorerFilter === "box5") return card.state.box === 5;

      return true;
    });
  }, [vocabularyWithState, explorerSearch, explorerFilter]);

  // Next Upcoming Due Review Calculation
  const nextScheduledCard = useMemo(() => {
    const list = vocabularyWithState
      .filter((c) => !c.isDue)
      .sort((a, b) => a.state.nextReview - b.state.nextReview);
    return list.length > 0 ? list[0] : null;
  }, [vocabularyWithState]);

  const formattedTimeUntilNextReview = useMemo(() => {
    if (!nextScheduledCard) return "";
    const differenceMs = nextScheduledCard.state.nextReview - virtualNow;
    if (differenceMs <= 0) return "Ready now";

    const mins = Math.floor(differenceMs / (1000 * 60));
    if (mins < 60) {
      return `${mins}m`;
    }
    const hours = Math.floor(mins / 60);
    const remainingMins = mins % 60;
    if (hours < 24) {
      return `${hours}h ${remainingMins}m`;
    }
    const days = Math.floor(hours / 24);
    const remainingHours = hours % 24;
    return `${days}d ${remainingHours}h`;
  }, [nextScheduledCard, virtualNow]);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col items-center justify-between font-sans antialiased selection:bg-amber-500/35 selection:text-white pb-6">
      {/* HEADER SECTION */}
      <header className="w-full max-w-lg px-4 pt-5 pb-3 bg-slate-950/80 backdrop-blur-md sticky top-0 z-40 border-b border-slate-900/40">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-amber-500 to-amber-600 flex items-center justify-center shadow-lg shadow-amber-500/20">
              <span className="font-mono text-xs font-bold text-slate-950 leading-none">RU</span>
            </div>
            <div>
              <h1 className="text-sm font-extrabold tracking-widest text-[#f8fafc] flex items-center gap-1.5 leading-none">
                РУССКИЙ <span className="text-[#fbbf24]">SRS</span>
              </h1>
              <span className="text-[10px] font-mono tracking-wider text-slate-400 block mt-1 uppercase">Spaced Repetition System</span>
            </div>
          </div>

          {/* Tab buttons */}
          <div className="flex bg-slate-900 p-1 rounded-lg border border-slate-800/80">
            <button
              id="study-tab-btn"
              onClick={() => setTab("study")}
              className={`px-3 py-1 text-xs font-semibold rounded-md transition-all duration-250 flex items-center gap-1.5 cursor-pointer ${
                tab === "study"
                  ? "bg-slate-800 text-amber-400 shadow-md"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              <Zap id="study-icon" className="w-3.5 h-3.5" />
              <span>Study</span>
              {stats.due > 0 && (
                <span className="bg-amber-500 text-slate-950 text-[9px] font-bold px-1.5 py-0.2 rounded-full scale-90">
                  {stats.due}
                </span>
              )}
            </button>
            <button
              id="explorer-tab-btn"
              onClick={() => setTab("explorer")}
              className={`px-3 py-1 text-xs font-semibold rounded-md transition-all duration-250 flex items-center gap-1.5 cursor-pointer ${
                tab === "explorer"
                  ? "bg-slate-800 text-amber-400 shadow-md"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              <BookOpen id="explore-icon" className="w-3.5 h-3.5" />
              <span>Vocab</span>
            </button>
            <button
              id="analytics-tab-btn"
              onClick={() => setTab("analytics")}
              className={`px-3 py-1 text-xs font-semibold rounded-md transition-all duration-250 flex items-center gap-1.5 cursor-pointer ${
                tab === "analytics"
                  ? "bg-slate-800 text-amber-400 shadow-md"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              <TrendingUp id="analytics-icon" className="w-3.5 h-3.5" />
              <span>Stats</span>
            </button>
          </div>
        </div>

        {/* Global Stats Overview Bar */}
        <div className="grid grid-cols-3 gap-3 bg-slate-900/60 p-2.5 rounded-xl border border-slate-900 text-center shadow-inner">
          <div>
            <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block">Due Today</span>
            <span id="due-today-counter" className="text-sm font-extrabold text-amber-400 tabular-nums">
              {stats.due}
            </span>
          </div>
          <div>
            <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block">Cards Learned</span>
            <span id="learned-counter" className="text-sm font-extrabold text-[#38bdf8] tabular-nums">
              {stats.learnedCount} <span className="text-[10px] text-slate-500">/ {stats.total}</span>
            </span>
          </div>
          <div>
            <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block">Mastery Progress</span>
            <span id="mastery-pct" className="text-sm font-extrabold text-[#10b981] tabular-nums flex items-center justify-center gap-1">
              {stats.masteryPercentage}%
            </span>
          </div>
        </div>

        {/* Dynamic mastery progress bar */}
        <div className="w-full bg-slate-900 h-1 mt-2.5 rounded-full overflow-hidden">
          <div 
            className="bg-gradient-to-r from-amber-500 via-[#38bdf8] to-[#10b981] h-full transition-all duration-500 rounded-full"
            style={{ width: `${stats.masteryPercentage}%` }}
          />
        </div>
      </header>

      {/* FLOATING ACTION NOTIFICATIONS / TOAST */}
      <div className="fixed top-36 left-1/2 -translate-x-1/2 z-50 pointer-events-none">
        <AnimatePresence>
          {showNotification && (
            <motion.div
              initial={{ opacity: 0, y: -20, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -10, scale: 0.95 }}
              className={`px-4 py-2 rounded-full border text-xs font-bold shadow-lg shadow-slate-950/50 backdrop-blur-md flex items-center gap-2 ${
                showNotification.type === "success"
                  ? "bg-slate-900/90 text-emerald-400 border-emerald-500/40"
                  : showNotification.type === "forgot"
                  ? "bg-slate-900/90 text-rose-400 border-rose-500/40"
                  : "bg-slate-900/90 text-[#38bdf8] border-[#38bdf8]/40"
              }`}
            >
              {showNotification.type === "success" && <CheckCircle2 className="w-3.5 h-3.5" />}
              {showNotification.type === "forgot" && <X className="w-3.5 h-3.5" />}
              {showNotification.type === "info" && <Calendar className="w-3.5 h-3.5 animate-pulse" />}
              <span>{showNotification.message}</span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* MAIN CONTAINER */}
      <main className="w-full max-w-lg px-4 flex-1 flex flex-col justify-center my-2">
        {tab === "study" && (
          <div className="w-full py-4 flex flex-col items-center">
            {/* STUDY TAB */}
            {activeId && currentFlashcard ? (
              <div className="w-full flex flex-col items-center">
                
                {/* Visual state headers */}
                <div className="w-full flex items-center justify-between mb-3 text-xs text-slate-400 px-1">
                  <span className="font-mono bg-slate-900 px-2 py-0.5 rounded text-[10px] text-slate-400 border border-slate-800">
                    ID: {currentFlashcard.id}
                  </span>
                  
                  <div className="flex items-center gap-2">
                    <span className="flex items-center gap-1 text-[11px] font-semibold">
                      <span className="inline-block w-2.5 h-2.5 rounded-full bg-amber-500 leading-none"></span>
                      Box {currentCardState?.box}
                    </span>
                    {currentCardState && currentCardState.nextReview > 0 && (
                      <span className="text-[10px] text-slate-500 font-mono">
                        (Active SRS spacing)
                      </span>
                    )}
                  </div>
                </div>

                {/* 3D Horizontally-Flipped Study Flashcard */}
                <div 
                  id="srs-study-card"
                  onClick={() => setFlipState(!flipState)}
                  className={`w-full perspective-1000 cursor-pointer ${shakeCard ? "animate-bounce" : ""}`}
                >
                  <div 
                    className={`relative w-full h-[340px] transform-style-3d transition-transform duration-500 ${
                      flipState ? "rotate-y-180" : ""
                    }`}
                  >
                    {/* Front side of Card */}
                    <div className="absolute inset-0 backface-hidden rounded-2xl flex flex-col justify-between p-6 bg-gradient-to-b from-slate-900 to-slate-950 border border-slate-800/80 shadow-2xl shadow-black/80 hover:border-slate-700/60 transition-all duration-300">
                      
                      {/* Card Header element */}
                      <div className="flex justify-between items-start w-full">
                        <span className="text-[10px] uppercase font-bold tracking-widest text-[#fbbf24]/90 bg-amber-500/10 px-2 py-1 rounded border border-amber-500/20 flex items-center gap-1">
                          <Sparkles className="w-3 h-3" />
                          <span>Vocab Front</span>
                        </span>
                        
                        <button
                          title="TTS audio pronunciation"
                          onClick={(e) => speakRussianText(currentFlashcard.word, e)}
                          className="w-10 h-10 rounded-full bg-slate-800 hover:bg-slate-700/80 hover:text-amber-400 flex items-center justify-center transition-colors border border-slate-800 z-10 cursor-pointer"
                        >
                          <Volume2 className="w-5 h-5 text-slate-300" />
                        </button>
                      </div>

                      {/* Main Center content */}
                      <div className="text-center my-auto py-4">
                        <h2 className="text-4xl sm:text-5xl font-extrabold tracking-wide text-white drop-shadow-sm mb-4 selection:bg-transparent">
                          {renderStressedText(currentFlashcard.word)}
                        </h2>
                        
                        <p className="font-mono text-sm sm:text-base text-slate-400 tracking-wider font-light mt-1 bg-slate-900/60 px-3 py-1.5 rounded-lg inline-block border border-slate-900 select-none">
                          {currentFlashcard.phonetic}
                        </p>
                      </div>

                      {/* Card Footer instructions */}
                      <div className="text-center text-xs text-slate-500 mt-2 select-none animate-pulse">
                        <span className="bg-slate-900 px-4 py-1.5 rounded-full border border-slate-800/40 inline-block">
                          Tap card anywhere to visual flip & reveal meaning
                        </span>
                      </div>
                    </div>

                    {/* Back side of Card */}
                    <div className="absolute inset-0 backface-hidden rotate-y-180 rounded-2xl flex flex-col justify-between p-6 bg-gradient-to-b from-[#0f172a] to-[#020617] border border-slate-800/80 shadow-2xl shadow-black/80 overflow-y-auto">
                      
                      {/* Back Card Top bar */}
                      <div className="flex justify-between items-center pb-2 border-b border-slate-800/50">
                        <div className="flex items-center gap-1">
                          <span className="text-[10px] uppercase font-bold tracking-widest text-emerald-400 bg-emerald-500/10 px-2.5 py-1 rounded border border-emerald-500/20">
                            Word Meaning
                          </span>
                        </div>
                        <button
                          title="Speak answer and phrases"
                          onClick={(e) => speakRussianText(currentFlashcard.word, e)}
                          className="w-8 h-8 rounded-full bg-slate-800 hover:bg-slate-700 flex items-center justify-center transition-colors border border-slate-800 cursor-pointer"
                        >
                          <Volume2 className="w-4 h-4 text-slate-300" />
                        </button>
                      </div>

                      {/* Detailed Study Contents */}
                      <div className="flex-1 flex flex-col justify-center space-y-4 py-3">
                        {/* Word target */}
                        <div className="text-center">
                          <div className="text-2xl font-bold text-white tracking-wide">
                            {renderStressedText(currentFlashcard.word)}
                          </div>
                          <span className="text-xs text-slate-400 italic">({currentFlashcard.phonetic})</span>
                        </div>

                        {/* Meaning Translation */}
                        <div className="text-center bg-slate-900/40 py-2.5 px-4 rounded-xl border border-slate-900">
                          <h4 className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-0.5">Translation</h4>
                          <p className="text-lg font-bold text-amber-300">{currentFlashcard.meaning}</p>
                        </div>

                        {/* Exemplary contextual Sentence */}
                        <div className="bg-slate-900/70 p-3.5 rounded-xl border border-slate-900 space-y-1.5">
                          <div className="flex justify-between items-center mb-1">
                            <span className="text-[9px] uppercase font-extrabold tracking-widest text-slate-400 block">Example Sentence</span>
                            <button
                              title="Speak sentence"
                              onClick={(e) => speakRussianText(currentFlashcard.sentence, e)}
                              className="text-slate-400 hover:text-[#fbbf24] p-1 rounded-md hover:bg-slate-800 transition-colors cursor-pointer"
                            >
                              <Volume2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          <p className="text-md font-semibold text-sky-100 flex items-center justify-start gap-1">
                            {renderStressedText(currentFlashcard.sentence)}
                          </p>
                          <p className="font-mono text-[11px] text-slate-400 leading-relaxed italic select-none">
                            {currentFlashcard.sentencePhonetic}
                          </p>
                          <p className="text-xs text-slate-300 mt-1 select-none border-t border-slate-800/40 pt-1">
                            {currentFlashcard.sentenceEnglish}
                          </p>
                        </div>

                        {/* Rich Bilingual Grammar Analysis */}
                        <div className="bg-slate-900/50 rounded-xl border border-slate-800/40 p-4 space-y-3 pb-3">
                          <div className="flex items-center gap-2 border-b border-slate-800/60 pb-1.5 justify-center">
                            <GraduationCap className="w-4 h-4 text-amber-400" />
                            <h5 className="text-[10px] uppercase font-bold tracking-wider text-amber-400">Linguistic Analysis • Разбор</h5>
                          </div>

                          {/* Part of Speech */}
                          <div className="space-y-1">
                            <span className="text-[9px] uppercase font-bold tracking-widest text-[#fbbf24]/75 block text-center">Part Of Speech • Часть Речи</span>
                            <div className="flex flex-col gap-1 text-[11px] text-slate-200 bg-slate-950/40 p-2 rounded border border-slate-800/50 text-center">
                              <p className="font-semibold text-amber-200">{currentFlashcard.partOfSpeech.en}</p>
                              <p className="text-slate-400 italic font-medium">{currentFlashcard.partOfSpeech.ru}</p>
                            </div>
                          </div>

                          {/* Ending Changes explanation */}
                          <div className="space-y-1">
                            <span className="text-[9px] uppercase font-bold tracking-widest text-slate-400 block text-center">Why Endings Changed • Окончания</span>
                            <div className="space-y-1.5 text-xs bg-slate-950/40 p-2.5 rounded border border-slate-800/50 text-left leading-relaxed">
                              <p className="text-slate-200">{currentFlashcard.endingChange.en}</p>
                              <p className="text-slate-400 border-t border-slate-800/20 pt-1.5 mt-1.5">{currentFlashcard.endingChange.ru}</p>
                            </div>
                          </div>

                          {/* Sentence Structure Rule */}
                          <div className="space-y-1">
                            <span className="text-[9px] uppercase font-bold tracking-widest text-slate-400 block text-center">Structure Formula • Схема</span>
                            <div className="space-y-1.5 text-xs bg-slate-950/40 p-2.5 rounded border border-slate-800/50 text-left leading-relaxed">
                              <p className="text-slate-200 font-mono text-[11px]">{currentFlashcard.sentenceStructure.en}</p>
                              <p className="text-slate-400 border-t border-slate-800/20 pt-1.5 mt-1.5 text-[11px]">{currentFlashcard.sentenceStructure.ru}</p>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Card flip instructions */}
                      <div className="text-center text-[10px] text-slate-500 pt-1 select-none border-t border-slate-800/40">
                        Tap anywhere to flip card face back
                      </div>
                    </div>
                  </div>
                </div>

                {/* PROMINENT FEEDBACK GRADING CONTROLS (Only visible if flipped to prevent cognitive bias) */}
                <div className="w-full mt-6 space-y-3">
                  <AnimatePresence mode="wait">
                    {flipState ? (
                      <motion.div 
                        initial={{ opacity: 0, y: 15 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: 5 }}
                        className="grid grid-cols-2 gap-4 w-full"
                      >
                        <button
                          id="forgot-card-btn"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleForgot();
                          }}
                          className="flex items-center justify-center gap-2 py-4 px-6 bg-gradient-to-r from-red-950/80 to-rose-900 border border-red-800/80 hover:brightness-110 active:scale-[0.98] transition-all text-white font-extrabold text-sm sm:text-base rounded-2xl shadow-lg shadow-red-950/30 cursor-pointer"
                        >
                          <X className="w-5 h-5 text-rose-300" />
                          <span>❌ Forgot</span>
                        </button>

                        <button
                          id="remember-card-btn"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleRemembered();
                          }}
                          className="flex items-center justify-center gap-2 py-4 px-6 bg-gradient-to-r from-emerald-950/80 to-emerald-800 border border-emerald-800/80 hover:brightness-110 active:scale-[0.98] transition-all text-white font-extrabold text-sm sm:text-base rounded-2xl shadow-lg shadow-emerald-950/30 cursor-pointer"
                        >
                          <Check className="w-5 h-5 text-emerald-300" />
                          <span>✅ Remembered</span>
                        </button>
                      </motion.div>
                    ) : (
                      <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        className="text-center py-2"
                      >
                        <button
                          id="flip-prompt-btn"
                          onClick={() => setFlipState(true)}
                          className="w-full py-4 px-6 bg-slate-900 hover:bg-slate-800 border border-slate-800 rounded-2xl text-slate-300 font-semibold text-sm transition-all shadow-md flex items-center justify-center gap-2 cursor-pointer"
                        >
                          <RotateCw className="w-4 h-4 text-amber-500 animate-spin-slow" />
                          <span>Flip Flashcard to Reveal Answer</span>
                        </button>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>
            ) : (
              /* CAUGHT UP / ALL CONQUERED STATE */
              <div 
                id="all-caught-up-container"
                className="w-full text-center py-10 px-6 rounded-2xl bg-gradient-to-b from-slate-900/60 to-slate-950 border border-slate-900 flex flex-col items-center justify-center shadow-2xl"
              >
                <div className="w-16 h-16 rounded-full bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center mb-4">
                  <Check className="w-8 h-8 text-emerald-400" />
                </div>
                
                <h3 className="text-xl font-bold text-white mb-2">ОТЛИЧНО! (Amazing!)</h3>
                <p className="text-sm text-slate-400 max-w-sm mb-6 leading-relaxed">
                  All caught up! You have completed all scheduled cards in your queue. There are no pending reviews right now.
                </p>

                {nextScheduledCard ? (
                  <div className="w-full bg-slate-900/80 p-4 rounded-xl border border-slate-800/60 max-w-md text-left space-y-3 mb-6">
                    <div className="flex items-center gap-2 text-xs font-semibold text-[#38bdf8]">
                      <Clock className="w-4 h-4" />
                      <span>Next review scheduled:</span>
                    </div>
                    <div className="flex items-center justify-between border-t border-slate-800/50 pt-2 text-slate-300 text-sm">
                      <span className="font-semibold text-white italic">
                        "{nextScheduledCard.meaning}"
                      </span>
                      <span className="font-mono text-xs bg-slate-950 px-2 py-0.5 rounded text-amber-400 font-semibold border border-slate-800">
                        due in {formattedTimeUntilNextReview}
                      </span>
                    </div>
                  </div>
                ) : (
                  <div className="text-xs text-slate-500 italic mb-6">
                    No upcoming schedule found. Mastered all 50 vocabulary!
                  </div>
                )}

                {/* Smart Action Helpers when Deck empty */}
                <div className="w-full grid grid-cols-1 md:grid-cols-2 gap-3 max-w-xs">
                  <button
                    onClick={() => {
                      setTab("explorer");
                      setExplorerFilter("all");
                    }}
                    className="flex items-center justify-center gap-2 py-2.5 px-4 bg-slate-900 hover:bg-slate-800 border border-slate-800 rounded-xl text-xs font-bold text-slate-300 transition-colors cursor-pointer"
                  >
                    <BookOpen className="w-3.5 h-3.5 text-[#38bdf8]" />
                    <span>Browse Dictionary</span>
                  </button>

                  <button
                    onClick={() => {
                      // Grab any cards to practice immediately
                      const rIndex = Math.floor(Math.random() * russianVocabulary.length);
                      studySpecificCard(russianVocabulary[rIndex].id);
                    }}
                    className="flex items-center justify-center gap-2 py-2.5 px-4 bg-slate-900 hover:bg-slate-800 border border-slate-800 rounded-xl text-xs font-bold text-amber-400 transition-colors cursor-pointer"
                  >
                    <Play className="w-3.5 h-3.5 text-amber-500" />
                    <span>Practice Random</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {tab === "explorer" && (
          <div className="w-full py-2">
            {/* SEARCH AND FILTER CRITERIA */}
            <div className="bg-slate-900/80 backdrop-blur p-4 rounded-2xl border border-slate-900 shadow-xl mb-4 space-y-3">
              
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                <input
                  type="text"
                  placeholder="Search Russian, English, phonetic..."
                  value={explorerSearch}
                  onChange={(e) => setExplorerSearch(e.target.value)}
                  className="w-full bg-slate-950/80 border border-slate-800 focus:border-amber-500/50 pl-10 pr-4 py-2.5 rounded-xl text-sm text-slate-100 placeholder-slate-500 focus:outline-none transition-all"
                />
              </div>

              {/* Advanced Filter selector row */}
              <div className="flex flex-col space-y-1.5">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest pl-1">SRS Box Filter:</span>
                <div className="flex flex-wrap gap-1.5">
                  {[
                    { key: "all", label: "📚 All (50)" },
                    { key: "due", label: "⏳ Due Now" },
                    { key: "box1", label: "Box 1" },
                    { key: "box2", label: "Box 2" },
                    { key: "box3", label: "Box 3" },
                    { key: "box4", label: "Box 4" },
                    { key: "box5", label: "Box 5" },
                  ].map((f) => {
                    let badgeCount = 0;
                    if (f.key === "all") badgeCount = stats.total;
                    else if (f.key === "due") badgeCount = stats.due;
                    else if (f.key === "box1") badgeCount = stats.box1;
                    else if (f.key === "box2") badgeCount = stats.box2;
                    else if (f.key === "box3") badgeCount = stats.box3;
                    else if (f.key === "box4") badgeCount = stats.box4;
                    else if (f.key === "box5") badgeCount = stats.box5;

                    return (
                      <button
                        key={f.key}
                        onClick={() => setExplorerFilter(f.key)}
                        className={`px-2.5 py-1 text-[11px] font-semibold rounded-md border transition-all cursor-pointer ${
                          explorerFilter === f.key
                            ? "bg-amber-500/10 text-amber-400 border-amber-500/50 shadow-inner"
                            : "bg-slate-950/40 text-slate-400 border-slate-900 hover:text-slate-200"
                        }`}
                      >
                        {f.label} ({badgeCount})
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* EXPEDITION CARD INDEX LIST */}
            <div className="space-y-3 overflow-y-auto max-h-[460px] pr-1.5">
              {filteredVocabulary.length > 0 ? (
                filteredVocabulary.map((card) => (
                  <div
                    key={card.id}
                    className={`bg-slate-900/60 hover:bg-slate-900/80 border rounded-xl transition-all shadow-md overflow-hidden flex flex-col cursor-pointer ${
                      expandedCardId === card.id ? "border-amber-500/40 bg-slate-900/90" : "border-[#1e293b]/70 hover:border-slate-800/80"
                    }`}
                    onClick={() => setExpandedCardId(expandedCardId === card.id ? null : card.id)}
                  >
                    <div className="p-3.5 flex items-start justify-between gap-3">
                      <div className="flex-1 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          {/* Word target */}
                          <span className="text-md font-bold text-white tracking-wide">
                            {renderStressedText(card.word)}
                          </span>
                          
                          {/* Phonetics spelling */}
                          <span className="text-[11px] font-mono text-slate-400 bg-slate-950 px-1.5 py-0.2 rounded select-none">
                            {card.phonetic}
                          </span>

                          {/* State Tag badge */}
                          <span className={`text-[9px] font-bold px-1.5 py-0.2 rounded-full uppercase ${
                            card.isDue 
                              ? "bg-amber-500/15 text-amber-400 border border-amber-500/20"
                              : "bg-emerald-500/15 text-emerald-400 border border-emerald-500/20"
                          }`}>
                            {card.isDue ? "Due" : `Box ${card.state.box}`}
                          </span>
                        </div>

                        {/* Eng meaning */}
                        <p className="text-xs font-bold text-[#fbbf24]">{card.meaning}</p>
                        
                        {/* Contextual phrase sentence preview */}
                        <p className="text-xs text-slate-300 line-clamp-1 italic border-t border-slate-900/40 pt-1 mt-1">
                          {card.sentenceEnglish}
                        </p>
                      </div>

                      {/* Side Interactive Buttons */}
                      <div className="flex flex-col gap-1.5 justify-center items-end" onClick={(e) => e.stopPropagation()}>
                        <button
                          title="Pronounce"
                          onClick={() => speakRussianText(card.word)}
                          className="p-1.5 rounded bg-slate-950/60 hover:bg-slate-800 border border-slate-900 text-slate-400 hover:text-white transition-colors cursor-pointer"
                        >
                          <Volume2 className="w-3.5 h-3.5" />
                        </button>

                        <button
                          onClick={() => studySpecificCard(card.id)}
                          className="px-2 py-1 bg-amber-500 text-slate-950 text-[10px] font-extrabold rounded hover:brightness-110 active:scale-95 transition-all flex items-center gap-1 cursor-pointer shadow shadow-amber-500/10"
                        >
                          <span>Study</span>
                          <ChevronRight className="w-2.5 h-2.5" />
                        </button>
                      </div>
                    </div>

                    {/* Expandable Grammar Analysis pane */}
                    {expandedCardId === card.id && (
                      <div className="px-4 pb-4 border-t border-slate-800/40 bg-slate-950/40 space-y-3 pt-3 text-left" onClick={(e) => e.stopPropagation()}>
                        {/* Example Sentence Section */}
                        <div className="bg-slate-900/60 p-3 rounded-lg border border-slate-900 space-y-1">
                          <div className="flex justify-between items-center mb-0.5">
                            <span className="text-[9px] uppercase font-bold tracking-widest text-slate-400">Example Sentence</span>
                            <button
                              title="Speak sentence"
                              onClick={() => speakRussianText(card.sentence)}
                              className="text-slate-400 hover:text-[#fbbf24] p-1 rounded hover:bg-slate-800 transition-colors cursor-pointer"
                            >
                              <Volume2 className="w-3 h-3" />
                            </button>
                          </div>
                          <p className="text-[13px] font-semibold text-sky-100">
                            {renderStressedText(card.sentence)}
                          </p>
                          <p className="font-mono text-[10px] text-slate-400 italic">
                            {card.sentencePhonetic}
                          </p>
                          <p className="text-xs text-slate-300">
                            {card.sentenceEnglish}
                          </p>
                        </div>

                        {/* Part Of Speech */}
                        <div className="grid grid-cols-2 gap-2">
                          <div className="p-2 bg-slate-900/30 rounded border border-slate-800/50">
                            <span className="text-[8px] uppercase font-bold text-slate-500 block mb-0.5">Part Of Speech</span>
                            <span className="text-xs text-amber-200 font-medium">{card.partOfSpeech.en}</span>
                          </div>
                          <div className="p-2 bg-slate-900/30 rounded border border-slate-800/50 text-right">
                            <span className="text-[8px] uppercase font-bold text-slate-500 block mb-0.5">Часть Речи</span>
                            <span className="text-xs text-slate-400 italic">{card.partOfSpeech.ru}</span>
                          </div>
                        </div>

                        {/* Why Endings Changed */}
                        <div className="p-3 bg-slate-900/30 rounded-lg border border-slate-800/50 space-y-1">
                          <span className="text-[8px] uppercase font-bold text-slate-400 block pb-1 border-b border-slate-800/30">Why Ending Changed • Окончания</span>
                          <p className="text-xs text-slate-200 leading-relaxed">{card.endingChange.en}</p>
                          <p className="text-xs text-slate-400 italic leading-relaxed pt-1 border-t border-slate-800/20">{card.endingChange.ru}</p>
                        </div>

                        {/* Sentence structure */}
                        <div className="p-3 bg-slate-900/30 rounded-lg border border-slate-800/50 space-y-1">
                          <span className="text-[8px] uppercase font-bold text-slate-400 block pb-1 border-b border-slate-800/30">Syntax Structure • Схема</span>
                          <p className="text-[11px] font-mono text-slate-100 leading-relaxed">{card.sentenceStructure.en}</p>
                          <p className="text-[11px] font-mono text-slate-400 leading-relaxed pt-1 border-t border-slate-800/20">{card.sentenceStructure.ru}</p>
                        </div>
                      </div>
                    )}
                  </div>
                ))
              ) : (
                <div className="text-center py-10 rounded-2xl bg-slate-900/20 border border-slate-900/60">
                  <AlertCircle className="w-8 h-8 text-slate-600 mx-auto mb-2" />
                  <p className="text-slate-400 text-sm">No Russian vocabulary found matching filter.</p>
                </div>
              )}
            </div>
          </div>
        )}

        {tab === "analytics" && (
          <div className="w-full py-2 space-y-4">
            {/* ANALYTICS / STATS TAB */}
            <div className="bg-slate-900/60 p-4 rounded-2xl border border-slate-900 shadow-xl space-y-4">
              <h3 className="text-sm font-extrabold uppercase tracking-widest text-[#f8fafc] border-b border-slate-800 pb-2 flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-amber-500" />
                <span>Learning Analytics Profile</span>
              </h3>

              <div className="grid grid-cols-2 gap-3">
                <div className="bg-slate-950/60 p-3 rounded-xl border border-slate-900">
                  <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block mb-1">Session Reviews</span>
                  <p className="text-2xl font-extrabold text-white tabular-nums">{statsSessionReviewCount}</p>
                </div>
                <div className="bg-slate-950/60 p-3 rounded-xl border border-slate-900">
                  <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block mb-1">Cyrillic Database</span>
                  <p className="text-2xl font-extrabold text-[#38bdf8]">{stats.total} <span className="text-xs text-slate-500 font-light">Cards</span></p>
                </div>
                <div className="bg-slate-950/60 p-3 rounded-xl border border-slate-900">
                  <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block mb-1">Remembered Hits</span>
                  <p className="text-2xl font-extrabold text-emerald-400 tabular-nums">{statsHistory.remembered}</p>
                </div>
                <div className="bg-slate-950/60 p-3 rounded-xl border border-slate-900">
                  <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block mb-1">Forgot Misses</span>
                  <p className="text-2xl font-extrabold text-rose-400 tabular-nums">{statsHistory.forgot}</p>
                </div>
              </div>

              {/* Retention Ratio */}
              <div className="bg-slate-950/60 p-4 rounded-xl border border-slate-900">
                <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block mb-2">Estimated Retention Ratio</span>
                {statsHistory.remembered + statsHistory.forgot > 0 ? (
                  <div>
                    <div className="flex justify-between items-baseline mb-1">
                      <span className="text-xl font-extrabold text-white">
                        {Math.round((statsHistory.remembered / (statsHistory.remembered + statsHistory.forgot)) * 100)}%
                      </span>
                      <span className="text-[10px] text-slate-500 font-mono">
                        ({statsHistory.remembered} of {statsHistory.remembered + statsHistory.forgot})
                      </span>
                    </div>
                    <div className="w-full bg-slate-900 h-2 rounded-full overflow-hidden">
                      <div 
                        className="bg-emerald-500 h-full rounded-full"
                        style={{ width: `${(statsHistory.remembered / (statsHistory.remembered + statsHistory.forgot)) * 100}%` }}
                      />
                    </div>
                  </div>
                ) : (
                  <span className="text-xs text-slate-500 italic block mt-1">Grade a few cards to calculate study ratio.</span>
                )}
              </div>
            </div>

            {/* SRS BOX CONSOLE DISTRIBUTION */}
            <div className="bg-slate-900/60 p-4 rounded-2xl border border-slate-900 shadow-xl space-y-3">
              <h4 className="text-xs font-bold text-slate-400 tracking-wider uppercase mb-1 flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-amber-500" />
                <span>Box Queue Card Distribution</span>
              </h4>

              <div className="space-y-2 pt-1">
                {[
                  { name: "Box 1 (Fresh / Re-study)", count: stats.box1, color: "bg-red-500", interval: "Immediate check" },
                  { name: "Box 2 (Initiated)", count: stats.box2, color: "bg-amber-500", interval: "Spaced 1 Day interval" },
                  { name: "Box 3 (Familiarized)", count: stats.box3, color: "bg-blue-500", interval: "Spaced 3 Days interval" },
                  { name: "Box 4 (Acquired)", count: stats.box4, color: "bg-indigo-500", interval: "Spaced 7 Days interval" },
                  { name: "Box 5 (Mastered)", count: stats.box5, color: "bg-emerald-500", interval: "Spaced 14 Days interval" },
                ].map((box, i) => {
                  const percent = stats.total > 0 ? (box.count / stats.total) * 100 : 0;
                  return (
                    <div key={i} className="space-y-1">
                      <div className="flex justify-between items-center text-xs">
                        <span className="font-semibold text-slate-300">{box.name}</span>
                        <div className="font-mono text-slate-400">
                          <span className="text-white font-bold">{box.count}</span>
                          <span className="text-[10px] text-slate-500"> ({Math.round(percent)}%)</span>
                        </div>
                      </div>
                      
                      <div className="relative w-full h-3 bg-slate-950 rounded overflow-hidden border border-slate-900">
                        {/* Progress filler */}
                        <div 
                          className={`${box.color} h-full transition-all duration-300`}
                          style={{ width: `${percent}%` }}
                        />
                        <span className="absolute right-2 top-0 text-[8px] font-mono font-medium text-slate-500 leading-none h-full flex items-center select-none">
                          {box.interval}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </main>

      {/* DEV TOOLS / DEVELOPMENT TEST CONSOLE ROW FOR EASY SPACED TIMELINE EVALUATION */}
      <footer className="w-full max-w-lg px-4 mt-6">
        <div className="bg-slate-900/50 backdrop-blur p-3.5 rounded-2xl border border-slate-800/80 shadow-md space-y-2">
          
          <div className="flex items-center justify-between text-[11px] font-extrabold text-slate-400 uppercase tracking-widest pb-1 border-b border-slate-800/30">
            <span className="flex items-center gap-1.5">
              <Sliders className="w-3.5 h-3.5 text-amber-500" />
              <span>Diagnostic Timeline Testing</span>
            </span>
            <span className="text-[#38bdf8] lowercase font-mono">
              localStorage driver active
            </span>
          </div>

          <div className="grid grid-cols-2 xs:grid-cols-3 gap-2 text-xs">
            {/* Quick advance hour */}
            <button
              onClick={() => fastForwardTime(1)}
              className="px-2 py-2 bg-slate-950 hover:bg-slate-900 border border-slate-800/80 rounded-lg text-slate-300 hover:text-white transition-all flex items-center justify-center gap-1 cursor-pointer"
            >
              <Clock className="w-3.5 h-3.5 text-blue-400" />
              <span>⏰ Travel +1 Hr</span>
            </button>

            {/* Quick advance day */}
            <button
              onClick={() => fastForwardTime(24)}
              className="px-2 py-2 bg-slate-950 hover:bg-slate-900 border border-slate-800/80 rounded-lg text-slate-300 hover:text-white transition-all flex items-center justify-center gap-1 cursor-pointer"
            >
              <Calendar className="w-3.5 h-3.5 text-emerald-400" />
              <span>⏰ Travel +1 Day</span>
            </button>

            {/* Complete hard reset of progress */}
            <button
              id="reset-srs-btn"
              onClick={resetAllProgress}
              className="col-span-2 xs:col-span-1 px-2 py-2 bg-slate-950 hover:bg-red-950/20 border border-slate-800 hover:border-red-900/50 rounded-lg text-slate-400 hover:text-red-300 transition-all flex items-center justify-center gap-1 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5 text-rose-500" />
              <span>Reset SRS DB</span>
            </button>
          </div>

          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center text-[10px] text-slate-500 pt-1">
            <div className="flex items-center gap-1 select-none">
              <Info className="w-3 h-3 text-slate-600" />
              <span>Tap Travel buttons to advance virtual time and test scheduled SRS boxes instantly!</span>
            </div>
            {timeOffset > 0 && (
              <span className="text-[#fbbf24] font-mono mt-1 sm:mt-0 font-semibold bg-amber-500/10 px-1.5 py-0.5 rounded">
                Simulating +{Math.round(timeOffset / (1000 * 60 * 60))} hrs ahead
              </span>
            )}
          </div>
        </div>
      </footer>
    </div>
  );
}
