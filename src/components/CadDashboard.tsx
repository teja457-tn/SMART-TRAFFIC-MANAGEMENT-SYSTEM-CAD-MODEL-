/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { CameraNode, SensorNode } from '../types';
import { Activity, ShieldAlert, Wifi, CheckCircle2, Server, HelpCircle, HardDrive, Clock } from 'lucide-react';

interface CadDashboardProps {
  cameras: CameraNode[];
  sensors: SensorNode[];
  activeScenario: 'normal' | 'heavy' | 'accident' | 'ambulance';
}

export default function CadDashboard({ cameras, sensors, activeScenario }: CadDashboardProps) {
  const [logs, setLogs] = useState<Array<{ id: string; msg: string; type: 'info' | 'warn' | 'success' | 'crit'; time: string }>>([]);

  const formatTime = () => {
    const d = new Date();
    return d.toLocaleTimeString([], { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' }) + '.' + String(d.getMilliseconds()).padStart(3, '0');
  };

  // Add event logger logs dynamically when scenario updates
  useEffect(() => {
    const nowStr = formatTime();
    let newLogs: Array<{ id: string; msg: string; type: 'info' | 'warn' | 'success' | 'crit'; time: string }> = [];

    if (activeScenario === 'normal') {
      newLogs = [
        { id: 'l1', msg: 'System initialized. 4 cameras operational on 5GHz fiber channel.', type: 'success', time: nowStr },
        { id: 'l2', msg: 'Radar sensors set to 15Hz sweeps. Calibration complete.', type: 'info', time: nowStr },
        { id: 'l3', msg: 'Junction Traffic Flow: Normal operating cycle.', type: 'info', time: nowStr }
      ];
    } else if (activeScenario === 'heavy') {
      newLogs = [
        { id: 'lh1', msg: 'HEAVY CONGESTION: Sensors reporting queue back > 15 meters!', type: 'warn', time: nowStr },
        { id: 'lh2', msg: 'Multi-angle Cameras (30° & 45°) locked vehicle count: 32 units.', type: 'info', time: nowStr },
        { id: 'lh3', msg: 'POLICE DESPATCH SIGNAL SENT => Secure RF link with station active.', type: 'crit', time: nowStr }
      ];
    } else if (activeScenario === 'accident') {
      newLogs = [
        { id: 'la1', msg: 'IMPACT EVENT DETECTED: Shock telemetry verified on North-East corridor.', type: 'crit', time: nowStr },
        { id: 'la2', msg: 'Camera-NE (60° steep) triggered collision state. Video buffer saved.', type: 'crit', time: nowStr },
        { id: 'la3', msg: 'HOSPITAL ALERTS DISPATCHED => GPS: [32°44N, 115°22W]. Ambulance routed.', type: 'success', time: nowStr }
      ];
    } else if (activeScenario === 'ambulance') {
      newLogs = [
        { id: 'lm1', msg: 'EMERGENCY TRANSCIEVER IDENTIFIED => Ambulance #14 approaching (NW).', type: 'warn', time: nowStr },
        { id: 'lm2', msg: 'Dynamic green light override triggered for NW lane.', type: 'success', time: nowStr },
        { id: 'lm3', msg: 'Other lanes locked RED to clear traffic bottleneck ahead of responder.', type: 'info', time: nowStr }
      ];
    }

    setLogs(newLogs);
  }, [activeScenario]);

  // Calculate live overall camera coverage of the intersection
  // Let's base it on active cameras and their angles
  const calculateCoverage = () => {
    let score = 0;
    const activeCams = cameras.filter(c => c.status !== 'disabled');

    // Score increases with more angles configured!
    const angles = new Set(activeCams.map(c => c.angle));
    score += activeCams.length * 15; // 15% coverage per camera
    score += angles.size * 10; // plus 10% bonus for multi-angle redundancy (30°, 45°, 60°)

    return Math.min(100, Math.round(score));
  };

  const coveragePercent = calculateCoverage();

  // Calculate alert dispatch latency based on active nodes
  const calculateLatency = () => {
    // Fewer active nodes = higher search bottleneck, more angles = faster parallel edge analytics
    const activeCount = cameras.filter(c => c.status !== 'disabled').length + sensors.filter(s => s.status !== 'disabled').length;
    if (activeCount === 0) return 999;
    return Math.round(150 / activeCount + 12); // in milliseconds
  };

  const latencyMs = calculateLatency();

  return (
    <div className="w-full bg-slate-900 border border-slate-800 rounded-xl p-4 flex flex-col gap-4 shadow-lg text-slate-300 font-sans" id="cad-dashboard-overlay">
      <h3 className="font-mono text-xs font-bold text-cyan-400 uppercase tracking-widest flex items-center gap-2">
        <Activity className="w-4 h-4 text-cyan-400 animate-pulse" />
        <span>Junction Edge Analytics HUD</span>
      </h3>

      {/* Metrics Row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3" id="hud-metrics-row">
        {/* Coverage */}
        <div className="bg-slate-950/80 border border-slate-800 p-2.5 rounded-lg flex flex-col justify-between" id="metric-coverage">
          <span className="text-[9px] font-mono uppercase text-slate-500 font-bold">Lanes Visual Coverage</span>
          <div className="flex items-baseline gap-1 mt-1">
            <span className="text-xl font-mono font-black text-cyan-400">{coveragePercent}%</span>
            <span className="text-[10px] text-slate-500">of Area</span>
          </div>
          <div className="w-full bg-slate-800 h-1 rounded mt-1.5 overflow-hidden">
            <div className="bg-cyan-400 h-full transition-all duration-500" style={{ width: `${coveragePercent}%` }} />
          </div>
        </div>

        {/* Latency */}
        <div className="bg-slate-950/80 border border-slate-800 p-2.5 rounded-lg flex flex-col justify-between" id="metric-latency">
          <span className="text-[9px] font-mono uppercase text-slate-500 font-bold">IoT Transit Latency</span>
          <div className="flex items-baseline gap-1 mt-1">
            <span className="text-xl font-mono font-black text-purple-400">{latencyMs}ms</span>
            <span className="text-[10px] text-slate-500">End-to-End</span>
          </div>
          <p className="text-[8px] font-mono text-slate-600 mt-1 uppercase">Google Edge Fiber Node</p>
        </div>

        {/* Active Nodes */}
        <div className="bg-slate-950/80 border border-slate-800 p-2.5 rounded-lg flex flex-col justify-between" id="metric-nodes">
          <span className="text-[9px] font-mono uppercase text-slate-500 font-bold">Hrdw Node Health</span>
          <div className="flex items-baseline gap-1 mt-1 font-mono">
            <span className="text-xl font-black text-teal-400">
              {cameras.filter(c => c.status !== 'disabled').length + sensors.filter(s => s.status !== 'disabled').length}
            </span>
            <span className="text-xs text-slate-500">/ 8 active</span>
          </div>
          <div className="text-[8px] uppercase tracking-wider text-teal-500 font-bold flex items-center gap-1 mt-1">
            <CheckCircle2 className="w-2.5 h-2.5" />
            <span>98.8% Uptime</span>
          </div>
        </div>

        {/* Active Scenarios Tracker */}
        <div className="bg-slate-950/80 border border-slate-800 p-2.5 rounded-lg flex flex-col justify-between" id="metric-signal-mode">
          <span className="text-[9px] font-mono uppercase text-slate-500 font-bold">Route Priority State</span>
          <div className="flex items-baseline gap-1 mt-0.5 font-mono">
            {activeScenario === 'normal' && <span className="text-sm font-bold text-green-400 uppercase">STANDBY</span>}
            {activeScenario === 'heavy' && <span className="text-sm font-bold text-amber-400 uppercase">POLICE DISP</span>}
            {activeScenario === 'accident' && <span className="text-sm font-bold text-red-500 uppercase">AMBULANCE RT</span>}
            {activeScenario === 'ambulance' && <span className="text-sm font-bold text-cyan-400 uppercase">CONG CLEAR</span>}
          </div>
          <div className="text-[8px] font-mono text-slate-650 opacity-80 mt-1 uppercase flex items-center gap-1">
            <Wifi className="w-2.5 h-2.5 animate-pulse text-cyan-400" />
            <span>Transceiving Live</span>
          </div>
        </div>
      </div>

      {/* Live Logging system representing real device output */}
      <div className="bg-slate-950 border border-slate-850 rounded-lg p-2.5 flex flex-col gap-1.5" id="hud-logging-console">
        <h4 className="text-[9px] font-mono font-bold uppercase text-slate-550 flex items-center gap-1.5 border-b border-slate-900 pb-1.5">
          <Server className="w-3.5 h-3.5 text-slate-400" />
          <span>Real-time IoT Network Log (G-UPLINK)</span>
        </h4>
        <div className="flex flex-col gap-1 max-h-[85px] overflow-y-auto pr-1 select-text" id="log-entries-ticker">
          {logs.map((log) => (
            <div key={log.id} className="flex gap-2 text-[10.5px] font-mono leading-relaxed select-text" id={`log-item-${log.id}`}>
              <span className="text-slate-600 shrink-0 font-semibold">{log.time}</span>
              <span className={`shrink-0 font-bold ${
                log.type === 'success' ? 'text-green-400' :
                log.type === 'warn' ? 'text-amber-500' :
                log.type === 'crit' ? 'text-red-500 animate-pulse' : 'text-cyan-400'
              }`}>
                [{log.type.toUpperCase()}]
              </span>
              <span className="text-slate-300 flex-1">{log.msg}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
