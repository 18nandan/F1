/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  LayoutDashboard, 
  Settings, 
  Users, 
  Trophy, 
  LineChart, 
  Gauge, 
  Cpu, 
  Wind, 
  Fuel, 
  Thermometer,
  ArrowRight,
  TrendingDown,
  Activity,
  Layers,
  HelpCircle,
  LogOut,
  ChevronRight,
  Search,
  Bell,
  Menu
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { io } from 'socket.io-client';

// ... (existing imports continue)
import { 
  LineChart as ReLineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  AreaChart,
  Area
} from 'recharts';
import { cn } from './lib/utils';

// --- Static Data Definitions ---

const CONSTRUCTORS = [
  { 
    id: '01', 
    name: 'RED BULL RACING', 
    location: 'MILTON KEYNES, UK', 
    wins: 12, 
    podiums: 24,
    color: '#a5e7ff',
    icon: <Cpu className="w-10 h-10" />
  },
  { 
    id: '02', 
    name: 'MCLAREN F1', 
    location: 'WOKING, UK', 
    wins: 5, 
    podiums: 18,
    color: '#4ff5e0',
    icon: <TrendingDown className="w-10 h-10 rotate-180" />
  },
  { 
    id: '03', 
    name: 'FERRARI', 
    location: 'MARANELLO, ITALY', 
    wins: 3, 
    podiums: 11,
    color: '#ffb4a8',
    icon: <Trophy className="w-10 h-10" />
  },
  { 
    id: '04', 
    name: 'MERCEDES-AMG', 
    location: 'BRACKLEY, UK', 
    wins: 3, 
    podiums: 9,
    color: '#ffffff',
    icon: <Settings className="w-10 h-10" />
  },
];

// --- Custom Components ---

