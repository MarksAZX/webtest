import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useCinePlanStore } from '@/store/cineplan-store';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { 
  Film, 
  ArrowLeft, 
  Play, 
  Pause, 
  RotateCcw, 
  Volume2, 
  VolumeX, 
  Plus, 
  Minus, 
  Save, 
  Sparkles, 
  Clock, 
  Tv, 
  Smartphone,
  ChevronDown
} from 'lucide-react';

export default function ClapperboardPage() {
  const navigate = useNavigate();
  const { projectId } = useParams<{ projectId?: string }>();
  const store = useCinePlanStore();
  
  // State for active project selection
  const [selectedProjectId, setSelectedProjectId] = useState<string>('');
  
  // Clapperboard editable fields (synced with selected project)
  const [prodName, setProdName] = useState('PRODUÇÃO INDEPENDENTE');
  const [director, setDirector] = useState('DIRETOR');
  const [camera, setCamera] = useState('OPERADOR');
  const [roll, setRoll] = useState('A01');
  const [scene, setScene] = useState('1');
  const [take, setTake] = useState('1');
  const [location, setLocation] = useState('Estúdio A');
  const [notes, setNotes] = useState('');
  const [fps, setFps] = useState('24');
  const [sound, setSound] = useState('SYNC');
  
  // UI states
  const [isClapped, setIsClapped] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [timecode, setTimecode] = useState('00:00:00:00');
  const [isTimerRunning, setIsTimerRunning] = useState(false);
  const [timerSeconds, setTimerSeconds] = useState(0);
  const [showFlash, setShowFlash] = useState(false);
  
  // Reference for the running clock interval
  const timecodeIntervalRef = useRef<number | null>(null);
  const timerIntervalRef = useRef<number | null>(null);

  // Load projects from store on mount
  useEffect(() => {
    store.loadProjects();
  }, []);

  // Set default project ID or active project from route parameter
  useEffect(() => {
    if (store.projects.length > 0) {
      if (projectId && store.projects.some(p => p.id === projectId)) {
        setSelectedProjectId(projectId);
      } else if (store.currentProjectId && store.projects.some(p => p.id === store.currentProjectId)) {
        setSelectedProjectId(store.currentProjectId);
      } else {
        setSelectedProjectId(store.projects[0].id);
      }
    }
  }, [store.projects, projectId]);

  // Sync state whenever selected project changes
  useEffect(() => {
    if (!selectedProjectId) return;
    const project = store.projects.find(p => p.id === selectedProjectId);
    if (project) {
      const meta: any = project.metadata || {};
      setProdName(meta.name || project.name || 'PRODUÇÃO INDEPENDENTE');
      setDirector(meta.director || 'DIRETOR');
      setCamera(meta.camera || 'OPERADOR');
      setRoll(meta.roll || 'A01');
      setScene(meta.scene || '1');
      setTake(meta.take || '1');
      setLocation(meta.location || 'ESTÚDIO A');
      setNotes(meta.notes || '');
      setFps(meta.fps || '24');
      setSound(meta.sound || 'SYNC');
    }
  }, [selectedProjectId, store.projects]);

  // Auto-running Timecode (Time of Day with Frame Count)
  useEffect(() => {
    const updateTimecode = () => {
      const now = new Date();
      const hrs = String(now.getHours()).padStart(2, '0');
      const mins = String(now.getMinutes()).padStart(2, '0');
      const secs = String(now.getSeconds()).padStart(2, '0');
      
      // Calculate frames based on millisecond count and selected FPS
      const frameRate = parseInt(fps) || 24;
      const ms = now.getMilliseconds();
      const frame = String(Math.floor((ms / 1000) * frameRate)).padStart(2, '0');
      
      setTimecode(`${hrs}:${mins}:${secs}:${frame}`);
    };

    timecodeIntervalRef.current = window.setInterval(updateTimecode, 1000 / (parseInt(fps) || 24));
    
    return () => {
      if (timecodeIntervalRef.current) clearInterval(timecodeIntervalRef.current);
    };
  }, [fps]);

  // Stopwatch timer interval
  useEffect(() => {
    if (isTimerRunning) {
      timerIntervalRef.current = window.setInterval(() => {
        setTimerSeconds(s => s + 0.01); // increment by centiseconds (approx)
      }, 10);
    } else {
      if (timerIntervalRef.current) {
        clearInterval(timerIntervalRef.current);
        timerIntervalRef.current = null;
      }
    }

    return () => {
      if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
    };
  }, [isTimerRunning]);

  // Helper to format stopwatch timer
  const formatTimer = (totalSecs: number) => {
    const hrs = Math.floor(totalSecs / 3600);
    const mins = Math.floor((totalSecs % 3600) / 60);
    const secs = Math.floor(totalSecs % 60);
    const hundredths = Math.floor((totalSecs % 1) * 100);

    return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${String(hundredths).padStart(2, '0')}`;
  };

  // Professional acoustic CLAP and beep audio synthesizer (Web Audio API)
  const playClapSound = () => {
    if (isMuted) return;

    try {
      const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioContext) return;
      const ctx = new AudioContext();

      // 1. Synth Beep Tone (1000Hz sine wave, very short, perfect sync reference)
      const beepOsc = ctx.createOscillator();
      const beepGain = ctx.createGain();
      
      beepOsc.type = 'sine';
      beepOsc.frequency.setValueAtTime(1000, ctx.currentTime); // Standard 1kHz tone
      
      beepGain.gain.setValueAtTime(0.5, ctx.currentTime);
      beepGain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.08); // 80ms duration
      
      beepOsc.connect(beepGain);
      beepGain.connect(ctx.destination);
      
      beepOsc.start();
      beepOsc.stop(ctx.currentTime + 0.08);

      // 2. Acoustic Wood Clap Sound (Using white noise + bandpass filter + fast amplitude decay)
      const bufferSize = ctx.sampleRate * 0.2; // 200ms noise buffer
      const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const output = noiseBuffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        output[i] = Math.random() * 2 - 1;
      }

      const whiteNoise = ctx.createBufferSource();
      whiteNoise.buffer = noiseBuffer;

      // Filter to simulate hollow wood impact
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 800; // Wood clapper resonance is around 700-1000Hz
      filter.Q.value = 3;

      // High-frequency decay filter
      const filterDecay = ctx.createBiquadFilter();
      filterDecay.type = 'lowpass';
      filterDecay.frequency.setValueAtTime(3000, ctx.currentTime);
      filterDecay.frequency.exponentialRampToValueAtTime(150, ctx.currentTime + 0.12);

      const noiseGain = ctx.createGain();
      noiseGain.gain.setValueAtTime(0.8, ctx.currentTime);
      noiseGain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.15); // Fast decay

      whiteNoise.connect(filter);
      filter.connect(filterDecay);
      filterDecay.connect(noiseGain);
      noiseGain.connect(ctx.destination);

      whiteNoise.start();
      whiteNoise.stop(ctx.currentTime + 0.15);

    } catch (e) {
      console.warn('Web Audio API not supported or user interaction required', e);
    }
  };

  // Perform the physical clapper clap action
  const handleClapClick = () => {
    if (isClapped) return;
    
    // Trigger flash visual effect
    setShowFlash(true);
    setTimeout(() => setShowFlash(false), 80);

    // Trigger visual clap
    setIsClapped(true);
    playClapSound();
    
    // Automatically open clapper arm back up after a short moment
    setTimeout(() => {
      setIsClapped(false);
    }, 450);
  };

  // Save changes to Database/Store
  const handleSaveToDatabase = () => {
    if (!selectedProjectId) return;
    
    store.updateProjectMetadata(selectedProjectId, {
      name: prodName,
      director,
      camera,
      roll,
      scene,
      take,
      location,
      notes,
      fps,
      sound,
    });
  };

  // Auto-save changes on specific state mutations to ensure "tudo salvo na db"
  const handleFieldChange = (field: string, value: string) => {
    if (!selectedProjectId) return;

    // Local update
    if (field === 'prodName') setProdName(value);
    else if (field === 'director') setDirector(value);
    else if (field === 'camera') setCamera(value);
    else if (field === 'roll') setRoll(value);
    else if (field === 'scene') setScene(value);
    else if (field === 'take') setTake(value);
    else if (field === 'location') setLocation(value);
    else if (field === 'notes') setNotes(value);
    else if (field === 'fps') setFps(value);
    else if (field === 'sound') setSound(value);

    // Save/Sync directly to store which handles Supabase synchronization automatically!
    store.updateProjectMetadata(selectedProjectId, {
      [field === 'prodName' ? 'name' : field]: value
    });
  };

  // Increment and Decrement actions with automatic sync
  const adjustTake = (delta: number) => {
    const currentVal = parseInt(take) || 1;
    const newVal = Math.max(1, currentVal + delta).toString();
    setTake(newVal);
    handleFieldChange('take', newVal);
  };

  const adjustScene = (delta: number) => {
    const currentVal = parseInt(scene) || 1;
    const newVal = Math.max(1, currentVal + delta).toString();
    setScene(newVal);
    handleFieldChange('scene', newVal);
  };

  return (
    <div className="min-h-screen bg-zinc-950 text-slate-100 flex flex-col font-sans relative overflow-hidden select-none">
      
      {/* Visual Flash overlay for synchronization */}
      {showFlash && (
        <div className="absolute inset-0 bg-white z-50 pointer-events-none transition-opacity duration-75 opacity-100" />
      )}

      {/* Header bar */}
      <header className="px-4 py-3 bg-zinc-900 border-b border-zinc-800 flex items-center justify-between z-10">
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate('/')}
            className="h-8 text-zinc-400 hover:text-white hover:bg-zinc-800/50 flex gap-1.5 items-center text-xs"
          >
            <ArrowLeft size={16} />
            <span className="hidden sm:inline">Painel de Projetos</span>
          </Button>
          <div className="h-4 w-[1px] bg-zinc-800 hidden sm:block" />
          <div className="flex items-center gap-1.5 text-xs text-zinc-400">
            <Film size={14} className="text-primary animate-pulse" />
            <span className="font-semibold text-zinc-200">Modo Diretor</span>
            <span className="px-1.5 py-0.5 rounded bg-primary/10 text-primary font-bold text-[9px] uppercase tracking-wider">Claquete Digital</span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Mute button */}
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setIsMuted(!isMuted)}
            className={`h-8 w-8 p-0 ${isMuted ? 'text-rose-400 hover:text-rose-300' : 'text-zinc-400 hover:text-white'}`}
            title={isMuted ? 'Ativar Áudio de Sincronismo' : 'Mutar Áudio'}
          >
            {isMuted ? <VolumeX size={18} /> : <Volume2 size={18} />}
          </Button>

          {/* Project selector dropdown */}
          {store.projects.length > 0 && (
            <div className="relative flex items-center">
              <select
                value={selectedProjectId}
                onChange={(e) => setSelectedProjectId(e.target.value)}
                className="appearance-none bg-zinc-800 hover:bg-zinc-700/80 text-zinc-200 text-xs font-bold py-1.5 pl-3.5 pr-8 rounded-lg border border-zinc-700 focus:outline-none focus:ring-1 focus:ring-primary cursor-pointer transition-all"
                style={{ minWidth: '160px' }}
              >
                {store.projects.map(p => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>
              <ChevronDown size={14} className="absolute right-2.5 text-zinc-400 pointer-events-none" />
            </div>
          )}

          {store.projects.length > 0 && selectedProjectId && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => navigate(`/project/${selectedProjectId}`)}
              className="h-8 text-xs font-bold border-zinc-700 text-zinc-300 hover:text-white bg-zinc-800/40 hover:bg-zinc-800"
            >
              Abrir Planta
            </Button>
          )}
        </div>
      </header>

      {/* Main layout */}
      <main className="flex-1 flex flex-col items-center justify-center p-4 max-w-4xl mx-auto w-full gap-6 select-none z-10">
        
        {/* PHYSICAL CLAPPERBOARD COMPONENT */}
        <div 
          onClick={handleClapClick}
          className="w-full bg-black border border-zinc-800 rounded-2xl shadow-2xl shadow-black/90 overflow-hidden cursor-pointer active:scale-[0.99] transition-all group select-none max-w-2xl"
        >
          {/* Clapper Top Bars (Animated) */}
          <div className="bg-zinc-950 relative h-28 border-b border-zinc-800 flex flex-col justify-end overflow-hidden">
            
            {/* Clapper Hinge Base */}
            <div className="absolute left-6 top-1/2 -translate-y-1/2 w-6 h-12 bg-zinc-800 rounded z-30 border border-zinc-700" />

            {/* Static Bottom Diagonal Stripe Bar */}
            <div className="w-full h-12 bg-zinc-900 border-t border-zinc-800 flex items-center overflow-hidden relative select-none">
              <div 
                className="w-[120%] h-full flex flex-row shrink-0 gap-8 items-center"
                style={{ transform: 'translateX(-20px)' }}
              >
                {Array.from({ length: 15 }).map((_, i) => (
                  <div 
                    key={i} 
                    className="w-10 h-20 bg-white rotate-[30deg] shrink-0 border-r border-black" 
                    style={{ transform: 'skewX(-25deg)' }}
                  />
                ))}
              </div>
            </div>

            {/* Moving Top Arm Clapper Bar */}
            <div 
              className="absolute left-0 bottom-12 w-full h-12 bg-zinc-900 flex items-center overflow-hidden border-b border-zinc-800 origin-left transition-all duration-[75ms] ease-out z-20"
              style={{
                transform: isClapped ? 'rotate(0deg)' : 'rotate(-24deg)',
              }}
            >
              <div 
                className="w-[120%] h-full flex flex-row shrink-0 gap-8 items-center"
                style={{ transform: 'translateX(-20px)' }}
              >
                {Array.from({ length: 15 }).map((_, i) => (
                  <div 
                    key={i} 
                    className="w-10 h-20 bg-white rotate-[-30deg] shrink-0 border-r border-black" 
                    style={{ transform: 'skewX(25deg)' }}
                  />
                ))}
              </div>
            </div>

            {/* Click cue helper overlay */}
            <div className="absolute right-4 bottom-2 text-[9px] font-mono tracking-wider font-bold text-zinc-500 group-hover:text-primary transition-all select-none">
              TOQUE PARA BATER A CLAQUETE
            </div>
          </div>

          {/* Slate Dashboard Body */}
          <div className="p-4 sm:p-6 bg-[#0c0d0f] font-mono select-none">
            
            {/* Top row: Production Name */}
            <div className="border-b-2 border-zinc-800 pb-3 mb-4">
              <div className="text-[10px] text-zinc-500 font-bold tracking-wider uppercase mb-1 flex items-center gap-1.5">
                <Sparkles size={11} className="text-primary animate-pulse" /> Produção / Filme
              </div>
              <input
                type="text"
                value={prodName}
                onChange={(e) => handleFieldChange('prodName', e.target.value)}
                className="w-full bg-transparent border-b border-transparent hover:border-zinc-800 focus:border-primary font-bold text-lg sm:text-2xl tracking-tight text-white focus:outline-none pb-0.5"
                placeholder="NOME DA PRODUÇÃO"
              />
            </div>

            {/* Central grid for Roll, Scene, Take */}
            <div className="grid grid-cols-3 border-b-2 border-zinc-800 pb-4 mb-4 text-center divide-x-2 divide-zinc-800/80">
              
              {/* ROLL */}
              <div className="px-2 flex flex-col justify-between">
                <div className="text-[10px] text-zinc-500 font-bold tracking-wider uppercase mb-1">Rolo</div>
                <input
                  type="text"
                  value={roll}
                  onChange={(e) => handleFieldChange('roll', e.target.value)}
                  className="w-full bg-transparent font-bold text-xl sm:text-3xl text-white text-center focus:outline-none hover:bg-zinc-900/40 p-1 rounded border border-transparent focus:border-primary/50"
                  placeholder="A01"
                />
              </div>

              {/* SCENE with Quick Ajustments */}
              <div className="px-2 flex flex-col justify-between items-center">
                <div className="text-[10px] text-zinc-500 font-bold tracking-wider uppercase mb-1">Cena</div>
                <div className="flex items-center gap-1.5 w-full justify-center">
                  <button 
                    onClick={(e) => { e.stopPropagation(); adjustScene(-1); }}
                    className="w-6 h-6 rounded bg-zinc-900 border border-zinc-800 flex items-center justify-center hover:bg-zinc-800 hover:text-white text-zinc-400 active:scale-90 transition-all text-xs"
                    title="Cena Anterior"
                  >
                    <Minus size={12} />
                  </button>
                  <input
                    type="text"
                    value={scene}
                    onChange={(e) => handleFieldChange('scene', e.target.value)}
                    className="w-12 bg-transparent font-bold text-xl sm:text-3xl text-emerald-400 text-center focus:outline-none"
                    placeholder="1"
                  />
                  <button 
                    onClick={(e) => { e.stopPropagation(); adjustScene(1); }}
                    className="w-6 h-6 rounded bg-zinc-900 border border-zinc-800 flex items-center justify-center hover:bg-zinc-800 hover:text-white text-zinc-400 active:scale-90 transition-all text-xs"
                    title="Próxima Cena"
                  >
                    <Plus size={12} />
                  </button>
                </div>
              </div>

              {/* TAKE with Quick adjustments */}
              <div className="px-2 flex flex-col justify-between items-center">
                <div className="text-[10px] text-zinc-500 font-bold tracking-wider uppercase mb-1">Take</div>
                <div className="flex items-center gap-1.5 w-full justify-center">
                  <button 
                    onClick={(e) => { e.stopPropagation(); adjustTake(-1); }}
                    className="w-6 h-6 rounded bg-zinc-900 border border-zinc-800 flex items-center justify-center hover:bg-zinc-800 hover:text-white text-zinc-400 active:scale-90 transition-all text-xs"
                    title="Take Anterior"
                  >
                    <Minus size={12} />
                  </button>
                  <input
                    type="text"
                    value={take}
                    onChange={(e) => handleFieldChange('take', e.target.value)}
                    className="w-12 bg-transparent font-bold text-xl sm:text-3xl text-amber-400 text-center focus:outline-none"
                    placeholder="1"
                  />
                  <button 
                    onClick={(e) => { e.stopPropagation(); adjustTake(1); }}
                    className="w-6 h-6 rounded bg-zinc-900 border border-zinc-800 flex items-center justify-center hover:bg-zinc-800 hover:text-white text-zinc-400 active:scale-90 transition-all text-xs"
                    title="Próximo Take"
                  >
                    <Plus size={12} />
                  </button>
                </div>
              </div>

            </div>

            {/* Rows for Director & Camera */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 border-b-2 border-zinc-800 pb-4 mb-4">
              <div>
                <div className="text-[10px] text-zinc-500 font-bold tracking-wider uppercase mb-1">Diretor</div>
                <input
                  type="text"
                  value={director}
                  onChange={(e) => handleFieldChange('director', e.target.value)}
                  className="w-full bg-transparent hover:bg-zinc-900/40 p-1 rounded font-bold text-white text-sm focus:outline-none border border-transparent focus:border-primary/50"
                  placeholder="NOME DO DIRETOR"
                />
              </div>
              <div>
                <div className="text-[10px] text-zinc-500 font-bold tracking-wider uppercase mb-1">Câmera</div>
                <input
                  type="text"
                  value={camera}
                  onChange={(e) => handleFieldChange('camera', e.target.value)}
                  className="w-full bg-transparent hover:bg-zinc-900/40 p-1 rounded font-bold text-white text-sm focus:outline-none border border-transparent focus:border-primary/50"
                  placeholder="NOME DO OPERADOR"
                />
              </div>
            </div>

            {/* Bottom Row: FPS, Sound, Location */}
            <div className="grid grid-cols-3 text-center divide-x-2 divide-zinc-800/80">
              <div className="px-1">
                <div className="text-[10px] text-zinc-500 font-bold tracking-wider uppercase mb-1">FPS</div>
                <select
                  value={fps}
                  onChange={(e) => handleFieldChange('fps', e.target.value)}
                  className="bg-transparent font-bold text-sm text-zinc-200 focus:outline-none text-center cursor-pointer hover:text-white mx-auto block"
                >
                  <option value="24" className="bg-zinc-950">24 fps</option>
                  <option value="23.976" className="bg-zinc-950">23.976 fps</option>
                  <option value="25" className="bg-zinc-950">25 fps</option>
                  <option value="29.97" className="bg-zinc-950">29.97 fps</option>
                  <option value="30" className="bg-zinc-950">30 fps</option>
                  <option value="60" className="bg-zinc-950">60 fps</option>
                </select>
              </div>
              <div className="px-1">
                <div className="text-[10px] text-zinc-500 font-bold tracking-wider uppercase mb-1">Som</div>
                <select
                  value={sound}
                  onChange={(e) => handleFieldChange('sound', e.target.value)}
                  className="bg-transparent font-bold text-sm text-zinc-200 focus:outline-none text-center cursor-pointer hover:text-white mx-auto block"
                >
                  <option value="SYNC" className="bg-zinc-950">SYNC</option>
                  <option value="MOS" className="bg-zinc-950">M.O.S.</option>
                </select>
              </div>
              <div className="px-1">
                <div className="text-[10px] text-zinc-500 font-bold tracking-wider uppercase mb-1">Loc/Set</div>
                <input
                  type="text"
                  value={location}
                  onChange={(e) => handleFieldChange('location', e.target.value)}
                  className="w-full bg-transparent text-center font-bold text-sm text-zinc-200 focus:outline-none hover:text-white"
                  placeholder="Loc"
                />
              </div>
            </div>

          </div>
        </div>

        {/* METADATA TIMECODE SLATE CONTROLLER */}
        <div className="w-full grid grid-cols-1 md:grid-cols-2 gap-4 max-w-2xl select-none">
          
          {/* Running Timecode (Time of Day) */}
          <div className="bg-zinc-900/60 border border-zinc-800/80 rounded-xl p-4 flex flex-col items-center justify-center">
            <div className="text-[10px] font-bold text-zinc-500 uppercase font-mono tracking-wider mb-2 flex items-center gap-1">
              <Clock size={12} className="text-primary animate-pulse" /> TIMECODE (TOD)
            </div>
            <div className="text-3xl font-extrabold font-mono tracking-wider text-rose-500 tabular-nums">
              {timecode}
            </div>
            <div className="text-[10px] text-zinc-500 mt-1.5 font-mono">
              Frequência de Quadro: {fps} FPS
            </div>
          </div>

          {/* Stopwatch / Take Length Timer */}
          <div className="bg-zinc-900/60 border border-zinc-800/80 rounded-xl p-4 flex flex-col items-center justify-center">
            <div className="text-[10px] font-bold text-zinc-500 uppercase font-mono tracking-wider mb-2 flex items-center gap-1">
              <Tv size={12} className="text-emerald-500" /> CRONÔMETRO DE GRAVAÇÃO
            </div>
            <div className="text-3xl font-extrabold font-mono tracking-wider text-emerald-400 tabular-nums">
              {formatTimer(timerSeconds)}
            </div>
            
            <div className="flex gap-2 mt-2">
              <button
                onClick={() => setIsTimerRunning(!isTimerRunning)}
                className={`flex items-center gap-1 px-3 py-1 text-xs font-bold rounded-md border transition-all ${
                  isTimerRunning 
                    ? 'bg-rose-950/40 border-rose-800 text-rose-400 hover:bg-rose-900/50' 
                    : 'bg-emerald-950/40 border-emerald-800 text-emerald-400 hover:bg-emerald-900/50'
                }`}
              >
                {isTimerRunning ? <Pause size={12} /> : <Play size={12} />}
                {isTimerRunning ? 'Pausar' : 'Gravar'}
              </button>
              <button
                onClick={() => { setIsTimerRunning(false); setTimerSeconds(0); }}
                className="flex items-center gap-1 px-3 py-1 text-xs font-bold rounded-md bg-zinc-800/60 border border-zinc-700 text-zinc-300 hover:text-white hover:bg-zinc-700/60"
              >
                <RotateCcw size={12} />
                Zerar
              </button>
            </div>
          </div>

        </div>

        {/* Detailed Notes Field */}
        <div className="w-full bg-zinc-900/30 border border-zinc-800/60 rounded-xl p-4 max-w-2xl select-none">
          <div className="text-[10px] font-bold text-zinc-500 uppercase font-mono tracking-wider mb-2">
            Notas de Produção / Diário de Câmera (Persistido)
          </div>
          <textarea
            value={notes}
            onChange={(e) => handleFieldChange('notes', e.target.value)}
            rows={2}
            className="w-full bg-zinc-950/80 border border-zinc-800 rounded-lg p-2.5 text-xs text-zinc-300 placeholder-zinc-600 focus:outline-none focus:ring-1 focus:ring-primary/40 focus:border-primary/40 font-mono resize-none"
            placeholder="Ex: Lente 50mm, f/2.8, câmera no trilho A. Take excelente, ator se moveu na marca B."
          />
        </div>

      </main>

      <footer className="py-4 border-t border-zinc-900 mt-auto text-center text-zinc-600 text-[10px] font-mono select-none">
        CLAQUETE ELETRÔNICA DIGITAL PROFISSIONAL • CINEPLAN DIRECTOR SYSTEM
      </footer>
    </div>
  );
}
