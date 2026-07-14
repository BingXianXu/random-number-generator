import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Sparkles, 
  Dices, 
  Coins, 
  ListChecks, 
  RefreshCw, 
  Copy, 
  Trash2, 
  Volume2, 
  VolumeX, 
  Shuffle, 
  Check, 
  Settings2, 
  Plus, 
  Info, 
  ArrowUpDown,
  History,
  TrendingUp,
  Sliders,
  HelpCircle
} from 'lucide-react';
import { 
  GeneratorType, 
  RangeConfig, 
  DiceConfig, 
  CoinConfig, 
  ListConfig, 
  HistoryItem, 
  DiceType 
} from './types';
import { playTick, playDiceClick, playSuccessChime, resumeAudio } from './utils/audio';

export default function App() {
  // Sound toggle
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  
  // Current Generator Type
  const [activeTab, setActiveTab] = useState<GeneratorType>('range');

  // Copy indicator
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // States for different configurations
  const [rangeConfig, setRangeConfig] = useState<RangeConfig>({
    min: 1,
    max: 100,
    count: 1,
    allowDuplicates: false,
    sortOrder: 'none',
    isDecimal: false,
    decimalPlaces: 2
  });

  const [diceConfig, setDiceConfig] = useState<DiceConfig>({
    type: 'd6',
    count: 2
  });

  const [coinConfig, setCoinConfig] = useState<CoinConfig>({
    count: 2
  });

  const [listConfig, setListConfig] = useState<ListConfig>({
    items: ['Yes', 'No', 'Maybe', 'Ask Again Later', 'Definitely Yes', 'Definitely No'],
    countToDraw: 1,
    allowDuplicates: false
  });

  // Plain textarea content state
  const [listInputText, setListInputText] = useState<string>(
    'Yes\nNo\nMaybe\nAsk Again Later\nDefinitely Yes\nDefinitely No'
  );

  // Results State
  const [results, setResults] = useState<(number | string)[]>([]);
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [history, setHistory] = useState<HistoryItem[]>([]);

  // Roll animations states
  const [diceRolls, setDiceRolls] = useState<number[]>([]);
  const [coinFlips, setCoinFlips] = useState<('Heads' | 'Tails')[]>([]);

  // Quick Range Presets
  const rangePresets = [
    { label: 'Coin Flip (0-1)', min: 0, max: 1, count: 1, isDecimal: false },
    { label: 'Single Die (1-6)', min: 1, max: 6, count: 1, isDecimal: false },
    { label: 'Percentage (1-100)', min: 1, max: 100, count: 1, isDecimal: false },
    { label: 'Decimals (0.00-1.00)', min: 0, max: 1, count: 1, isDecimal: true, decimalPlaces: 2 },
    { label: 'Lotto (6 / 49)', min: 1, max: 49, count: 6, isDecimal: false, allowDuplicates: false, sortOrder: 'asc' as const },
    { label: 'Powerball (5 from 1-69)', min: 1, max: 69, count: 5, isDecimal: false, allowDuplicates: false, sortOrder: 'asc' as const }
  ];

  // Load history from LocalStorage
  useEffect(() => {
    try {
      const stored = localStorage.getItem('rng_history');
      if (stored) {
        setHistory(JSON.parse(stored));
      }
    } catch (e) {
      console.error("Failed loading history", e);
    }
  }, []);

  // Update plain text list input when active items change internally
  useEffect(() => {
    setListConfig(prev => ({
      ...prev,
      items: listInputText.split('\n').map(x => x.trim()).filter(x => x.length > 0)
    }));
  }, [listInputText]);

  // Audio helper trigger
  const triggerAudio = (type: 'tick' | 'roll' | 'success') => {
    if (!soundEnabled) return;
    resumeAudio();
    if (type === 'tick') playTick();
    if (type === 'roll') playDiceClick();
    if (type === 'success') playSuccessChime();
  };

  // Main Generator Core Logic
  const handleGenerate = () => {
    if (isGenerating) return;
    triggerAudio('tick');
    setIsGenerating(true);

    let rollDuration = 600; // default animation roll duration
    let intervalTime = 60;
    let elapsed = 0;

    const timer = setInterval(() => {
      // Create transient visual ticking values during rolling
      if (activeTab === 'range') {
        const tempVals: number[] = [];
        for (let i = 0; i < rangeConfig.count; i++) {
          tempVals.push(generateRandomNumber(rangeConfig.min, rangeConfig.max, rangeConfig.isDecimal, rangeConfig.decimalPlaces));
        }
        setResults(tempVals);
        triggerAudio('tick');
      } else if (activeTab === 'dice') {
        const sides = getDiceSides(diceConfig.type);
        const tempRolls: number[] = [];
        for (let i = 0; i < diceConfig.count; i++) {
          tempRolls.push(Math.floor(Math.random() * sides) + 1);
        }
        setDiceRolls(tempRolls);
        triggerAudio('roll');
      } else if (activeTab === 'coin') {
        const tempCoins: ('Heads' | 'Tails')[] = [];
        for (let i = 0; i < coinConfig.count; i++) {
          tempCoins.push(Math.random() < 0.5 ? 'Heads' : 'Tails');
        }
        setCoinFlips(tempCoins);
        triggerAudio('roll');
      } else if (activeTab === 'list') {
        if (listConfig.items.length === 0) return;
        const tempItems: string[] = [];
        for (let i = 0; i < Math.min(listConfig.countToDraw, 20); i++) {
          const randomIndex = Math.floor(Math.random() * listConfig.items.length);
          tempItems.push(listConfig.items[randomIndex]);
        }
        setResults(tempItems);
        triggerAudio('tick');
      }

      elapsed += intervalTime;
      if (elapsed >= rollDuration) {
        clearInterval(timer);
        finalizeResults();
      }
    }, intervalTime);
  };

  // Helper calculation
  const generateRandomNumber = (min: number, max: number, isDecimal: boolean, places: number): number => {
    if (min > max) {
      const temp = min;
      min = max;
      max = temp;
    }
    if (isDecimal) {
      const val = Math.random() * (max - min) + min;
      return parseFloat(val.toFixed(places));
    } else {
      const minCeil = Math.ceil(min);
      const maxFloor = Math.floor(max);
      return Math.floor(Math.random() * (maxFloor - minCeil + 1)) + minCeil;
    }
  };

  // Pick sides based on dice code
  const getDiceSides = (type: DiceType): number => {
    switch (type) {
      case 'd4': return 4;
      case 'd6': return 6;
      case 'd8': return 8;
      case 'd10': return 10;
      case 'd12': return 12;
      case 'd20': return 20;
      case 'd100': return 100;
      default: return 6;
    }
  };

  // Finalize outputs and add to history log
  const finalizeResults = () => {
    let finalResults: (number | string)[] = [];
    let summaryStr = '';
    let metadata: any = {};

    if (activeTab === 'range') {
      let { min, max, count, allowDuplicates, sortOrder, isDecimal, decimalPlaces } = rangeConfig;
      if (min > max) {
        // Safe correction swap
        const temp = min;
        min = max;
        max = temp;
      }

      const totalPossibleUnique = isDecimal ? Infinity : (max - min + 1);

      if (!allowDuplicates && !isDecimal && count > totalPossibleUnique) {
        // Enforce fallback limit
        count = totalPossibleUnique;
      }

      if (!allowDuplicates && !isDecimal) {
        // Unique integers algorithm (Fisher-Yates style pool or set sampling)
        const resultSet = new Set<number>();
        let attempts = 0;
        // Keep from hanging on high density ranges
        while (resultSet.size < count && attempts < count * 15) {
          resultSet.add(generateRandomNumber(min, max, false, 0));
          attempts++;
        }
        // Fallback fills if sampling missed some
        if (resultSet.size < count) {
          for (let val = min; val <= max && resultSet.size < count; val++) {
            resultSet.add(val);
          }
        }
        finalResults = Array.from(resultSet);
      } else {
        // Standard random list
        for (let i = 0; i < count; i++) {
          finalResults.push(generateRandomNumber(min, max, isDecimal, decimalPlaces));
        }
      }

      // Handle Sorting
      if (sortOrder === 'asc') {
        (finalResults as number[]).sort((a, b) => a - b);
      } else if (sortOrder === 'desc') {
        (finalResults as number[]).sort((a, b) => b - a);
      }

      setResults(finalResults);
      summaryStr = `Range: [${min} to ${max}], Count: ${count}${isDecimal ? ' (Decimal)' : ''}`;
      metadata = { min, max };

    } else if (activeTab === 'dice') {
      const sides = getDiceSides(diceConfig.type);
      const tempRolls: number[] = [];
      for (let i = 0; i < diceConfig.count; i++) {
        tempRolls.push(Math.floor(Math.random() * sides) + 1);
      }
      finalResults = tempRolls;
      setDiceRolls(tempRolls);
      setResults(tempRolls);
      summaryStr = `Dice Roller: ${diceConfig.count}x ${diceConfig.type.toUpperCase()}`;
      metadata = { diceType: diceConfig.type };

    } else if (activeTab === 'coin') {
      const tempCoins: ('Heads' | 'Tails')[] = [];
      for (let i = 0; i < coinConfig.count; i++) {
        tempCoins.push(Math.random() < 0.5 ? 'Heads' : 'Tails');
      }
      finalResults = tempCoins;
      setCoinFlips(tempCoins);
      setResults(tempCoins);
      summaryStr = `Coin Flipper: ${coinConfig.count} Coin(s)`;

    } else if (activeTab === 'list') {
      const { items, countToDraw, allowDuplicates } = listConfig;
      if (items.length === 0) {
        setResults(['Error: Empty list']);
        setIsGenerating(false);
        return;
      }

      let drawCount = countToDraw;
      if (!allowDuplicates && drawCount > items.length) {
        drawCount = items.length;
      }

      const selected: string[] = [];
      if (!allowDuplicates) {
        const pool = [...items];
        for (let i = 0; i < drawCount; i++) {
          const randIdx = Math.floor(Math.random() * pool.length);
          selected.push(pool.splice(randIdx, 1)[0]);
        }
      } else {
        for (let i = 0; i < drawCount; i++) {
          const randIdx = Math.floor(Math.random() * items.length);
          selected.push(items[randIdx]);
        }
      }

      finalResults = selected;
      setResults(finalResults);
      summaryStr = `List Picker: Selected ${drawCount} item(s) from a list of ${items.length}`;
      metadata = { listTitle: items.slice(0, 3).join(', ') + (items.length > 3 ? '...' : '') };
    }

    // Save item in history list
    const newItem: HistoryItem = {
      id: Math.random().toString(36).substring(2, 11),
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
      type: activeTab,
      summary: summaryStr,
      results: finalResults,
      metadata
    };

    setHistory(prev => {
      const updated = [newItem, ...prev].slice(0, 40); // keep max 40 logs
      try {
        localStorage.setItem('rng_history', JSON.stringify(updated));
      } catch (err) {}
      return updated;
    });

    triggerAudio('success');
    setIsGenerating(false);
  };

  // Preset Trigger Utility
  const applyRangePreset = (preset: any) => {
    triggerAudio('tick');
    setRangeConfig(prev => ({
      ...prev,
      min: preset.min,
      max: preset.max,
      count: preset.count,
      isDecimal: preset.isDecimal,
      decimalPlaces: preset.decimalPlaces || 2,
      allowDuplicates: preset.allowDuplicates !== undefined ? preset.allowDuplicates : prev.allowDuplicates,
      sortOrder: preset.sortOrder || 'none'
    }));
    setActiveTab('range');
  };

  // Clear LocalStorage History
  const clearHistory = () => {
    triggerAudio('tick');
    setHistory([]);
    try {
      localStorage.removeItem('rng_history');
    } catch (e) {}
  };

  // Copy to clipboard with success feedback
  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    triggerAudio('tick');
    setCopiedId(id);
    setTimeout(() => {
      setCopiedId(null);
    }, 1800);
  };

  // Statistics calculation for current results (only numbers)
  const numericResults = results.filter(x => typeof x === 'number') as number[];
  const resultsSum = numericResults.reduce((acc, curr) => acc + curr, 0);
  const resultsAvg = numericResults.length > 0 ? (resultsSum / numericResults.length) : 0;
  const resultsMin = numericResults.length > 0 ? Math.min(...numericResults) : 0;
  const resultsMax = numericResults.length > 0 ? Math.max(...numericResults) : 0;

  // Render Pip positions for beautifully styled dice
  const renderDicePips = (val: number) => {
    const pipConfig: { [key: number]: string[] } = {
      1: ['col-start-2 row-start-2'],
      2: ['col-start-1 row-start-1', 'col-start-3 row-start-3'],
      3: ['col-start-1 row-start-1', 'col-start-2 row-start-2', 'col-start-3 row-start-3'],
      4: ['col-start-1 row-start-1', 'col-start-3 row-start-1', 'col-start-1 row-start-3', 'col-start-3 row-start-3'],
      5: ['col-start-1 row-start-1', 'col-start-3 row-start-1', 'col-start-2 row-start-2', 'col-start-1 row-start-3', 'col-start-3 row-start-3'],
      6: ['col-start-1 row-start-1', 'col-start-3 row-start-1', 'col-start-1 row-start-2', 'col-start-3 row-start-2', 'col-start-1 row-start-3', 'col-start-3 row-start-3'],
    };

    const activePips = pipConfig[val] || [];
    return (
      <div className="grid grid-cols-3 grid-rows-3 w-16 h-16 p-2 bg-white border-[3px] border-black bento-shadow-md rounded-2xl gap-1.5 select-none">
        {activePips.map((pos, idx) => (
          <span key={idx} className={`${pos} w-3 h-3 bg-black rounded-full block self-center justify-self-center shadow-xs`} />
        ))}
      </div>
    );
  };

  // Hexagon/Polygon SVG generator for RPG Dice types
  const renderRpgDieIcon = (val: number, type: DiceType) => {
    let polygonPoints = "50,5 95,25 95,75 50,95 5,75 5,25"; // Hex D20/D12 style default
    if (type === 'd4') {
      polygonPoints = "50,5 95,85 5,85";
    } else if (type === 'd8') {
      polygonPoints = "50,5 95,50 50,95 5,50";
    }

    return (
      <div className="relative w-16 h-16 flex items-center justify-center font-mono filter drop-shadow-[2px_2px_0px_rgba(0,0,0,1)]">
        <svg viewBox="0 0 100 100" className="absolute inset-0 w-full h-full text-[#FFCC00] fill-[#FFCC00] stroke-black stroke-[5]">
          {type === 'd4' ? (
            <polygon points={polygonPoints} />
          ) : type === 'd8' ? (
            <polygon points={polygonPoints} />
          ) : (
            <polygon points="50,5 95,25 95,75 50,95 5,75 5,25" />
          )}
        </svg>
        <span className="relative z-10 text-xl font-black text-black mt-1 select-none">{val}</span>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-[#F2F2F7] text-[#1C1C1E] font-sans p-4 md:p-8 selection:bg-black selection:text-white pb-16">
      <div className="max-w-7xl mx-auto flex flex-col">
        {/* Bento Header */}
        <header className="flex flex-col sm:flex-row justify-between items-start sm:items-end mb-8 gap-4 select-none">
          <div className="flex flex-col">
            <span className="text-[10px] uppercase tracking-widest font-black opacity-50 mb-1">Utility Suite</span>
            <h1 className="text-4xl font-black tracking-tight italic flex items-center gap-1">
              ALEA<span className="text-[#5856D6] font-extrabold font-sans">.</span>
            </h1>
          </div>
          <div className="flex gap-3 items-center flex-wrap">
            <div className="bg-white border-[3px] border-black px-4 py-2 rounded-full font-black text-xs md:text-sm bento-shadow-sm select-none">
              VER 2.4.0
            </div>
            <button
              id="sound-toggle-btn"
              onClick={() => {
                setSoundEnabled(!soundEnabled);
                resumeAudio();
              }}
              className={`border-[3px] border-black px-4 py-2 rounded-full font-black text-xs md:text-sm bento-shadow-sm flex items-center gap-2 select-none bento-btn-pushable cursor-pointer ${
                soundEnabled ? 'bg-black text-white' : 'bg-white text-black'
              }`}
            >
              {soundEnabled ? (
                <>
                  <Volume2 className="w-4 h-4 text-emerald-400 animate-pulse" />
                  <span>SOUNDS: ON</span>
                </>
              ) : (
                <>
                  <VolumeX className="w-4 h-4 opacity-50" />
                  <span>SOUNDS: OFF</span>
                </>
              )}
            </button>
          </div>
        </header>

        {/* Bento Grid */}
        <main className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          
          {/* 1. MAIN RESULT SCREEN DISPLAY CARD (col-span-7) */}
          <div className="lg:col-span-7 bg-white border-[3px] border-black rounded-[40px] p-6 md:p-10 flex flex-col justify-between bento-shadow-lg min-h-[460px] md:min-h-[500px]">
            {/* Header within Result Block */}
            <div className="flex justify-between items-center select-none pb-4 border-b-2 border-slate-100">
              <div className="bg-emerald-400 border-2 border-black rounded-xl px-3 py-1 text-xs font-black uppercase text-black inline-flex items-center gap-1.5 shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]">
                <span className="w-2 h-2 rounded-full bg-black animate-ping" />
                <span>ACTIVE: {activeTab === 'range' ? 'Range' : activeTab === 'dice' ? 'Dice Roll' : activeTab === 'coin' ? 'Coin Toss' : 'List Draw'}</span>
              </div>
              <div className="flex gap-1.5">
                <div className="w-3.5 h-3.5 rounded-full bg-red-400 border-2 border-black bento-shadow-sm" />
                <div className="w-3.5 h-3.5 rounded-full bg-amber-400 border-2 border-black bento-shadow-sm" />
                <div className="w-3.5 h-3.5 rounded-full bg-emerald-400 border-2 border-black bento-shadow-sm" />
              </div>
            </div>

            {/* Middle Main Large Outcome Block */}
            <div className="my-auto py-8 flex flex-col items-center justify-center w-full relative">
              <AnimatePresence mode="wait">
                {isGenerating ? (
                  <motion.div 
                    key="generating-state"
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 1.05 }}
                    className="flex flex-col items-center space-y-4"
                  >
                    <motion.div
                      animate={{ rotate: 360 }}
                      transition={{ repeat: Infinity, duration: 1.2, ease: "linear" }}
                      className="p-3 bg-black text-white rounded-full flex items-center justify-center border-2 border-black bento-shadow-md"
                    >
                      <RefreshCw className="w-8 h-8" />
                    </motion.div>
                    <span className="text-sm font-mono font-black text-slate-500 uppercase tracking-widest">Generating randomness...</span>
                  </motion.div>
                ) : results.length === 0 ? (
                  <motion.div 
                    key="empty-state"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="text-center max-w-sm space-y-3"
                  >
                    <div className="w-14 h-14 bg-slate-100 rounded-2xl border-2 border-black flex items-center justify-center mx-auto text-black bento-shadow-sm">
                      <Sparkles className="w-6 h-6" />
                    </div>
                    <h3 className="font-black text-base text-black uppercase tracking-tight">System Armed</h3>
                    <p className="text-xs text-slate-500 font-medium">Configure ranges or items on the right side and trigger the generator below.</p>
                  </motion.div>
                ) : (
                  <motion.div 
                    key="filled-results"
                    initial={{ opacity: 0, y: 5 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="w-full flex flex-col items-center"
                  >
                    {/* Range outputs */}
                    {activeTab === 'range' && (
                      results.length === 1 ? (
                        <span className="text-[100px] md:text-[140px] font-mono font-black leading-none tracking-tighter text-black select-all">
                          {results[0]}
                        </span>
                      ) : (
                        <div className="flex flex-wrap justify-center items-center gap-4 max-h-[260px] overflow-y-auto p-2">
                          {results.map((num, i) => (
                            <motion.div
                              key={i}
                              initial={{ scale: 0.8, opacity: 0 }}
                              animate={{ scale: 1, opacity: 1 }}
                              transition={{ delay: i * 0.02, type: 'spring', stiffness: 300, damping: 20 }}
                              className="px-6 py-4 bg-white border-[3px] border-black rounded-2xl font-mono text-2xl md:text-3xl font-black text-black bento-shadow-md min-w-[80px] text-center"
                            >
                              {num}
                            </motion.div>
                          ))}
                        </div>
                      )
                    )}

                    {/* Dice output */}
                    {activeTab === 'dice' && (
                      <div className="flex flex-wrap justify-center items-center gap-5 max-h-[260px] overflow-y-auto p-2">
                        {diceRolls.map((roll, i) => (
                          <motion.div
                            key={i}
                            initial={{ rotate: -180, scale: 0.5, opacity: 0 }}
                            animate={{ rotate: 0, scale: 1, opacity: 1 }}
                            transition={{ type: 'spring', duration: 0.5, delay: i * 0.05 }}
                          >
                            {diceConfig.type === 'd6' ? renderDicePips(roll) : renderRpgDieIcon(roll, diceConfig.type)}
                          </motion.div>
                        ))}
                      </div>
                    )}

                    {/* Coin Output */}
                    {activeTab === 'coin' && (
                      <div className="flex flex-wrap justify-center items-center gap-6 max-h-[260px] overflow-y-auto p-2">
                        {coinFlips.map((flip, i) => (
                          <motion.div
                            key={i}
                            initial={{ rotateY: 360, scale: 0.5, opacity: 0 }}
                            animate={{ rotateY: 0, scale: 1, opacity: 1 }}
                            transition={{ duration: 0.4, delay: i * 0.06 }}
                            className="flex flex-col items-center space-y-2"
                          >
                            {flip === 'Heads' ? (
                              <div className="w-20 h-20 rounded-full bg-[#FFCC00] border-[3px] border-black flex items-center justify-center bento-shadow-md select-none bento-btn-pushable">
                                <span className="text-md font-black text-black">HEADS</span>
                              </div>
                            ) : (
                              <div className="w-20 h-20 rounded-full bg-slate-200 border-[3px] border-black flex items-center justify-center bento-shadow-md select-none bento-btn-pushable">
                                <span className="text-md font-black text-black">TAILS</span>
                              </div>
                            )}
                          </motion.div>
                        ))}
                      </div>
                    )}

                    {/* List Draw output */}
                    {activeTab === 'list' && (
                      <div className="flex flex-wrap justify-center gap-3 max-h-[260px] overflow-y-auto p-2">
                        {results.map((item, i) => (
                          <motion.div
                            key={i}
                            initial={{ opacity: 0, scale: 0.9 }}
                            animate={{ opacity: 1, scale: 1 }}
                            transition={{ delay: i * 0.04 }}
                            className="px-6 py-3.5 bg-[#5856D6] text-white border-[3px] border-black rounded-2xl font-black text-base md:text-lg bento-shadow-md flex items-center space-x-2.5"
                          >
                            <span className="w-3 h-3 bg-emerald-400 rounded-full border-2 border-black" />
                            <span>{item}</span>
                          </motion.div>
                        ))}
                      </div>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Bottom Generate Actions Trigger */}
            <div className="pt-6 border-t-2 border-slate-100 flex flex-col sm:flex-row gap-3">
              <button
                id="primary-generate-btn"
                onClick={handleGenerate}
                disabled={isGenerating || (activeTab === 'list' && listConfig.items.length === 0)}
                className={`flex-grow py-5 rounded-2xl font-black text-lg md:text-xl uppercase tracking-wider bento-btn-pushable cursor-pointer ${
                  isGenerating || (activeTab === 'list' && listConfig.items.length === 0)
                    ? 'bg-slate-100 text-slate-400 border-[3px] border-slate-300 cursor-not-allowed shadow-none'
                    : 'bg-[#5856D6] text-white border-[3px] border-black shadow-[0px_6px_0px_0px_rgba(0,0,0,1)] hover:bg-[#4745c4]'
                }`}
              >
                {isGenerating ? 'GENESIS RUNNING...' : 'GENERATE RANDOM OUTCOME'}
              </button>

              {results.length > 0 && !isGenerating && (
                <button
                  id="copy-results-btn"
                  onClick={() => copyToClipboard(results.join(', '), 'main-copy')}
                  className="px-6 py-5 bg-white border-[3px] border-black rounded-2xl font-black text-sm uppercase flex items-center justify-center gap-2 bento-shadow-md bento-btn-pushable cursor-pointer"
                  title="Copy Results"
                >
                  {copiedId === 'main-copy' ? (
                    <>
                      <Check className="w-5 h-5 text-emerald-500" />
                      <span className="text-emerald-600">Copied!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-5 h-5" />
                      <span>Copy</span>
                    </>
                  )}
                </button>
              )}
            </div>
          </div>

          {/* 2. CONFIGURATIONS & CONSTRAINTS PANEL (col-span-5) */}
          <div className={`lg:col-span-5 border-[3px] border-black rounded-[40px] p-6 md:p-8 bento-shadow-lg flex flex-col justify-between space-y-6 transition-colors duration-300 ${
            activeTab === 'range' 
              ? 'bg-[#FFCC00] text-black' 
              : activeTab === 'dice' 
                ? 'bg-[#FF3B30] text-white' 
                : activeTab === 'coin' 
                  ? 'bg-[#AF52DE] text-white' 
                  : 'bg-[#34C759] text-black'
          }`}>
            <div className="space-y-6">
              {/* Internal Tab Selectors */}
              <div className="flex flex-col space-y-2">
                <span className="text-[10px] uppercase tracking-wider font-black opacity-60">Generator Mode</span>
                <div className="grid grid-cols-4 gap-1.5 bg-black/10 p-1.5 rounded-2xl border-2 border-black/10 select-none">
                  {(['range', 'dice', 'coin', 'list'] as GeneratorType[]).map((tab) => {
                    const isActive = activeTab === tab;
                    const isDarkTheme = activeTab === 'dice' || activeTab === 'coin';
                    return (
                      <button
                        key={tab}
                        id={`tab-${tab}-trigger`}
                        onClick={() => {
                          triggerAudio('tick');
                          setActiveTab(tab);
                        }}
                        className={`py-2 px-1 rounded-xl font-black text-[11px] md:text-xs uppercase tracking-tight transition-all cursor-pointer ${
                          isActive 
                            ? isDarkTheme 
                              ? 'bg-white text-black border-2 border-black shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]' 
                              : 'bg-black text-white border-2 border-black shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]'
                            : 'border-2 border-transparent hover:bg-black/5 opacity-70 hover:opacity-100'
                        }`}
                      >
                        {tab === 'range' ? 'Range' : tab === 'dice' ? 'Dice' : tab === 'coin' ? 'Coin' : 'List'}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* DYNAMIC TAB CONTROLS RENDERING */}
              
              {/* A. RANGE CONTROLS */}
              {activeTab === 'range' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[10px] font-black uppercase tracking-wider mb-1.5 opacity-80">Minimum</label>
                      <input 
                        type="number" 
                        id="input-min-value"
                        value={rangeConfig.min}
                        onChange={(e) => setRangeConfig({ ...rangeConfig, min: parseFloat(e.target.value) || 0 })}
                        className="w-full bg-white text-black border-2 border-black rounded-xl px-3.5 py-2.5 font-mono text-sm font-black shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] focus:outline-hidden focus:ring-0"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-black uppercase tracking-wider mb-1.5 opacity-80">Maximum</label>
                      <input 
                        type="number" 
                        id="input-max-value"
                        value={rangeConfig.max}
                        onChange={(e) => setRangeConfig({ ...rangeConfig, max: parseFloat(e.target.value) || 0 })}
                        className="w-full bg-white text-black border-2 border-black rounded-xl px-3.5 py-2.5 font-mono text-sm font-black shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] focus:outline-hidden focus:ring-0"
                      />
                    </div>
                  </div>

                  <div className="bg-white/40 border-2 border-black rounded-xl p-4 shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]">
                    <div className="flex justify-between items-center mb-1.5">
                      <span className="text-[10px] font-black uppercase tracking-wider">Number Count</span>
                      <span className="text-xs font-mono font-black bg-black text-white px-2 py-0.5 rounded-sm border border-black">{rangeConfig.count}</span>
                    </div>
                    <input 
                      type="range" 
                      id="input-count-slider"
                      min="1" 
                      max={rangeConfig.isDecimal ? "50" : "100"} 
                      value={rangeConfig.count}
                      onChange={(e) => setRangeConfig({ ...rangeConfig, count: parseInt(e.target.value) || 1 })}
                      className="w-full accent-black cursor-pointer"
                    />
                    <div className="flex justify-between text-[9px] font-mono font-bold mt-1 opacity-60">
                      <span>1</span>
                      <span>{rangeConfig.isDecimal ? "50 max" : "100 max"}</span>
                    </div>
                  </div>

                  <div className="space-y-3 pt-2">
                    {/* Decimal toggle */}
                    <div className="flex items-center justify-between">
                      <div>
                        <span className="text-xs font-black uppercase tracking-tight">Decimals</span>
                        <p className="text-[10px] opacity-75">Generate fractional numbers</p>
                      </div>
                      <button
                        id="decimal-toggle-btn"
                        onClick={() => setRangeConfig({ ...rangeConfig, isDecimal: !rangeConfig.isDecimal })}
                        className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-black transition-colors duration-200 ease-in-out focus:outline-hidden ${
                          rangeConfig.isDecimal ? 'bg-black' : 'bg-white'
                        }`}
                      >
                        <span
                          className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white border border-black transition duration-200 ease-in-out mt-[2px] ${
                            rangeConfig.isDecimal ? 'translate-x-5' : 'translate-x-0.5'
                          }`}
                        />
                      </button>
                    </div>

                    {rangeConfig.isDecimal && (
                      <div className="pl-4 border-l-2 border-black/30 py-1">
                        <label className="block text-[9px] font-black uppercase tracking-wider mb-1.5">Places</label>
                        <div className="flex space-x-1.5">
                          {[1, 2, 3, 4].map((p) => (
                            <button
                              key={p}
                              onClick={() => setRangeConfig({ ...rangeConfig, decimalPlaces: p })}
                              className={`w-8 py-1 text-xs font-mono rounded-lg border-2 border-black transition-all font-black cursor-pointer ${
                                rangeConfig.decimalPlaces === p 
                                  ? 'bg-black text-white' 
                                  : 'bg-white text-black hover:bg-slate-50'
                              }`}
                            >
                              {p}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Duplicate toggle */}
                    {!rangeConfig.isDecimal && (
                      <div className="flex items-center justify-between">
                        <div>
                          <span className="text-xs font-black uppercase tracking-tight">Allow Duplicates</span>
                          <p className="text-[10px] opacity-75">Allow repeating numbers</p>
                        </div>
                        <button
                          id="duplicates-toggle-btn"
                          onClick={() => setRangeConfig({ ...rangeConfig, allowDuplicates: !rangeConfig.allowDuplicates })}
                          className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-black transition-colors duration-200 ease-in-out focus:outline-hidden ${
                            rangeConfig.allowDuplicates ? 'bg-black' : 'bg-white'
                          }`}
                        >
                          <span
                            className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white border border-black transition duration-200 ease-in-out mt-[2px] ${
                              rangeConfig.allowDuplicates ? 'translate-x-5' : 'translate-x-0.5'
                            }`}
                          />
                        </button>
                      </div>
                    )}

                    {/* Sorting select */}
                    <div>
                      <span className="block text-[10px] font-black uppercase tracking-wider mb-2 opacity-80">Sorting Order</span>
                      <div className="grid grid-cols-3 gap-1.5">
                        {(['none', 'asc', 'desc'] as const).map((order) => (
                          <button
                            key={order}
                            onClick={() => setRangeConfig({ ...rangeConfig, sortOrder: order })}
                            className={`py-2 text-[10px] font-black uppercase rounded-xl border-2 border-black transition-all cursor-pointer ${
                              rangeConfig.sortOrder === order 
                                ? 'bg-black text-white' 
                                : 'bg-white text-black hover:bg-slate-50'
                            }`}
                          >
                            {order === 'none' ? 'Random' : order === 'asc' ? 'Asc' : 'Desc'}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Presets List */}
                  <div className="pt-4 border-t-2 border-black/10">
                    <span className="block text-[10px] font-black uppercase tracking-wider mb-2.5 opacity-80">Quick Presets</span>
                    <div className="grid grid-cols-2 gap-2">
                      {rangePresets.slice(0, 4).map((preset, idx) => (
                        <button
                          key={idx}
                          onClick={() => applyRangePreset(preset)}
                          className="px-3 py-2 text-left bg-white text-black border-2 border-black rounded-xl text-[11px] font-black hover:bg-black hover:text-white flex items-center justify-between shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] bento-btn-pushable cursor-pointer"
                        >
                          <span>{preset.label.split(' ')[0]}</span>
                          <span className="text-[8px] font-mono font-black bg-black/10 text-black px-1 rounded-sm">{preset.min}-{preset.max}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* B. DICE CONTROLS */}
              {activeTab === 'dice' && (
                <div className="space-y-5 text-white">
                  <div>
                    <label className="block text-[10px] font-black uppercase tracking-wider mb-2.5 opacity-90 text-white">Choose Die Format</label>
                    <div className="grid grid-cols-4 gap-1.5">
                      {(['d4', 'd6', 'd8', 'd10', 'd12', 'd20', 'd100'] as DiceType[]).map((type) => (
                        <button
                          key={type}
                          onClick={() => {
                            triggerAudio('tick');
                            setDiceConfig({ ...diceConfig, type });
                          }}
                          className={`py-2.5 text-xs font-black rounded-xl border-2 border-black uppercase transition-all cursor-pointer ${
                            diceConfig.type === type 
                              ? 'bg-white text-black shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]' 
                              : 'bg-black/20 text-white hover:bg-black/30'
                          }`}
                        >
                          {type}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="bg-black/20 border-2 border-black rounded-xl p-4">
                    <div className="flex justify-between items-center mb-1.5">
                      <span className="text-[10px] font-black uppercase tracking-wider">Number of Dice</span>
                      <span className="text-xs font-mono font-black bg-white text-black px-2 py-0.5 rounded-sm border border-black">{diceConfig.count}</span>
                    </div>
                    <input 
                      type="range" 
                      min="1" 
                      max="12" 
                      value={diceConfig.count}
                      onChange={(e) => setDiceConfig({ ...diceConfig, count: parseInt(e.target.value) || 1 })}
                      className="w-full accent-white cursor-pointer"
                    />
                    <div className="flex justify-between text-[9px] font-mono mt-1 opacity-70">
                      <span>1 die</span>
                      <span>12 dice max</span>
                    </div>
                  </div>

                  <div className="bg-white/10 rounded-2xl p-4 text-[11px] leading-relaxed border-2 border-white/10">
                    Standard 6-sided dice (d6) will draw beautiful physical pip dots on screen, while RPG types (D4, D8, etc) will utilize high-end vector polygon icons.
                  </div>
                </div>
              )}

              {/* C. COIN CONTROLS */}
              {activeTab === 'coin' && (
                <div className="space-y-5 text-white">
                  <div className="bg-black/20 border-2 border-black rounded-xl p-4">
                    <div className="flex justify-between items-center mb-1.5">
                      <span className="text-[10px] font-black uppercase tracking-wider">Number of Coins</span>
                      <span className="text-xs font-mono font-black bg-white text-black px-2 py-0.5 rounded-sm border border-black">{coinConfig.count}</span>
                    </div>
                    <input 
                      type="range" 
                      min="1" 
                      max="10" 
                      value={coinConfig.count}
                      onChange={(e) => setCoinConfig({ ...coinConfig, count: parseInt(e.target.value) || 1 })}
                      className="w-full accent-white cursor-pointer"
                    />
                    <div className="flex justify-between text-[9px] font-mono mt-1 opacity-70">
                      <span>1 coin</span>
                      <span>10 coins max</span>
                    </div>
                  </div>

                  <div className="bg-white/10 rounded-2xl p-4 text-[11px] leading-relaxed border-2 border-white/10">
                    Simulates solid gold (Heads) and pristine silver (Tails) metal coins featuring beautiful flipping triggers.
                  </div>
                </div>
              )}

              {/* D. LIST CONTROLS */}
              {activeTab === 'list' && (
                <div className="space-y-4">
                  <div>
                    <label className="block text-[10px] font-black uppercase tracking-wider mb-2 opacity-80">Loaded Custom Items (one per line)</label>
                    <textarea 
                      rows={4}
                      id="input-list-textarea"
                      value={listInputText}
                      onChange={(e) => setListInputText(e.target.value)}
                      placeholder="Enter list choices..."
                      className="w-full bg-white text-black border-2 border-black rounded-2xl p-3 font-mono text-xs font-bold focus:outline-hidden focus:ring-0 shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] resize-none"
                    />
                    <span className="text-[10px] font-mono font-black text-slate-600 block mt-1.5 uppercase">
                      Choices: {listConfig.items.length} Options Loaded
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[10px] font-black uppercase tracking-wider mb-1.5 opacity-80">Draw Count</label>
                      <input 
                        type="number" 
                        min="1"
                        max={listConfig.items.length || 1}
                        value={listConfig.countToDraw}
                        onChange={(e) => setListConfig({ ...listConfig, countToDraw: Math.max(1, parseInt(e.target.value) || 1) })}
                        className="w-full bg-white text-black border-2 border-black rounded-xl px-3 py-2 font-mono text-xs font-black shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] focus:outline-hidden"
                      />
                    </div>

                    <div className="flex flex-col justify-end">
                      <div className="flex items-center justify-between pb-1.5 select-none">
                        <span className="text-[10px] font-black uppercase opacity-80">Duplicates</span>
                        <button
                          id="list-duplicates-toggle"
                          onClick={() => setListConfig({ ...listConfig, allowDuplicates: !listConfig.allowDuplicates })}
                          className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-black transition-colors duration-200 ease-in-out focus:outline-hidden ${
                            listConfig.allowDuplicates ? 'bg-black' : 'bg-white'
                          }`}
                        >
                          <span
                            className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white border border-black transition duration-200 ease-in-out mt-[2px] ${
                              listConfig.allowDuplicates ? 'translate-x-5' : 'translate-x-0.5'
                            }`}
                          />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div className="pt-4 border-t-2 border-black/10 flex justify-between items-center text-[10px] font-black uppercase tracking-wider select-none">
              <span>ALEA CONSTRAINTS PANEL</span>
              <Settings2 className="w-4 h-4 animate-spin-slow" />
            </div>
          </div>
        </main>

        {/* 3. LOWER STATS & HISTORY BENTO ROW */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mt-6 items-start">
          {/* A. STATS GRID BOX (col-span-4) */}
          <div className="lg:col-span-4 bg-white border-[3px] border-black rounded-[40px] p-6 md:p-8 bento-shadow-lg flex flex-col justify-between min-h-[380px]">
            <div className="space-y-4">
              <div className="flex items-center gap-2 pb-3 border-b-2 border-slate-100 select-none">
                <TrendingUp className="w-5 h-5 text-indigo-500" />
                <h2 className="font-black text-sm uppercase tracking-tight text-slate-900">Entropy Analytics</h2>
              </div>

              {activeTab === 'range' && results.length > 0 && !isGenerating ? (
                <div className="grid grid-cols-2 gap-3 pt-2">
                  <div className="bg-slate-50 border-2 border-black p-3.5 rounded-2xl shadow-[3px_3px_0px_0px_rgba(0,0,0,1)]">
                    <span className="text-[9px] uppercase font-black text-slate-400 block mb-1 leading-none">Mean Avg</span>
                    <span className="font-mono text-lg font-black text-black">{resultsAvg.toFixed(rangeConfig.isDecimal ? rangeConfig.decimalPlaces : 1)}</span>
                  </div>
                  <div className="bg-slate-50 border-2 border-black p-3.5 rounded-2xl shadow-[3px_3px_0px_0px_rgba(0,0,0,1)]">
                    <span className="text-[9px] uppercase font-black text-slate-400 block mb-1 leading-none">Sum Total</span>
                    <span className="font-mono text-lg font-black text-black">{resultsSum.toLocaleString(undefined, { maximumFractionDigits: 3 })}</span>
                  </div>
                  <div className="bg-slate-50 border-2 border-black p-3.5 rounded-2xl shadow-[3px_3px_0px_0px_rgba(0,0,0,1)]">
                    <span className="text-[9px] uppercase font-black text-slate-400 block mb-1 leading-none">Min Value</span>
                    <span className="font-mono text-lg font-black text-black">{resultsMin}</span>
                  </div>
                  <div className="bg-slate-50 border-2 border-black p-3.5 rounded-2xl shadow-[3px_3px_0px_0px_rgba(0,0,0,1)]">
                    <span className="text-[9px] uppercase font-black text-slate-400 block mb-1 leading-none">Max Value</span>
                    <span className="font-mono text-lg font-black text-black">{resultsMax}</span>
                  </div>
                </div>
              ) : (
                <div className="text-center py-10 text-slate-400 flex flex-col items-center justify-center space-y-2 select-none">
                  <Sliders className="w-10 h-10 text-slate-200 stroke-[1.5]" />
                  <span className="text-xs font-bold uppercase tracking-tight">Analytical Feed Silent</span>
                  <p className="text-[10px] text-slate-400 px-4">Generate custom range outcomes to instantly populate real-time mathematical statistics.</p>
                </div>
              )}
            </div>

            <div className="text-[10px] font-mono font-black tracking-widest text-slate-400 pt-4 border-t-2 border-slate-100 uppercase select-none">
              Metrics calculated instantly
            </div>
          </div>

          {/* B. HISTORIC RUNS RECORD BOX (col-span-8) */}
          <div className="lg:col-span-8 bg-white border-[3px] border-black rounded-[40px] p-6 md:p-8 bento-shadow-lg flex flex-col justify-between min-h-[380px]">
            <div className="space-y-4 w-full">
              <div className="flex items-center justify-between pb-3 border-b-2 border-slate-100 select-none">
                <div className="flex items-center gap-2">
                  <History className="w-5 h-5 text-purple-500" />
                  <h2 className="font-black text-sm uppercase tracking-tight text-slate-900">Live Seeds Ledger</h2>
                </div>
                {history.length > 0 && (
                  <button
                    id="clear-history-btn"
                    onClick={clearHistory}
                    className="border-2 border-black px-3.5 py-1.5 rounded-xl font-black text-xs bento-shadow-sm bg-white hover:bg-rose-50 hover:text-rose-600 transition-colors cursor-pointer flex items-center gap-1.5 bento-btn-pushable"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>CLEAR LEDGER</span>
                  </button>
                )}
              </div>

              {/* Ledger list */}
              <div className="space-y-3.5 max-h-[220px] overflow-y-auto pr-2">
                <AnimatePresence initial={false}>
                  {history.length === 0 ? (
                    <div className="text-center py-12 text-slate-400 flex flex-col items-center justify-center space-y-2 select-none">
                      <History className="w-12 h-12 text-slate-100 stroke-[1.5]" />
                      <span className="text-xs font-bold uppercase tracking-tight">Ledger Empty</span>
                      <p className="text-[10px]">Your generated random numbers will be persistently logged in this space.</p>
                    </div>
                  ) : (
                    history.map((item) => (
                      <motion.div
                        key={item.id}
                        initial={{ opacity: 0, x: 15 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: -15 }}
                        className="bg-slate-50 p-4 border-2 border-black rounded-2xl relative group shadow-[3px_3px_0px_0px_rgba(0,0,0,1)] hover:translate-y-[-1px] hover:shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="font-black text-xs text-black uppercase tracking-wider bg-slate-200 border border-black/20 px-2 py-0.5 rounded-md">
                              {item.type}
                            </span>
                            <span className="text-[10px] font-mono font-bold text-slate-400">{item.timestamp}</span>
                          </div>
                          <p className="text-xs font-bold text-slate-500 leading-tight">{item.summary}</p>
                        </div>

                        <div className="flex items-center gap-2">
                          <div className="flex flex-wrap gap-1.5 max-w-[200px] sm:max-w-xs">
                            {item.results.map((res, i) => (
                              <span 
                                key={i} 
                                className="px-2.5 py-1 bg-white border-2 border-black rounded-lg font-mono text-xs font-black text-black shadow-[1.5px_1.5px_0px_0px_rgba(0,0,0,1)]"
                              >
                                {res}
                              </span>
                            ))}
                          </div>
                          <button
                            onClick={() => copyToClipboard(item.results.join(', '), item.id)}
                            className="p-1.5 bg-white border-2 border-black text-black hover:bg-black hover:text-white rounded-lg shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] bento-btn-pushable cursor-pointer"
                            title="Copy Historical Seed"
                          >
                            {copiedId === item.id ? (
                              <Check className="w-4 h-4 text-emerald-500" />
                            ) : (
                              <Copy className="w-4 h-4" />
                            )}
                          </button>
                        </div>
                      </motion.div>
                    ))
                  )}
                </AnimatePresence>
              </div>
            </div>

            <div className="text-[10px] font-mono font-black tracking-widest text-slate-400 pt-4 border-t-2 border-slate-100 uppercase select-none">
              Local Storage Secured
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