const SectorAnalysis = ({ data }: { data: { s1: string, s2: string, s3: string } }) => {
  return (
    <div className="relative flex-1 flex items-center justify-center min-h-[300px]">
      <svg className="w-full h-full max-w-[360px]" viewBox="0 0 400 300">
        {/* Sector 1: Yellow */}
        <path 
          d="M 50 150 Q 50 50 150 50" 
          fill="none" 
          stroke="#FFD700" 
          strokeLinecap="round" 
          strokeWidth="8"
          className="opacity-80 shadow-[0_0_10px_#FFD700]"
        />
        <text className="font-mono text-[10px]" fill="#FFD700" x="60" y="80">S1: {data.s1}s</text>
        
        {/* Sector 2: Purple (Fastest) */}
        <path 
          d="M 150 50 L 250 50 Q 350 50 350 150" 
          fill="none" 
          stroke="#D81B60" 
          strokeLinecap="round" 
          strokeWidth="8"
          className="opacity-80"
        />
        <text className="font-mono text-[10px]" fill="#D81B60" x="210" y="40">S2: {data.s2}s</text>
        
        {/* Sector 3: Green */}
        <path 
          d="M 350 150 L 350 200 Q 350 250 250 250 L 100 250 Q 50 250 50 150" 
          fill="none" 
          stroke="#4FF5E0" 
          strokeLinecap="round" 
          strokeWidth="8"
          className="opacity-80"
        />
        <text className="font-mono text-[10px]" fill="#4FF5E0" x="200" y="240">S3: {data.s3}s</text>

        {/* Animation Markers */}
        <motion.circle 
          animate={{ opacity: [0.3, 1, 0.3] }}
          transition={{ duration: 2, repeat: Infinity }}
          cx="200" cy="50" fill="#a5e7ff" r="5" 
        />
        <motion.circle 
          animate={{ opacity: [0.3, 1, 0.3] }}
          transition={{ duration: 2, repeat: Infinity, delay: 0.5 }}
          cx="350" cy="180" fill="#ffb4a8" r="5" 
        />
      </svg>
      
      <div className="absolute bottom-4 left-4 flex flex-col gap-2">
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-[#D81B60]"></span>
          <span className="font-mono text-[10px] text-on-surface-variant uppercase">S2 OVERALL_FASTEST</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-[#4FF5E0]"></span>
          <span className="font-mono text-[10px] text-on-surface-variant uppercase">S3 PERSONAL_BEST</span>
        </div>
      </div>
    </div>
  );
};

const RevCounter = ({ progress, color }: { progress: number, color: string }) => {
  const segments = [1, 2, 3, 4, 5, 6, 7, 8];
  const activeCount = Math.floor(segments.length * progress);
  
  return (
    <div className="flex gap-1 h-2 w-full">
      {segments.map((s, i) => (
        <div 
          key={i} 
          className={cn(
            "flex-1 transition-all duration-500", 
            i < activeCount ? `bg-[${color}] shadow-[0_0_8px_${color}]` : "bg-white/10"
          )}
          style={{ backgroundColor: i < activeCount ? color : undefined }}
        />
      ))}
    </div>
  );
};

// --- Main Application ---

const socket = io();

export default function App() {
  const [activeNav, setActiveNav] = useState('dashboard');
  const [isLive, setIsLive] = useState(true);
  
  const [standings, setStandings] = useState([
    { rank: '01', name: 'M. VERSTAPPEN', pts: '454', team: 'RED BULL' },
    { rank: '02', name: 'L. NORRIS', pts: '331', team: 'MCLAREN' },
    { rank: '03', name: 'C. LECLERC', pts: '307', team: 'FERRARI' },
    { rank: '04', name: 'O. PIASTRI', pts: '262', team: 'MCLAREN' },
    { rank: '05', name: 'C. SAINZ', pts: '244', team: 'FERRARI' },
  ]);

  const [deltaData, setDeltaData] = useState([
    { name: 'START', ver: 0, nor: 0 },
    { name: 'S1', ver: 0.1, nor: -0.05 },
    { name: 'S2', ver: -0.05, nor: 0.15 },
    { name: 'S3', ver: 0.2, nor: -0.1 },
    { name: 'FINISH', ver: 0.05, nor: 0.05 },
  ]);

  const [telemetry, setTelemetry] = useState({
    tires: { FL: 104, FR: 102, RL: 98, RR: 96 },
    brakes: { front: 842, rear: 620 },
    ers: 70,
    fuel: { flow: '98.4', remaining: '12.4' },
    sectors: { s1: '28.452', s2: '32.108', s3: '24.891' }
  });

  useEffect(() => {
    socket.on('telemetry_update', (data) => {
      setTelemetry(data);
    });

    socket.on('standings_update', (data) => {
      setStandings(data);
    });

    socket.on('delta_update', (data) => {
      setDeltaData(data);
    });

    return () => {
      socket.off('telemetry_update');
      socket.off('standings_update');
      socket.off('delta_update');
    };
  }, []);

  return (
    <div className="min-h-screen pb-24 md:pb-0">
      {/* Top Navigation */}
      <header className="fixed top-0 left-0 w-full z-50 h-16 glass-card border-b border-white/5 flex items-center justify-between px-6 md:px-12">
        <div className="flex items-center gap-4">
          <Menu className="w-6 h-6 text-primary md:hidden" />
          <h1 className="font-display text-2xl tracking-tighter text-primary">F1 COMMAND CENTER</h1>
        </div>
        
        <nav className="hidden md:flex items-center gap-8">
          {['STANDINGS', 'TEAMS', 'HISTORY', 'LIVE'].map((item) => (
            <a key={item} href="#" className="font-mono text-xs font-bold text-on-surface-variant hover:text-white transition-colors tracking-widest uppercase">
              {item}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-4">
          <div className="hidden sm:flex items-center gap-2 px-4 py-1.5 glass-card rounded-full border-white/10">
            <Search className="w-4 h-4 text-on-surface-variant" />
            <input 
              type="text" 
              placeholder="SEARCH_COMMANDS" 
              className="bg-transparent border-none focus:ring-0 font-mono text-[10px] w-32 placeholder:text-on-surface-variant/50"
            />
          </div>
          <button className="p-2 hover:bg-white/5 rounded-full text-on-surface-variant transition-all hover:text-white">
            <Settings className="w-5 h-5" />
          </button>
          <div className="w-8 h-8 rounded-full border border-primary/20 p-0.5">
            <img 
              src="https://images.unsplash.com/photo-1531427186611-ecfd6d936c79?w=400&h=400&fit=crop" 
              alt="Profile" 
              className="w-full h-full rounded-full object-cover"
            />
          </div>
        </div>
      </header>

      {/* Side Navigation (Desktop) */}
      <aside className="fixed left-0 top-16 h-[calc(100vh-64px)] hidden md:flex flex-col w-64 glass-card border-r border-white/5 z-40">
        <div className="p-6 border-b border-white/5 flex items-center gap-4">
          <div className="w-10 h-10 bg-primary/10 border border-primary/20 rounded flex items-center justify-center">
            <Activity className="w-5 h-5 text-primary" />
          </div>
          <div>
            <div className="font-mono text-xs font-bold text-primary">STRATEGIST_01</div>
            <div className="font-mono text-[9px] text-on-surface-variant uppercase tracking-tighter">VIRTUAL GARAGE</div>
          </div>
        </div>

        <nav className="flex-1 py-6 space-y-1">
          {[
            { id: 'dashboard', label: 'DASHBOARD', icon: <LayoutDashboard className="w-5 h-5" /> },
            { id: 'telemetry', label: 'TELEMETRY', icon: <Activity className="w-5 h-5" /> },
            { id: 'circuits', label: 'CIRCUITS', icon: <Layers className="w-5 h-5" /> },
            { id: 'strategy', label: 'STRATEGY', icon: <TrendingDown className="w-5 h-5 rotate-180" /> },
            { id: 'pit_wall', label: 'PIT_WALL', icon: <Cpu className="w-5 h-5" /> },
          ].map((item) => (
            <button
              key={item.id}
              onClick={() => setActiveNav(item.id)}
              className={cn(
                "w-full px-6 py-3.5 flex items-center gap-4 transition-all border-l-4",
                activeNav === item.id 
                  ? "bg-primary/5 border-primary text-primary" 
                  : "border-transparent text-on-surface-variant hover:bg-white/[0.02] hover:text-white"
              )}
            >
              {item.icon}
              <span className="font-mono text-xs font-bold tracking-widest uppercase">{item.label}</span>
            </button>
          ))}
        </nav>

        <div className="p-6 border-t border-white/5 space-y-4">
          <button className="w-full bg-primary text-on-primary font-mono text-[10px] font-bold py-3 uppercase tracking-widest hover:brightness-110 active:scale-95 transition-all">
            JOIN_RACE_LOBBY
          </button>
          <div className="flex flex-col gap-2">
            <button className="flex items-center gap-3 text-on-surface-variant hover:text-white transition-all text-[10px] font-mono tracking-widest">
              <HelpCircle className="w-4 h-4" /> HELP
            </button>
            <button className="flex items-center gap-3 text-on-surface-variant hover:text-white transition-all text-[10px] font-mono tracking-widest">
              <LogOut className="w-4 h-4" /> LOGOUT
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="md:ml-64 pt-16 min-h-screen bg-surface">
        {/* Dynamic Standing Ticker */}
        <div className="bg-surface-container/50 border-b border-white/5 py-2.5 overflow-hidden">
          <div className="flex whitespace-nowrap animate-marquee">
            {[...standings, ...standings].map((s, i) => (
              <div key={i} className="inline-flex items-center gap-4 mx-8">
                <span className="font-mono text-[10px] text-primary">{s.rank}</span>
                <span className="w-0.5 h-3 bg-primary/40"></span>
                <span className="font-mono text-xs font-bold tracking-widest">{s.name}</span>
                <span className="font-mono text-[10px] text-on-surface-variant">{s.pts} PTS</span>
              </div>
            ))}
          </div>
        </div>

        {/* Hero Section */}
        <section className="relative h-[600px] flex flex-col justify-center px-8 md:px-16 overflow-hidden">
          <div className="absolute inset-0">
            <img 
              src="https://lh3.googleusercontent.com/aida-public/AB6AXuAbnp7WD2rb38GzXopWdzhwekaZ9-YsTgHJy6AzJJ08tJuI8BAm8SNiRhXeT-_-NNxpmSwgC_VosQNR0W0guDxXTKfVCZNdDEzIIghU_tpZT4UastYY_6M-xyabP5HAY8bWMSf6EIoAo7o14NQ-P_rFxzHusls3ofZCidp_TYOb5eUAoMghJVnz5AsJG2Da-c6FsuHTYLXPMiX05QhLOk9PEAtqChLg-ezK48-AaJ4xhNU-yfNO9IN8nmp_aH8M_S7fcclapeo3"
              className="w-full h-full object-cover opacity-60 grayscale hover:grayscale-0 transition-all duration-1000"
              alt="F1 Car"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-surface via-surface/40 to-transparent"></div>
            <div className="absolute inset-0 bg-gradient-to-t from-surface to-transparent"></div>
          </div>

          <motion.div 
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            className="relative z-10 space-y-6"
          >
            <div className="inline-flex items-center gap-3 px-3 py-1 bg-secondary/10 border border-secondary/20 rounded">
              <span className="w-2 h-2 rounded-full bg-secondary animate-pulse shadow-[0_0_8px_#ffb4a8]"></span>
              <span className="font-mono text-[10px] font-bold text-secondary tracking-widest">LIVE: QATAR GRAND PRIX</span>
            </div>
            <h2 className="font-display text-4xl md:text-7xl leading-[0.9] uppercase">
              UNLEASH<br/>THE POWER
            </h2>
            <p className="max-w-md font-sans text-on-surface-variant text-lg">
              Advanced real-time telemetry, strategic simulations, and engineering insights at the absolute pinnacle of motorsport.
            </p>
            <div className="flex gap-4 pt-4">
              <button className="bg-primary text-on-primary px-8 py-4 font-mono text-xs font-bold tracking-[0.2em] hover:bg-white hover:text-black transition-all group">
                ENTER_COCKPIT <ArrowRight className="w-4 h-4 inline ml-2 group-hover:translate-x-1 transition-transform" />
              </button>
              <button className="border-2 border-primary/40 text-primary px-8 py-4 font-mono text-xs font-bold tracking-[0.2em] hover:bg-primary/5 transition-all text-center">
                RACE_ARCHIVE
              </button>
            </div>
          </motion.div>
        </section>

        {/* Constructors Grid */}
        <section className="py-20 px-8 md:px-16">
          <div className="flex justify-between items-end mb-12">
            <div>
              <span className="font-mono text-[10px] text-primary mb-2 block tracking-widest">CHAMPIONSHIP_DATA_V2</span>
              <h3 className="font-display text-4xl uppercase">CONSTRUCTORS</h3>
            </div>
            <button className="font-mono text-xs font-bold text-primary border-b border-primary/30 pb-1 hover:border-primary transition-all">
              VIEW_ALL_TEAMS <ArrowRight className="w-3 h-3 inline ml-1" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {CONSTRUCTORS.map((team) => (
              <motion.div 
                whileHover={{ y: -5 }}
                key={team.id} 
                className="glass-card p-6 flex flex-col group h-full relative overflow-hidden"
              >
                <div className="flex justify-between items-start mb-8">
                  <span className="font-display text-5xl text-white/5 group-hover:text-white/10 transition-colors">{team.id}</span>
                  <div className="p-3 bg-white/5 group-hover:bg-primary/10 rounded transition-colors" style={{ color: team.color }}>
                    {team.icon}
                  </div>
                </div>
                
                <h4 className="font-display text-xl mb-1 group-hover:text-primary transition-colors">{team.name}</h4>
                <p className="font-mono text-[10px] text-on-surface-variant mb-6">{team.location}</p>
                
                <div className="space-y-3 mt-auto">
                  <div className="flex justify-between items-center border-t border-white/5 pt-3">
                    <span className="font-mono text-[9px] font-bold text-on-surface-variant uppercase">WINS</span>
                    <span className="font-mono text-sm font-bold text-primary">{team.wins}</span>
                  </div>
                  <div className="flex justify-between items-center border-t border-white/5 pt-3">
                    <span className="font-mono text-[9px] font-bold text-on-surface-variant uppercase">PODIUMS</span>
                    <span className="font-mono text-sm font-bold text-primary">{team.podiums}</span>
                  </div>
                  <button className="w-full mt-4 py-2 bg-white/5 hover:bg-primary hover:text-black font-mono text-[9px] font-bold tracking-widest uppercase transition-all">
                    ENTER_GARAGE
                  </button>
                </div>
              </motion.div>
            ))}
          </div>
        </section>

        {/* Telemetry Dashboard */}
        <section className="py-20 px-8 md:px-16 bg-white/[0.02] border-y border-white/5">
          <div className="mb-12">
            <span className="font-mono text-tertiary text-[10px] font-bold tracking-[0.3em] mb-2 block uppercase">LIVE_TELEMETRY_ENGINEERING_v4.2</span>
            <h3 className="font-display text-4xl uppercase">CRITICAL SYSTEM DATA</h3>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Sector Control */}
            <div className="lg:col-span-5 glass-card p-6 flex flex-col">
              <div className="flex justify-between items-center mb-10">
                <h4 className="font-mono text-[11px] font-bold text-primary uppercase">SECTOR_ANALYSIS_MOD</h4>
                <div className="px-2 py-0.5 bg-primary/10 border border-primary/20 rounded font-mono text-[8px] text-primary">QATAR_GP_L24</div>
              </div>
              <SectorAnalysis data={telemetry.sectors} />
            </div>

            {/* Performance Chart */}
            <div className="lg:col-span-7 glass-card p-6 flex flex-col">
              <div className="flex justify-between items-center mb-10">
                <h4 className="font-mono text-[11px] font-bold text-primary uppercase">PERFORMANCE DELTA</h4>
                <div className="flex gap-4">
                  <div className="flex items-center gap-2">
                    <span className="w-3 h-0.5 bg-primary"></span>
                    <span className="font-mono text-[9px] text-on-surface-variant">VER_01</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="w-3 h-0.5 bg-tertiary"></span>
                    <span className="font-mono text-[9px] text-on-surface-variant">NOR_04</span>
                  </div>
                </div>
              </div>
              
              <div className="h-[300px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={deltaData}>
                    <defs>
                      <linearGradient id="colorVer" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#a5e7ff" stopOpacity={0.1}/>
                        <stop offset="95%" stopColor="#a5e7ff" stopOpacity={0}/>
                      </linearGradient>
                      <linearGradient id="colorNor" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#4ff5e0" stopOpacity={0.1}/>
                        <stop offset="95%" stopColor="#4ff5e0" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
                    <XAxis 
                      dataKey="name" 
                      stroke="rgba(255,255,255,0.3)" 
                      fontSize={10} 
                      fontFamily="Space Mono" 
                      axisLine={false} 
                      tickLine={false}
                    />
                    <YAxis 
                      stroke="rgba(255,255,255,0.3)" 
                      fontSize={10} 
                      fontFamily="Space Mono" 
                      axisLine={false} 
                      tickLine={false}
                      domain={[-0.2, 0.2]}
                    />
                    <Tooltip 
                      contentStyle={{ backgroundColor: '#131313', border: '1px solid rgba(255,255,255,0.1)', fontFamily: 'Space Mono', fontSize: '10px' }}
                    />
                    <Area type="monotone" dataKey="ver" stroke="#a5e7ff" strokeWidth={2} fillOpacity={1} fill="url(#colorVer)" />
                    <Area type="monotone" dataKey="nor" stroke="#4ff5e0" strokeWidth={2} strokeDasharray="5 5" fillOpacity={1} fill="url(#colorNor)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mt-6">
            {/* Tires */}
            <div className="glass-card p-5 border-l-4 border-primary">
              <div className="flex justify-between items-center mb-6">
                <span className="font-mono text-[10px] text-on-surface-variant font-bold">TIRE_CORE_TEMP</span>
                <Thermometer className="w-4 h-4 text-primary" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                {Object.entries(telemetry.tires).map(([pos, temp]) => (
                  <div key={pos} className="bg-white/[0.03] p-3 rounded flex flex-col items-center">
                    <span className="font-mono text-[9px] text-on-surface-variant/60">{pos}</span>
                    <span className="font-mono text-sm font-bold text-primary">{temp}°C</span>
                    <div className="w-full h-1 bg-gradient-to-r from-blue-500 via-green-500 to-red-500 mt-2 opacity-50" />
                  </div>
                ))}
              </div>
            </div>

            {/* Brakes */}
            <div className="glass-card p-5 border-l-4 border-secondary">
              <div className="flex justify-between items-center mb-6">
                <span className="font-mono text-[10px] text-on-surface-variant font-bold">BRAKE_TEMP_WEAR</span>
                <Gauge className="w-4 h-4 text-secondary" />
              </div>
              <div className="space-y-4">
                <div>
                  <div className="flex justify-between font-mono text-[9px] mb-1.5">
                    <span>FRONT_DISC</span>
                    <span className="text-secondary font-bold">{telemetry.brakes.front}°C</span>
                  </div>
                  <div className="h-1.5 bg-white/5 w-full">
                    <motion.div initial={{ width: 0 }} animate={{ width: `${Math.min(100, (telemetry.brakes.front / 1200) * 100)}%` }} className="h-full bg-secondary" />
                  </div>
                </div>
                <div>
                  <div className="flex justify-between font-mono text-[9px] mb-1.5">
                    <span>REAR_DISC</span>
                    <span className="text-white font-bold">{telemetry.brakes.rear}°C</span>
                  </div>
                  <div className="h-1.5 bg-white/5 w-full">
                    <motion.div initial={{ width: 0 }} animate={{ width: `${Math.min(100, (telemetry.brakes.rear / 1000) * 100)}%` }} className="h-full bg-primary" />
                  </div>
                </div>
              </div>
            </div>

            {/* ERS */}
            <div className="glass-card p-5 border-l-4 border-tertiary">
              <div className="flex justify-between items-center mb-4">
                <span className="font-mono text-[10px] text-on-surface-variant font-bold">ERS_ENERGY_USAGE</span>
                <Cpu className="w-4 h-4 text-tertiary" />
              </div>
              <div className="flex flex-col items-center justify-center h-24">
                <div className="relative w-20 h-20 flex items-center justify-center">
                  <svg className="w-full h-full -rotate-90">
                    <circle cx="40" cy="40" r="34" className="stroke-white/5 fill-none" strokeWidth="4" />
                    <motion.circle 
                      cx="40" cy="40" r="34" 
                      className="stroke-tertiary fill-none" 
                      strokeWidth="6" 
                      strokeDasharray="213.6" 
                      initial={{ strokeDashoffset: 213.6 }}
                      animate={{ strokeDashoffset: 213.6 - (213.6 * telemetry.ers / 100) }}
                      strokeLinecap="round"
                    />
                  </svg>
                  <div className="absolute flex flex-col items-center">
                    <span className="font-display text-xl">{telemetry.ers}%</span>
                    <span className="font-mono text-[7px] text-on-surface-variant uppercase">DEPLOY</span>
                  </div>
                </div>
                <div className="flex items-center gap-2 mt-3">
                  <span className="w-1.5 h-1.5 rounded-full bg-tertiary animate-pulse" />
                  <span className="font-mono text-[8px] text-on-surface-variant uppercase">MGU-K_ACTIVE</span>
                </div>
              </div>
            </div>

            {/* Fuel */}
            <div className="glass-card p-5 border-l-4 border-primary">
              <div className="flex justify-between items-center mb-6">
                <span className="font-mono text-[10px] text-on-surface-variant font-bold">FUEL_FLOW_RATE</span>
                <Fuel className="w-4 h-4 text-primary" />
              </div>
              <div className="flex flex-col items-center justify-center pt-2">
                <span className="font-display text-4xl text-primary font-bold">{telemetry.fuel.flow}</span>
                <span className="font-mono text-[9px] text-on-surface-variant/60 uppercase tracking-widest mt-1">KG / HOUR</span>
                <div className="w-full mt-6 pt-4 border-t border-white/5 flex justify-between items-center">
                  <span className="font-mono text-[9px] text-on-surface-variant uppercase">REMAINING:</span>
                  <span className="font-mono text-xs font-bold text-primary">{telemetry.fuel.remaining} KG</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Engineering Data Modules */}
        <section className="py-20 px-8 md:px-16 overflow-hidden">
          <div className="flex items-center gap-4 mb-12">
            <Cpu className="w-8 h-8 text-primary" />
            <h3 className="font-display text-3xl uppercase">ENGINEERING_LOGS</h3>
          </div>
          
          <div className="flex gap-8 overflow-x-auto no-scrollbar pb-10">
            {[
              { 
                title: "Thermal Efficiency Analysis", 
                type: "SENS-081 // THERMAL", 
                desc: "Detailed breakdown of the new MGU-K recovery maps under high ambient heat.", 
                temp: "112°C", 
                degrad: "1.2%",
                flow: "94%",
                img: "https://lh3.googleusercontent.com/aida-public/AB6AXuBYK_V28Ms6d_fL9ODwN_lcJiL81oAMroRcAoeD7MSpcvA7rIXKA7-uiq0CeKGkgTlO9ouHN-ZVv89vKy9ZrHjZ3rd6eg-XuGdC8aZyNVXn0CFvBittiYERa2Mj9NRkpEPIYbujSxSB7o-3YVL1z6IK61qePucNH-1j1qZFYf40R6yAGZugTO7iozKY7kIE3DECcumu245NDa1goImjOeEc-P9sCWEkvcH9MxLZglYEOHMzfdjbS4npHSAH4rHg0psK99Um4kwA"
              },
              { 
                title: "Wing Deflection Data", 
                type: "SENS-092 // AERO", 
                desc: "Observing structural flex at maximum velocity on the 1.2km straight.", 
                temp: "840kg", 
                degrad: "12.5°",
                flow: "-0.42",
                img: "https://lh3.googleusercontent.com/aida-public/AB6AXuCQur5gC0iqPgIQ8SMHDwwwIYOTNpaFeHomTvwG-jPjLhbs7iTMp-7_UuF3-8eMLsaUNUpdThR_uGYFXI_WRRdRtcIVJCngz52QBE63tmMDn4JuOZPMecd3r6o6kKMuo5IuSRt6VYmHSKvRj_NzSX3M6pLHjXCccfT6q1YB6r2s4w5Qw8LUB7Hzzd0djfs6wvenIR-LWkqr54u9OFG0ypDPfIerXoXIWbPSD51Mcai0hVFetCu-fSVykHerqgb0z8M1IjwVde0q",
                altColor: "#ffb4a8"
              },
              { 
                title: "Hybrid Unit Performance", 
                type: "SENS-104 // POWER", 
                desc: "MGU-H energy harvest efficiency across varying engine modes.", 
                temp: "1.4MJ", 
                degrad: "98%",
                flow: "15kW",
                img: "https://lh3.googleusercontent.com/aida-public/AB6AXuDa8s-n91nl7VcYmnjlmOt6knAQ1IlM9_SBzE4_c190fUL0zJ8-nX7A9sz8YZWtHl9HKxtgpzQcxPjqlcg2pg38oZniW1BicaobsziiGgw02ML9K1_QAXslAuRmF-c3ZerSu2lLncHdHpFYzSZVlCObxs5D4lCEMeC-598g-aT1tHyQuRZimetW2JSTuOlk_Uf7k484NQneQPaIOeJzIo5B4TOoIXwL6JFv_CjVRCTl9vk3VoQqfTOHQAKyK5Fk48hgncv-AVyy"
              },
            ].map((card, i) => (
              <div key={i} className="min-w-[320px] md:min-w-[400px] glass-card overflow-hidden group">
                <div className="h-48 relative">
                  <img src={card.img} className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" alt={card.title} />
                  <div className="absolute top-4 left-4 glass-card px-2 py-1 bg-surface/80 border-primary/20">
                    <span className="font-mono text-[9px] text-primary font-bold tracking-widest">{card.type}</span>
                  </div>
                  <div className="absolute inset-0 bg-gradient-to-t from-surface via-transparent to-transparent" />
                </div>
                <div className="p-6">
                  <h4 className="font-display text-2xl mb-3">{card.title}</h4>
                  <p className="font-sans text-xs text-on-surface-variant/80 mb-6 line-clamp-2">{card.desc}</p>
                  <div className="grid grid-cols-3 gap-4 border-t border-white/5 pt-4">
                    <div>
                      <span className="block font-mono text-[8px] text-on-surface-variant uppercase mb-1">VALUE_01</span>
                      <span className="font-mono text-xs font-bold text-primary">{card.temp}</span>
                    </div>
                    <div>
                      <span className="block font-mono text-[8px] text-on-surface-variant uppercase mb-1">VALUE_02</span>
                      <span className="font-mono text-xs font-bold text-primary">{card.degrad}</span>
                    </div>
                    <div>
                      <span className="block font-mono text-[8px] text-on-surface-variant uppercase mb-1">VALUE_03</span>
                      <span className="font-mono text-xs font-bold text-primary">{card.flow}</span>
                    </div>
                  </div>
                  <div className="mt-6">
                    <RevCounter progress={0.6 + (i*0.1)} color={card.altColor || "#a5e7ff"} />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Footer */}
        <footer className="w-full py-12 px-8 md:px-16 border-t border-white/5 glass-card bg-surface/40">
          <div className="flex flex-col md:flex-row justify-between items-center gap-8">
            <h1 className="font-display text-4xl tracking-tighter text-primary">F1 COMMAND CENTER</h1>
            
            <div className="flex flex-col items-center md:items-start">
              <p className="font-mono text-[10px] text-on-surface-variant/60 mb-3 tracking-widest">
                © 2024 F1_COMMAND_CENTER. SYSTEM_VERSION_2.4.0
              </p>
              <div className="flex flex-wrap justify-center gap-6">
                {['PRIVACY_PROTOCOL', 'TELEMETRY_TERMS', 'ENGINEERING_SUPPORT'].map(link => (
                  <a key={link} href="#" className="font-mono text-[9px] text-on-surface-variant hover:text-primary transition-colors tracking-widest">{link}</a>
                ))}
              </div>
            </div>

            <div className="flex gap-4">
              {[Bell, Activity, HelpCircle].map((Icon, i) => (
                <button key={i} className="p-2.5 rounded-full border border-white/10 text-on-surface-variant hover:border-primary/50 hover:text-white transition-all">
                  <Icon className="w-5 h-5" />
                </button>
              ))}
            </div>
          </div>
        </footer>
      </main>

      {/* Mobile Navigation Bar */}
      <nav className="md:hidden fixed bottom-0 left-0 w-full h-20 glass-card bg-surface/90 border-t border-white/10 flex justify-around items-center px-4 z-50">
        {[
          { id: 'dashboard', label: 'DASHBOARD', icon: <LayoutDashboard className="w-6 h-6" /> },
          { id: 'telemetry', label: 'TELEMETRY', icon: <Activity className="w-6 h-6" /> },
          { id: 'circuits', label: 'CIRCUITS', icon: <Layers className="w-6 h-6" /> },
          { id: 'pit_wall', label: 'PIT_WALL', icon: <Cpu className="w-6 h-6" /> },
        ].map(item => (
          <button 
            key={item.id}
            onClick={() => setActiveNav(item.id)}
            className={cn(
              "flex flex-col items-center gap-1.5 transition-all px-3 py-1 rounded",
              activeNav === item.id ? "text-primary bg-primary/10" : "text-on-surface-variant"
            )}
          >
            {item.icon}
            <span className="font-mono text-[8px] font-bold tracking-widest uppercase">{item.label}</span>
          </button>
        ))}
      </nav>
    </div>
  );
}
