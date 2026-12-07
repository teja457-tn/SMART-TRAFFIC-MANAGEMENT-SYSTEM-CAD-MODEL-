/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { CameraNode, SensorNode, Vehicle, TrafficLight, CadViewSettings } from './types';
import CadViewport from './components/CadViewport';
import CadSidebar from './components/CadSidebar';
import CadDashboard from './components/CadDashboard';
import { Compass, Info, Cpu, FileJson, RotateCcw, Play, Pause, AlertTriangle, ShieldCheck, Mail, PhoneCall } from 'lucide-react';

export default function App() {
  // Preset default cameras matching 30°, 45°, 60° options
  const [cameras, setCameras] = useState<CameraNode[]>([
    {
      id: 'cam-nw',
      label: 'VisionCam-NW',
      corner: 'North-West',
      angle: 45, // balanced general purpose pitch
      height: 6.5,
      tilt: 135,
      focalLength: 6,
      status: 'operational',
      resolution: '4K Ultra-HD',
      cost: 1250
    },
    {
      id: 'cam-ne',
      label: 'VisionCam-NE',
      corner: 'North-East',
      angle: 30, // long-range narrow view pitch
      height: 7.5,
      tilt: 225,
      focalLength: 8,
      status: 'operational',
      resolution: '1080p Full-HD',
      cost: 950
    },
    {
      id: 'cam-se',
      label: 'VisionCam-SE',
      corner: 'South-East',
      angle: 60, // steep vertical close-up pitch
      height: 5.5,
      tilt: 315,
      focalLength: 4,
      status: 'operational',
      resolution: '4K Ultra-HD',
      cost: 1250
    },
    {
      id: 'cam-sw',
      label: 'VisionCam-SW',
      corner: 'South-West',
      angle: 45,
      height: 6.5,
      tilt: 45,
      focalLength: 6,
      status: 'disabled', // disabled initially for user to explore enabling
      resolution: '1080p Full-HD',
      cost: 950
    }
  ]);

  // Preset default lane range/radar sensors
  const [sensors, setSensors] = useState<SensorNode[]>([
    {
      id: 'sens-l0',
      label: 'StopRadar-Eastbound',
      type: 'radar',
      laneId: 0,
      distanceFromStopLine: 8, // 8 meters back
      range: 12, // covers 12 meters
      frequency: 15,
      status: 'operational',
      cost: 850
    },
    {
      id: 'sens-l1',
      label: 'StopRadar-Westbound',
      type: 'radar',
      laneId: 1,
      distanceFromStopLine: 6,
      range: 10,
      frequency: 10,
      status: 'operational',
      cost: 850
    },
    {
      id: 'sens-l2',
      label: 'UltraPulse-Northbound',
      type: 'ultrasonic',
      laneId: 2,
      distanceFromStopLine: 4,
      range: 6,
      frequency: 5,
      status: 'operational',
      cost: 450
    },
    {
      id: 'sens-l3',
      label: 'LoopCoil-Southbound',
      type: 'inductive_loop',
      laneId: 3,
      distanceFromStopLine: 2,
      range: 3,
      frequency: 20,
      status: 'operational',
      cost: 350
    }
  ]);

  // Default vehicles list
  const [vehicles, setVehicles] = useState<Vehicle[]>([
    { id: 'v-0', type: 'sedan', laneId: 0, progress: 10, speed: 45, isStuck: false, color: '#0ea5e9', length: 4.2 },
    { id: 'v-1', type: 'suv', laneId: 1, progress: 38, speed: 48, isStuck: false, color: '#eab308', length: 4.5 },
    { id: 'v-2', type: 'truck', laneId: 2, progress: 65, speed: 35, isStuck: false, color: '#10b981', length: 7.8 },
    { id: 'v-3', type: 'sedan', laneId: 3, progress: 85, speed: 40, isStuck: false, color: '#a855f7', length: 4.2 }
  ]);

  // Default traffic light system
  const [trafficLights, setTrafficLights] = useState<TrafficLight[]>([
    { laneId: 0, status: 'green', timer: 12, overrideActive: false }, // Eastbound
    { laneId: 1, status: 'green', timer: 12, overrideActive: false }, // Westbound
    { laneId: 2, status: 'red', timer: 12, overrideActive: false },   // Northbound
    { laneId: 3, status: 'red', timer: 12, overrideActive: false }    // Southbound
  ]);

  const [settings, setSettings] = useState<CadViewSettings>({
    viewMode: 'isometric',
    renderMode: 'shaded',
    showGrid: true,
    showDimensions: true,
    showFovCones: true,
    showSensorSweeps: true,
    zoom: 9.5, // multiplier mapping meters to SVG pixels
    rotateY: 45,
    rotateX: 35
  });

  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [activeScenario, setActiveScenario] = useState<'normal' | 'heavy' | 'accident' | 'ambulance'>('normal');
  const [isPlaying, setIsPlaying] = useState<boolean>(true);

  // References to handle loop timers safely without closing over stale state
  const intervalRef = useRef<any>(null);

  // Scenario Changer trigger
  const handleSetScenario = (scenario: 'normal' | 'heavy' | 'accident' | 'ambulance') => {
    setActiveScenario(scenario);
    setSelectedNodeId(null);

    // Dynamic state updates when user shifts simulations
    if (scenario === 'normal') {
      // Restore default nodes status
      setCameras(prev => prev.map(c => ({ ...c, status: c.id === 'cam-sw' ? 'disabled' : 'operational' })));
      setSensors(prev => prev.map(s => ({ ...s, status: 'operational' })));
      setTrafficLights(prev => prev.map(tl => ({ ...tl, overrideActive: false })));

      // Normal organic sparse vehicles
      setVehicles([
        { id: 'v-0', type: 'sedan', laneId: 0, progress: 8, speed: 45, isStuck: false, color: '#0ea5e9', length: 4.2 },
        { id: 'v-1', type: 'suv', laneId: 1, progress: 35, speed: 48, isStuck: false, color: '#eab308', length: 4.5 },
        { id: 'v-2', type: 'truck', laneId: 2, progress: 60, speed: 32, isStuck: false, color: '#10b981', length: 7.8 },
        { id: 'v-3', type: 'sedan', laneId: 3, progress: 82, speed: 40, isStuck: false, color: '#a855f7', length: 4.2 }
      ]);
    }

    else if (scenario === 'heavy') {
      // Turn alerts on relevant Eastbound sensors & cameras
      setCameras(prev => prev.map(c => c.id === 'cam-ne' ? { ...c, status: 'alerting' } : { ...c, status: c.id === 'cam-sw' ? 'disabled' : 'operational' }));
      setSensors(prev => prev.map(s => s.id === 'sens-l0' ? { ...s, status: 'alerting' } : { ...s, status: 'operational' }));
      setTrafficLights(prev => prev.map(tl => ({ ...tl, overrideActive: false })));

      // Spawn congested block on Eastbound Lane 0
      setVehicles([
        { id: 'v-heavy-0', type: 'sedan', laneId: 0, progress: 42, speed: 0, isStuck: true, color: '#334155', length: 4.2 }, // Stopped at stopline
        { id: 'v-heavy-1', type: 'suv', laneId: 0, progress: 34, speed: 0, isStuck: true, color: '#64748b', length: 4.5 },
        { id: 'v-heavy-2', type: 'truck', laneId: 0, progress: 24, speed: 0, isStuck: true, color: '#475569', length: 7.5 },
        { id: 'v-heavy-3', type: 'sedan', laneId: 0, progress: 15, speed: 0, isStuck: true, color: '#a8a29e', length: 4.0 },
        { id: 'v-1', type: 'suv', laneId: 1, progress: 35, speed: 50, isStuck: false, color: '#eab308', length: 4.5 },
        { id: 'v-2', type: 'truck', laneId: 2, progress: 60, speed: 35, isStuck: false, color: '#10b981', length: 7.8 }
      ]);
    }

    else if (scenario === 'accident') {
      // Turn alert state on general cameras looking at center
      setCameras(prev => prev.map(c => c.id === 'cam-se' || c.id === 'cam-nw' ? { ...c, status: 'alerting' } : { ...c, status: c.id === 'cam-sw' ? 'disabled' : 'operational' }));
      setSensors(prev => prev.map(s => ({ ...s, status: 'operational' })));
      setTrafficLights(prev => prev.map(tl => ({ ...tl, overrideActive: false })));

      // Collide Eastbound car (L0) and Northbound truck (L2) directly in center (progress 50%)
      setVehicles([
        { id: 'v-crash-0', type: 'sedan', laneId: 0, progress: 50, speed: 0, isStuck: true, color: '#1e293b', length: 4.2 }, // crashed eastbound
        { id: 'v-crash-1', type: 'truck', laneId: 2, progress: 50, speed: 0, isStuck: true, color: '#047857', length: 7.8 }, // crashed northbound
        { id: 'v-amb', type: 'ambulance', laneId: 2, progress: 5, speed: 65, isStuck: false, color: '#ea580c', length: 5.0 }, // responding ambulance
        { id: 'v-1', type: 'suv', laneId: 1, progress: 35, speed: 45, isStuck: false, color: '#eab308', length: 4.5 }
      ]);
    }

    else if (scenario === 'ambulance') {
      // Spawn ambulance stuck in a heavy route bottleneck on Lane 0
      setCameras(prev => prev.map(c => c.id === 'cam-ne' ? { ...c, status: 'alerting' } : { ...c, status: c.id === 'cam-sw' ? 'disabled' : 'operational' }));
      setSensors(prev => prev.map(s => s.laneId === 0 ? { ...s, status: 'alerting' } : { ...s, status: 'operational' }));

      // Traffic Lights initially red for East/West (Lane 0/1) so the ambulance gets blocked
      setTrafficLights([
        { laneId: 0, status: 'red', timer: 15, overrideActive: true },
        { laneId: 1, status: 'red', timer: 15, overrideActive: false },
        { laneId: 2, status: 'green', timer: 15, overrideActive: false },
        { laneId: 3, status: 'green', timer: 15, overrideActive: false }
      ]);

      setVehicles([
        { id: 'v-amb-target', type: 'ambulance', laneId: 0, progress: 14, speed: 5, isStuck: true, color: '#dc2626', length: 5.0 },
        { id: 'v-blocker-1', type: 'sedan', laneId: 0, progress: 40, speed: 0, isStuck: true, color: '#475569', length: 4.2 },
        { id: 'v-blocker-2', type: 'suv', laneId: 0, progress: 30, speed: 0, isStuck: true, color: '#334155', length: 4.5 }
      ]);
    }
  };

  // Main high-fidelity physical translation and cycle loop
  useEffect(() => {
    if (!isPlaying) {
      if (intervalRef.current) clearInterval(intervalRef.current);
      return;
    }

    intervalRef.current = setInterval(() => {
      // 1. Cycle Traffic Light timers
      setTrafficLights((prevLights) => {
        // Special override for ambulance prioritization: Keep Eastbound (Lane 0) green indefinitely!
        if (activeScenario === 'ambulance') {
          return prevLights.map((tl) => {
            if (tl.laneId === 0) return { ...tl, status: 'green', timer: 99, overrideActive: true };
            if (tl.laneId === 1) return { ...tl, status: 'red', timer: 99, overrideActive: false };
            return { ...tl, status: 'red', timer: 99, overrideActive: false };
          });
        }

        const first = prevLights[0];
        const nextTimer = first.timer - 1;

        if (nextTimer <= 0) {
          // Flip Light signals
          return prevLights.map((tl) => {
            const nextStatus = tl.status === 'green' ? 'red' : 'green';
            return { ...tl, status: nextStatus, timer: 12 };
          });
        } else {
          return prevLights.map((tl) => ({ ...tl, timer: nextTimer }));
        }
      });

      // 2. Drive Vehicles along lanes base mechanics
      setVehicles((prevVehs) => {
        return prevVehs.map((veh) => {
          // Speed conversion: 10km/h is approx 0.35% progress per 100ms cycle
          let speedFactor = veh.speed * 0.035;

          // Traffic light lookup
          const light = trafficLights.find((tl) => tl.laneId === veh.laneId);
          const isRed = light?.status === 'red';

          // Stop line fraction check (42% is physical stopline before intersection merge)
          const isApproachingStopLine = veh.progress < 42 && (veh.progress + speedFactor) >= 42;

          let finalProgress = veh.progress;
          let finalSpeed = veh.speed;
          let finalStuck = veh.isStuck;

          if (activeScenario === 'normal') {
            finalStuck = false;
            // Stop vehicles if red light is active and they hit stop line
            if (isRed && isApproachingStopLine) {
              finalProgress = 42;
              finalSpeed = 0;
            } else {
              if (finalSpeed === 0 && !isRed) {
                // Re-accelerate when signal turns green
                finalSpeed = veh.type === 'truck' ? 30 : 45;
              }
              finalProgress = (veh.progress + finalSpeed * 0.035) % 100;
            }
          }

          else if (activeScenario === 'heavy') {
            // Lane 0 is blocked tight
            if (veh.laneId === 0) {
              finalStuck = true;
              finalSpeed = 0;
              // Hold position
            } else {
              // Free lanes flow normally
              if (isRed && isApproachingStopLine) {
                finalProgress = 42;
                finalSpeed = 0;
              } else {
                if (finalSpeed === 0 && !isRed) finalSpeed = 40;
                finalProgress = (veh.progress + finalSpeed * 0.035) % 100;
              }
            }
          }

          else if (activeScenario === 'accident') {
            // Crash vehicles are locked at 50% progress
            if (veh.id === 'v-crash-0' || veh.id === 'v-crash-1') {
              finalProgress = 50;
              finalSpeed = 0;
              finalStuck = true;
            } else if (veh.type === 'ambulance') {
              // Ambulance approaches crash scene and stops at 44% progress
              if (veh.progress < 44) {
                finalProgress = Math.min(44, veh.progress + speedFactor * 1.5);
              } else {
                finalSpeed = 0;
                finalStuck = false;
              }
            } else {
              // Regular traffic stops before intersection if red
              if (isRed && isApproachingStopLine) {
                finalProgress = 42;
                finalSpeed = 0;
              } else {
                if (finalSpeed === 0 && !isRed) finalSpeed = 45;
                finalProgress = (veh.progress + finalSpeed * 0.035) % 100;
              }
            }
          }

          else if (activeScenario === 'ambulance') {
            // Priority green light reduces traffic congestion dynamically!
            if (veh.laneId === 0) {
              if (veh.type === 'ambulance') {
                // Ambulance initially crawls slowly, then once priority unlocks, it files through!
                const isOverriddenGreen = trafficLights[0].status === 'green';
                if (isOverriddenGreen) {
                  finalSpeed = 55; // acceleration
                  finalStuck = false;
                  finalProgress = (veh.progress + finalSpeed * 0.035);
                } else {
                  finalProgress = Math.min(20, veh.progress + 2 * 0.035); // stuck slow
                }
              } else {
                // Preceding blockers: originally blocked, but prioritize signal turns green and flushes them down the highway!
                finalSpeed = 65; // floor it to clear way
                finalStuck = false;
                finalProgress = veh.progress + finalSpeed * 0.035;
              }
            } else {
              // Conflict lanes are locked Red
              if (isApproachingStopLine) {
                finalProgress = 42;
                finalSpeed = 0;
              } else if (veh.progress >= 42) {
                // Allow vehicles already in junction center to complete paths
                finalProgress = (veh.progress + speedFactor) % 100;
              }
            }
          }

          // Cycle path recycle
          if (finalProgress >= 100) {
            finalProgress = 0;
            // randomize standard speeds
            finalSpeed = veh.type === 'truck' ? 32 : 48;
          }

          return { ...veh, progress: finalProgress, speed: finalSpeed, isStuck: finalStuck };
        });
      });

    }, 100);

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [isPlaying, activeScenario, trafficLights]);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col selection:bg-cyan-500/20 selection:text-cyan-300" id="smart-traffic-app-root">
      
      {/* CAD Engineering Suite Top Header */}
      <header className="border-b border-slate-900 bg-slate-950 p-4 shrink-0 flex flex-col md:flex-row md:items-center justify-between gap-3 shadow-md" id="cad-suite-header">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-gradient-to-br from-cyan-600 to-sky-700 rounded-lg shadow-inner ring-1 ring-cyan-500/30 shrink-0" id="app-logo-wrap">
            <Compass className="w-5 h-5 text-white animate-spin-slow" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] bg-sky-950/80 text-sky-400 font-mono font-bold px-1.5 py-0.5 rounded border border-sky-800/40 uppercase tracking-widest text-[9px]">CAD Core v1.4</span>
              <span className="w-1.5 h-1.5 bg-green-500 rounded-full animate-ping" />
            </div>
            <h1 className="text-sm font-mono font-bold text-slate-100 uppercase tracking-wider mt-0.5" id="app-heading-title">
              IoT-Based Traffic CAD Workstation
            </h1>
          </div>
        </div>

        {/* Integration Service Nodes status line for Police Station & City Hospital */}
        <div className="flex items-center gap-6" id="header-emergency-integrations font-mono">
          {/* Police Station Uplink Status */}
          <div className="flex items-center gap-2 px-3 py-1.5 border border-slate-850 rounded-lg bg-slate-900/60" id="uplink-police">
            <div className={`w-2 h-2 rounded-full ${activeScenario === 'heavy' ? 'bg-amber-400 animate-ping' : 'bg-green-500'}`} />
            <div className="text-[10px] font-mono leading-none">
              <p className="text-slate-500 font-bold uppercase text-[8px]">Station dispatch</p>
              <p className="text-slate-300 mt-1 font-semibold">{activeScenario === 'heavy' ? 'Alert Active (Heavy)' : 'Idle/Uplink-OK'}</p>
            </div>
          </div>

          {/* Hospital ER Uplink Status */}
          <div className="flex items-center gap-2 px-3 py-1.5 border border-slate-850 rounded-lg bg-slate-900/60" id="uplink-hospital">
            <div className={`w-2 h-2 rounded-full ${activeScenario === 'accident' ? 'bg-red-500 animate-ping' : 'bg-green-500'}`} />
            <div className="text-[10px] font-mono leading-none">
              <p className="text-slate-500 font-bold uppercase text-[8px]">Hospital emergency</p>
              <p className="text-slate-300 mt-1 font-semibold">{activeScenario === 'accident' ? 'Trauma-ALERT IP' : 'Idle/Uplink-OK'}</p>
            </div>
          </div>
        </div>
      </header>

      {/* Main CAD Workspace Grid */}
      <main className="flex-1 w-full max-w-7xl mx-auto p-4 flex flex-col gap-4 overflow-hidden" id="cad-workspace-grid-layout">
        <div className="flex flex-col lg:flex-row gap-4 flex-1 overflow-hidden" id="cad-columns-wrap">
          
          {/* Main graphics workspace and playback panel */}
          <div className="flex-1 flex flex-col gap-4 overflow-hidden" id="graphics-viewport-col">
            {/* Viewport rendering pane */}
            <div className="flex-1 min-h-[400px] relative" id="cad-viewport-wrapper">
              <CadViewport
                cameras={cameras}
                sensors={sensors}
                vehicles={vehicles}
                trafficLights={trafficLights}
                settings={settings}
                setSettings={setSettings}
                selectedNodeId={selectedNodeId}
                setSelectedNodeId={setSelectedNodeId}
                activeScenario={activeScenario}
              />
            </div>

            {/* Sim controller deck panel */}
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-3 flex flex-wrap items-center justify-between gap-3 shadow" id="sim-playback-control-deck">
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setIsPlaying(!isPlaying)}
                  className={`p-2 rounded-lg text-xs font-mono font-bold uppercase tracking-wide flex items-center gap-1.5 border cursor-pointer transition-colors ${
                    isPlaying 
                      ? 'bg-amber-950/40 border-amber-800 text-amber-400 hover:bg-amber-900/30' 
                      : 'bg-emerald-950/40 border-emerald-800 text-emerald-400 hover:bg-emerald-900/30'
                  }`}
                  id="btn-play-pause-sim"
                >
                  {isPlaying ? (
                    <>
                      <Pause className="w-4 h-4 text-amber-500" />
                      <span>Freeze Sim</span>
                    </>
                  ) : (
                    <>
                      <Play className="w-4 h-4 text-emerald-400" />
                      <span>Resume Sim</span>
                    </>
                  )}
                </button>
                <button
                  onClick={() => handleSetScenario('normal')}
                  className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 border border-slate-800 rounded-lg text-xs font-mono flex items-center gap-1 cursor-pointer"
                  title="Reset layout parameter defaults"
                  id="btn-hard-reset-cad"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Reset Variables</span>
                </button>
              </div>

              {/* Informative text bubble matching users IOT sensor descriptions */}
              <div className="flex items-center gap-2 max-w-md bg-slate-950 p-2 border border-slate-850 rounded-lg" id="control-deck-alert-indicator">
                <div className="w-2 h-2 shrink-0 rounded-full bg-cyan-400 animate-pulse" />
                <p className="text-[10px] font-mono text-slate-400 leading-tight">
                  {activeScenario === 'normal' && 'STANDBY STATE: Cameras monitor approach lanes. Click 3D poles to adjust pitch mounting heights.'}
                  {activeScenario === 'heavy' && 'HEAVY QUEUE ALARM: Sensor detection triggered alert telemetry stream directly to the nearby police dispatch!'}
                  {activeScenario === 'accident' && 'CRITICAL IMPACT DETECTED! MicroRadar identified G-force collision in grid: dispatching trauma ambulance.'}
                  {activeScenario === 'ambulance' && 'AMBULANCE PRIORITY ACTIVE! Automated beacon lock overrides traffic loop red signals to flush bottleneck.'}
                </p>
              </div>
            </div>
          </div>

          {/* Sidebar configuration block */}
          <CadSidebar
            cameras={cameras}
            setCameras={setCameras}
            sensors={sensors}
            setSensors={setSensors}
            selectedNodeId={selectedNodeId}
            setSelectedNodeId={setSelectedNodeId}
            activeScenario={activeScenario}
            setScenario={handleSetScenario}
          />
        </div>

        {/* Dynamic Edge Analytics telemetry Dashboard panel */}
        <div className="shrink-0" id="cad-dashboard-panel-dock">
          <CadDashboard
            cameras={cameras}
            sensors={sensors}
            activeScenario={activeScenario}
          />
        </div>
      </main>

      {/* Footer copyright and credentials */}
      <footer className="mt-auto border-t border-slate-900 bg-slate-950 p-3.5 text-center text-slate-550 font-mono text-[10px] uppercase flex flex-col sm:flex-row items-center justify-between max-w-7xl w-full mx-auto" id="app-footer-bar">
        <span>CAD Model Workspace for Smart City Infrastructure</span>
        <div className="flex items-center gap-1.5 text-slate-600 mt-1.5 sm:mt-0">
          <Cpu className="w-3.5 h-3.5" />
          <span>Google Edge Server Sandbox Platform</span>
        </div>
      </footer>
    </div>
  );
}
