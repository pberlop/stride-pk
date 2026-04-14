import { useState, useEffect, useMemo, useRef } from 'react';
import { 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  Legend, 
  ResponsiveContainer,
  ReferenceLine
} from 'recharts';
import { 
  Play, 
  Pause, 
  RotateCcw, 
  FlaskConical, 
  Gauge, 
  Microscope,
  Settings2,
  Info
} from 'lucide-react';
import { 
  calculateConcentration, 
  DURVALUMAB_PARAMS, 
  TREMELIMUMAB_PARAMS
} from './utils/PKCalculator';
import type { Dose } from './utils/PKCalculator';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const CYCLE_DAYS = 28;

export default function App() {
  // User adjustable parameters
  const [transplantDay, setTransplantDay] = useState(200);
  
  // Dynamic dose logic: max cycles depends on transplant date
  const maxAvailableCycles = Math.floor(transplantDay / CYCLE_DAYS) + 1;
  const [durvalumabStopCycle, setDurvalumabStopCycle] = useState(6);

  // Sync stop cycle when transplant day changes
  useEffect(() => {
    if (durvalumabStopCycle > maxAvailableCycles) {
      setDurvalumabStopCycle(maxAvailableCycles);
    }
  }, [maxAvailableCycles, durvalumabStopCycle]);
  
  // Simulation state
  const [isSimulating, setIsSimulating] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const animationRef = useRef<number | null>(null);

  // Constants
  const maxTime = Math.max(transplantDay + 30, currentTime + 10);

  const durvalumabDoses = useMemo(() => {
    const doses: Dose[] = [];
    // Only add doses that occur BEFORE the transplant day
    for (let i = 0; i < durvalumabStopCycle; i++) {
      const doseTime = i * CYCLE_DAYS;
      if (doseTime < transplantDay) {
        doses.push({ time: doseTime, amount: 1500 });
      }
    }
    return doses;
  }, [durvalumabStopCycle, transplantDay]);

  const tremelimumabDoses: Dose[] = [{ time: 0, amount: 300 }];

  // Generate data
  const fullData = useMemo(() => {
    const data = [];
    for (let t = 0; t <= maxTime; t += 1) {
      data.push({
        time: t,
        durva: calculateConcentration(t, durvalumabDoses, DURVALUMAB_PARAMS),
        treme: calculateConcentration(t, tremelimumabDoses, TREMELIMUMAB_PARAMS),
      });
    }
    return data;
  }, [durvalumabDoses, tremelimumabDoses, maxTime]);

  // Data filtered for animation
  const animatedData = useMemo(() => {
    return fullData.filter(d => d.time <= currentTime);
  }, [fullData, currentTime]);

  // Final values at transplant
  const finalDurva = useMemo(() => calculateConcentration(transplantDay, durvalumabDoses, DURVALUMAB_PARAMS).toFixed(2), [transplantDay, durvalumabDoses]);
  const finalTreme = useMemo(() => calculateConcentration(transplantDay, tremelimumabDoses, TREMELIMUMAB_PARAMS).toFixed(2), [transplantDay, tremelimumabDoses]);

  // Animation logic
  useEffect(() => {
    if (isSimulating) {
      const step = () => {
        setCurrentTime(prev => {
          if (prev >= transplantDay) {
            setIsSimulating(false);
            return transplantDay;
          }
          return prev + 1;
        });
        animationRef.current = requestAnimationFrame(step);
      };
      animationRef.current = requestAnimationFrame(step);
    } else if (animationRef.current) {
      cancelAnimationFrame(animationRef.current);
    }
    return () => {
      if (animationRef.current) cancelAnimationFrame(animationRef.current);
    };
  }, [isSimulating, transplantDay]);

  const handleReset = () => {
    setIsSimulating(false);
    setCurrentTime(0);
  };

  const isCompleted = currentTime >= transplantDay;

  return (
    <div className="min-h-screen bg-[#050507] text-slate-200 p-4 md:p-8 font-sans">
      <div className="max-w-5xl mx-auto space-y-6">
        
        {/* Header Section */}
        <header className="flex flex-col md:flex-row items-center justify-between p-6 glass-panel border-white/5 bg-[#0f0f13] shadow-2xl relative">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-tr from-durva to-blue-600 flex items-center justify-center">
              <Microscope className="w-6 h-6 text-black" />
            </div>
            <div>
              <h1 className="text-2xl font-black text-white tracking-tight">
                Simulador PK <span className="text-durva">STRIDE</span>
              </h1>
              <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">
                Concentración Plasmática Pre-Trasplante
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4 mt-4 md:mt-0">
            <button
              onClick={() => setIsSimulating(!isSimulating)}
              disabled={isCompleted && !isSimulating}
              className={cn(
                "group flex items-center gap-3 px-8 py-3 rounded-xl font-black text-sm uppercase tracking-wider transition-all shadow-lg active:scale-95 disabled:opacity-50",
                isSimulating 
                  ? "bg-amber-500 text-black hover:bg-amber-400" 
                  : isCompleted 
                    ? "bg-slate-700 text-slate-400 cursor-not-allowed"
                    : "bg-gradient-to-r from-durva to-blue-500 text-black shadow-durva/20"
              )}
            >
              {isSimulating ? <Pause className="w-5 h-5 fill-current" /> : <Play className="w-5 h-5 fill-current" />}
              <span>{isSimulating ? "Pausar" : currentTime === 0 ? "Empezar" : isCompleted ? "Fin" : "Seguir"}</span>
            </button>
            
            <button
              onClick={handleReset}
              className="p-3 rounded-xl bg-white/5 hover:bg-white/10 text-slate-400 border border-white/5 transition-transform active:rotate-180"
              title="Reiniciar"
            >
              <RotateCcw className="w-6 h-6" />
            </button>
          </div>
        </header>

        {/* Main Chart Section */}

        {/* Concentration Summary Text Above Chart */}
        <div className="glass-panel py-4 px-6 border-white/5 bg-gradient-to-r from-durva/10 to-treme/10 flex flex-wrap items-center justify-center gap-6 text-center shadow-inner">
           <div className="flex items-center gap-2">
              <span className="text-[10px] font-black uppercase text-slate-500 tracking-tighter">Conc. Final Treme:</span>
              <span className="text-lg font-black text-treme">{finalTreme} <span className="text-[10px] font-normal">μg/mL</span></span>
           </div>
           <div className="w-[1px] h-4 bg-white/10 hidden md:block" />
           <div className="flex items-center gap-2">
              <span className="text-[10px] font-black uppercase text-slate-500 tracking-tighter">Conc. Final Durva:</span>
              <span className="text-lg font-black text-durva">{finalDurva} <span className="text-[10px] font-normal">μg/mL</span></span>
           </div>
           <div className="w-full md:w-auto md:ml-auto flex items-center gap-2 justify-center">
              <Info className="w-3 h-3 text-slate-500" />
              <span className="text-[10px] font-bold text-slate-500 uppercase">Valores calculados para el día {transplantDay}</span>
           </div>
        </div>

        {/* Main Chart Section */}
        <div className="glass-panel p-6 border-white/5 bg-[#0e0e11] overflow-hidden">
          <div className="mb-6 flex items-center justify-between">
            <h2 className="text-xs font-black uppercase tracking-[0.2em] text-slate-500 flex items-center gap-2">
              <FlaskConical className="w-4 h-4 text-durva" /> Evolución de Niveles Séricos
            </h2>
            {isSimulating && (
              <div className="flex items-center gap-2 px-3 py-1 bg-durva/10 border border-durva/20 rounded-full animate-pulse">
                <div className="w-1.5 h-1.5 rounded-full bg-durva" />
                <span className="text-[10px] font-bold text-durva uppercase">Simulando...</span>
              </div>
            )}
          </div>
          
          <div style={{ width: '100%', height: '500px', position: 'relative' }}>
            <ResponsiveContainer width="99.9%" height="99.9%">
              <LineChart data={animatedData} margin={{ top: 20, right: 30, left: 10, bottom: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1f1f23" vertical={false} />
                <XAxis 
                   dataKey="time" 
                   stroke="#334155" 
                   fontSize={10} 
                   tickLine={false} 
                   axisLine={false}
                   label={{ value: 'Tiempo (Días)', position: 'insideBottom', offset: -10, fill: '#475569', fontSize: 10, fontWeight: 'bold' }}
                   domain={[0, Math.max(30, currentTime)]}
                   type="number"
                   tickCount={10}
                />
                <YAxis 
                  stroke="#334155" 
                  fontSize={10} 
                  tickLine={false} 
                  axisLine={false}
                  label={{ value: 'Concentración (μg/mL)', angle: -90, position: 'insideLeft', fill: '#475569', fontSize: 10, fontWeight: 'bold' }}
                  domain={[0, 600]}
                />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#101014', border: '1px solid #ffffff10', borderRadius: '12px' }}
                  itemStyle={{ fontSize: '12px' }}
                />
                <Legend verticalAlign="top" height={40} iconType="circle" />
                <ReferenceLine 
                  x={transplantDay} 
                  stroke="#ef4444" 
                  strokeDasharray="5 5" 
                  strokeWidth={2}
                  label={{ value: 'TRASPLANTE', position: 'top', fill: '#ef4444', fontSize: 10, fontWeight: 'black' }} 
                />
                <Line 
                  type="monotone" 
                  dataKey="durva" 
                  name="Durvalumab (1500mg)" 
                  stroke="#00e5ff" 
                  strokeWidth={4} 
                  dot={false} 
                  isAnimationActive={false} 
                />
                <Line 
                  type="monotone" 
                  dataKey="treme" 
                  name="Tremelimumab (300mg)" 
                  stroke="#ff00ff" 
                  strokeWidth={4} 
                  dot={false} 
                  isAnimationActive={false} 
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Controls Section */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="glass-panel p-8 bg-[#0f0f13] space-y-8">
            <h3 className="text-xs font-black uppercase tracking-widest text-slate-500 flex items-center gap-2">
              <Settings2 className="w-4 h-4 text-durva" /> Configuración de Seguridad
            </h3>
            
            <div className="space-y-10">
              <ControlGroup 
                label="Inicio del Trasplante:" 
                value={transplantDay} 
                min={30} max={1000} 
                onChange={setTransplantDay} 
                disabled={isSimulating}
                color="accent-blue-500"
                unit="Día"
              />
              <ControlGroup 
                label="Ciclos de Durvalumab:" 
                value={durvalumabStopCycle} 
                min={1} max={maxAvailableCycles} 
                onChange={setDurvalumabStopCycle} 
                disabled={isSimulating}
                color="accent-durva"
                unit="Ciclos"
              />
            </div>
            <p className="text-[10px] text-slate-600 italic">
              * El número de ciclos de Durvalumab está limitado por el tiempo hasta el trasplante (Q4W).
            </p>
          </div>

          <div className="glass-panel p-8 bg-[#0f0f13] flex flex-col justify-center gap-4">
             <div className="flex items-center gap-2 p-4 rounded-xl bg-white/5 border border-white/5">
                <Gauge className="w-5 h-5 text-durva" />
                <p className="text-xs text-slate-400 leading-relaxed font-medium">
                  Modelo de <span className="text-white font-bold">2 compartimentos</span> sincronizado con el cronograma quirúrgico.
                </p>
             </div>
             <div className="flex items-center gap-2 p-4 rounded-xl bg-white/5 border border-white/5">
                <FlaskConical className="w-5 h-5 text-treme" />
                <p className="text-xs text-slate-400 leading-relaxed font-medium">
                  Concentraciones finales calculadas para asegurar el <span className="text-white font-bold">periodo de lavado</span> necesario.
                </p>
             </div>
          </div>
        </div>

      </div>
    </div>
  );
}

function ControlGroup({ label, value, min, max, onChange, disabled, color, unit }: any) {
  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center mb-1">
        <label className="text-xs font-bold uppercase tracking-widest text-slate-400">{label}</label>
        <span className={cn("text-xl font-black", color.replace('accent-', 'text-'))}>{value} <span className="text-[10px] text-slate-600 ml-1">{unit}</span></span>
      </div>
      <input 
        type="range" min={min} max={max} value={value} 
        onChange={(e) => onChange(parseInt(e.target.value))}
        disabled={disabled}
        className={cn("w-full h-1.5 bg-white/5 rounded-lg appearance-none cursor-pointer", color)}
      />
    </div>
  );
}
