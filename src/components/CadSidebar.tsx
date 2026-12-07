/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { CameraNode, SensorNode, CameraAngle, BomItem } from '../types';
import {
  FileText,
  DollarSign,
  Cpu,
  Eye,
  Settings,
  Plus,
  Trash2,
  CheckCircle,
  AlertTriangle,
  Play,
  RotateCcw,
  Truck,
  Shield,
  Heart,
  HelpCircle
} from 'lucide-react';

interface CadSidebarProps {
  cameras: CameraNode[];
  setCameras: React.Dispatch<React.SetStateAction<CameraNode[]>>;
  sensors: SensorNode[];
  setSensors: React.Dispatch<React.SetStateAction<SensorNode[]>>;
  selectedNodeId: string | null;
  setSelectedNodeId: (id: string | null) => void;
  activeScenario: 'normal' | 'heavy' | 'accident' | 'ambulance';
  setScenario: (scenario: 'normal' | 'heavy' | 'accident' | 'ambulance') => void;
}

export default function CadSidebar({
  cameras,
  setCameras,
  sensors,
  setSensors,
  selectedNodeId,
  setSelectedNodeId,
  activeScenario,
  setScenario
}: CadSidebarProps) {
  const [activeTab, setActiveTab] = useState<'inspector' | 'bom' | 'sim' | 'docs'>('inspector');

  // Selected camera or sensor computation
  const selectedCamera = cameras.find((c) => c.id === selectedNodeId);
  const selectedSensor = sensors.find((s) => s.id === selectedNodeId);

  // Generate complete Bill of Materials based on current design nodes
  const getBomItems = (): BomItem[] => {
    const list: BomItem[] = [];

    // Active Cameras
    const activeCamsCount = cameras.filter(c => c.status !== 'disabled').length;
    if (activeCamsCount > 0) {
      list.push({
        id: 'bom-cam-4k',
        category: 'camera',
        name: 'IoT 4K Ultra-HD Traffic Camera',
        description: 'Advanced IP67 weatherproof road camera with multi-lens focal tracking (30°/45°/60°)',
        unitCost: 1250,
        quantity: activeCamsCount,
        manufacturer: 'VisionSystems IoT'
      });
    }

    // Active Sensors
    const radarCount = sensors.filter(s => s.type === 'radar' && s.status !== 'disabled').length;
    if (radarCount > 0) {
      list.push({
        id: 'bom-sens-radar',
        category: 'sensor',
        name: 'HyperWave Doppler Radar Sensor',
        description: 'Range tracking 24GHz speed and distance radar sensor for vehicles queue calculation',
        unitCost: 850,
        quantity: radarCount,
        manufacturer: 'DopplerWave Technologies'
      });
    }

    const ultrasonicCount = sensors.filter(s => (s.type === 'ultrasonic' || s.type === 'inductive_loop') && s.status !== 'disabled').length;
    if (ultrasonicCount > 0) {
      list.push({
        id: 'bom-sens-ultra',
        category: 'sensor',
        name: 'Solid-Pulse Ultrasonic Range Sensor',
        description: 'Under-road/mast-mounted distance measurement lane tracking sensor',
        unitCost: 450,
        quantity: ultrasonicCount,
        manufacturer: 'LogiRange Inc.'
      });
    }

    // Infrastructure default requirements
    list.push({
      id: 'bom-pole-steel',
      category: 'hardware',
      name: 'Galvanized Steel Mast Pole & Cantilever',
      description: '6.5-meter streetpole with 2-meter outreach mounting arm designed to tolerate 140km/h winds',
      unitCost: 1800,
      quantity: 4, // 4 corners always get poles
      manufacturer: 'Apex Infrastructure Group'
    });

    list.push({
      id: 'bom-plc-controller',
      category: 'hardware',
      name: 'SmartEdge Microcontroller & PLC Cabinet',
      description: 'Integrated local intelligence cabinet parsing camera feeds, AI recognition triggers, and priority routing',
      unitCost: 3500,
      quantity: 1,
      manufacturer: 'Google Cloud IoT Hardware'
    });

    list.push({
      id: 'bom-comms-lte',
      category: 'hardware',
      name: 'Industrial LTE-M / 5G Emergency Transceiver',
      description: 'Low-latency secure data transmitter with emergency backup power routing to Police & Hospital dispatch',
      unitCost: 750,
      quantity: 1,
      manufacturer: 'TeleLink Corp'
    });

    list.push({
      id: 'bom-install-labor',
      category: 'installation',
      name: 'Junction Commissioning & Calibration Services',
      description: 'Specialist field technicians calibration of camera angles, sensor ranges, and server telemetry pipelines',
      unitCost: 4200,
      quantity: 1,
      manufacturer: 'Certified SmartCity Installers'
    });

    return list;
  };

  const bomItems = getBomItems();
  const totalProjectCost = bomItems.reduce((acc, item) => acc + item.unitCost * item.quantity, 0);

  // Update properties on selected camera
  const handleUpdateCamera = (updated: Partial<CameraNode>) => {
    if (!selectedNodeId) return;
    setCameras((prev) =>
      prev.map((c) => (c.id === selectedNodeId ? { ...c, ...updated } : c))
    );
  };

  // Update properties on selected sensor
  const handleUpdateSensor = (updated: Partial<SensorNode>) => {
    if (!selectedNodeId) return;
    setSensors((prev) =>
      prev.map((s) => (s.id === selectedNodeId ? { ...s, ...updated } : s))
    );
  };

  // Export Design Specs Report
  const handleExportReport = () => {
    const formattedParams = [
      '==============================================================',
      '        SMART TRAFFIC SYSTEM JUNCTION CAD SPECIFICATIONS      ',
      '==============================================================',
      `Timestamp: ${new Date().toISOString()}`,
      `Generated by: Google AI Studio Smart Traffic CAD Designer`,
      `Estimated Project Price: $${totalProjectCost.toLocaleString()}`,
      '',
      '--- DESIGN ELEMENTS COORDINATES & PARAMETERS ---',
      ...cameras.map((c) => (
        `Camera [${c.label} on Pole-${c.corner.slice(0,2)}]:` +
        `\n  - Pitch Mounting Angle: ${c.angle}°` + 
        `\n  - Coverage Scope: ${c.angle === 30 ? 'Long-Range Focus (30° - Narrow Focal Point)' : c.angle === 45 ? 'Standard Lane Balance (45°)' : 'Vertical Immediate Area (60° - High Angle)'}` +
        `\n  - Mast Altitude: ${c.height}m` +
        `\n  - Azimuth Rotation: ${c.tilt}°` +
        `\n  - Hardware Cost: $${c.cost}` +
        `\n  - Active Status: ${c.status}`
      )),
      '',
      ...sensors.map((s) => (
        `Sensor [${s.label} - Lane ${s.laneId}]:` +
        `\n  - Sensing Type: ${s.type.toUpperCase()}` +
        `\n  - Position Back (Stop Line): ${s.distanceFromStopLine}m` +
        `\n  - Detection Range: ${s.range}m` +
        `\n  - Sampling Frequency: ${s.frequency}Hz` +
        `\n  - Operational Cost: $${s.cost}`
      )),
      '',
      '--- BILL OF MATERIALS (BOM) REPORT ---',
      ...bomItems.map((item) => (
        `* [${item.category.toUpperCase()}] ${item.name} x${item.quantity}` +
        `\n  Mfgr: ${item.manufacturer} | Unit Price: $${item.unitCost} | Total: $${(item.unitCost * item.quantity).toLocaleString()}`
      )),
      '',
      '--- IOT ALERTS PIPELINE PROTOCOL ---',
      '1. HEAVY TRAFFIC ROUTE: Cameras detect vehicle queue size > threshold. Alerts adjacent Police station via secure transceivers.',
      '2. ROAD ACCIDENT INCIDENT: Shock radar/collision trajectory computed. Immediately transmits incident metadata (GPS, severity) to adjacent Hospital ER and dispatches Ambulance.',
      '3. AMBULANCE DETECTED (CONGESTION REDUCTION): Camera and range sensor identify emergency responder transceiver signal, override local traffic signals to lock AMB Lane green, flushing obstacles.'
    ].join('\n');

    // Trigger local download
    const blob = new Blob([formattedParams], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `smart_traffic_junction_cad_${activeScenario}.txt`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="w-full lg:w-96 bg-slate-900 border border-slate-800 rounded-xl flex flex-col overflow-hidden" id="cad-sidebar-panel">
      {/* Category Tabs */}
      <div className="flex border-b border-slate-800 shrink-0 bg-slate-950 p-1" id="cad-tabs-row">
        <button
          onClick={() => setActiveTab('inspector')}
          className={`flex-1 flex flex-col items-center justify-center py-2.5 rounded-lg border text-xs font-mono transition-all cursor-pointer ${
            activeTab === 'inspector'
              ? 'bg-slate-900 text-cyan-400 border-cyan-800/50'
              : 'border-transparent text-slate-400 hover:text-slate-200 hover:bg-slate-900/40'
          }`}
          id="tab-btn-inspector"
        >
          <Settings className="w-4 h-4 mb-1" />
          <span>Inspector</span>
        </button>
        <button
          onClick={() => setActiveTab('sim')}
          className={`flex-1 flex flex-col items-center justify-center py-2.5 rounded-lg border text-xs font-mono transition-all cursor-pointer ${
            activeTab === 'sim'
              ? 'bg-slate-900 text-amber-400 border-amber-800/50'
              : 'border-transparent text-slate-400 hover:text-slate-200 hover:bg-slate-900/40'
          }`}
          id="tab-btn-sim"
        >
          <Cpu className="w-4 h-4 mb-1" />
          <span>Simulation</span>
        </button>
        <button
          onClick={() => setActiveTab('bom')}
          className={`flex-1 flex flex-col items-center justify-center py-2.5 rounded-lg border text-xs font-mono transition-all cursor-pointer ${
            activeTab === 'bom'
              ? 'bg-slate-900 text-emerald-400 border-emerald-800/50'
              : 'border-transparent text-slate-400 hover:text-slate-200 hover:bg-slate-900/40'
          }`}
          id="tab-btn-bom"
        >
          <DollarSign className="w-4 h-4 mb-1" />
          <span>BOM Cost</span>
        </button>
        <button
          onClick={() => setActiveTab('docs')}
          className={`flex-1 flex flex-col items-center justify-center py-2.5 rounded-lg border text-xs font-mono transition-all cursor-pointer ${
            activeTab === 'docs'
              ? 'bg-slate-900 text-indigo-400 border-indigo-800/50'
              : 'border-transparent text-slate-400 hover:text-slate-200 hover:bg-slate-900/40'
          }`}
          id="tab-btn-docs"
        >
          <FileText className="w-4 h-4 mb-1" />
          <span>Docs</span>
        </button>
      </div>

      {/* Main Body */}
      <div className="flex-1 overflow-y-auto p-4 flex flex-col text-slate-300 font-sans" id="cad-tab-content-container">

        {/* Tab 1: CAD Properties Inspector */}
        {activeTab === 'inspector' && (
          <div className="flex flex-col gap-4 h-full" id="inspector-tab">
            <div className="border border-slate-800/60 bg-slate-950/30 p-3 rounded-lg flex items-center gap-2.5 text-xs text-slate-400">
              <Eye className="w-4 h-4 text-cyan-400 shrink-0" />
              <p>Click on cameras (<b>CAM-NW</b>) or sensors directly inside the 3D grid layout to inspect properties and modify placement angles.</p>
            </div>

            {selectedCamera ? (
              <div className="flex flex-col gap-4 border-t border-slate-800 pt-3" id="camera-inspector-settings">
                <div className="flex justify-between items-center">
                  <h3 className="font-mono text-xs font-bold text-cyan-400 uppercase tracking-widest">
                    🎥 CAM Inspector: {selectedCamera.label}
                  </h3>
                  <span className="text-[10px] bg-sky-950 text-cyan-300 px-1.5 py-0.5 rounded font-mono border border-sky-800/50">
                    Active
                  </span>
                </div>

                {/* Pitch field-of-view Camera angle selector (30, 45, 60) */}
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-mono text-slate-400">
                    Vertical Mounting Angle Pitch (Angle)
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {[30, 45, 60].map((deg) => (
                      <button
                        key={deg}
                        onClick={() => handleUpdateCamera({ angle: deg as CameraAngle })}
                        className={`py-1.5 px-2 rounded font-mono text-xs font-bold border transition-colors cursor-pointer ${
                          selectedCamera.angle === deg
                            ? 'bg-cyan-950/55 text-cyan-400 border-cyan-500/50'
                            : 'bg-slate-950 text-slate-400 border-slate-800 hover:text-white hover:bg-slate-800'
                        }`}
                        id={`btn-angle-${deg}`}
                      >
                        {deg}°
                      </button>
                    ))}
                  </div>
                  <div className="text-[10px] text-slate-500 font-mono mt-0.5 leading-relaxed bg-slate-950 p-2 rounded border border-slate-900">
                    {selectedCamera.angle === 30 && '30°: Long range tracker. Focal lens targets deep vehicles up to 20m out.'}
                    {selectedCamera.angle === 45 && '45°: Multi-purpose. Perfect blend of area coverage and license LPR recognition.'}
                    {selectedCamera.angle === 60 && '60°: Wide Immediate footprint. Best suited for close-up incident collision monitoring.'}
                  </div>
                </div>

                {/* Pole height slider */}
                <div className="flex flex-col gap-1.5 mt-2">
                  <div className="flex justify-between text-xs font-mono text-slate-400">
                    <span>Mast Altitude Height (Y)</span>
                    <span className="text-cyan-400 font-bold">{selectedCamera.height.toFixed(1)}m</span>
                  </div>
                  <input
                    type="range"
                    min="4.5"
                    max="8.5"
                    step="0.5"
                    value={selectedCamera.height}
                    onChange={(e) => handleUpdateCamera({ height: parseFloat(e.target.value) })}
                    className="w-full accent-cyan-400 bg-slate-950 h-1.5 rounded-lg cursor-pointer"
                    id="slider-mast-altitude"
                  />
                  <div className="flex justify-between text-[8px] font-mono text-slate-600">
                    <span>4.5m (Min)</span>
                    <span>8.5m (Max)</span>
                  </div>
                </div>

                {/* Azimuth Yaw Tilt angle */}
                <div className="flex flex-col gap-1.5 mt-2">
                  <div className="flex justify-between text-xs font-mono text-slate-400">
                    <span>Horizontal Azimuth Tilt (Yaw)</span>
                    <span className="text-cyan-400 font-bold">{selectedCamera.tilt}°</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="360"
                    step="15"
                    value={selectedCamera.tilt}
                    onChange={(e) => handleUpdateCamera({ tilt: parseInt(e.target.value) })}
                    className="w-full accent-cyan-400 bg-slate-950 h-1.5 rounded-lg cursor-pointer"
                    id="slider-azimuth-tilt"
                  />
                </div>

                {/* Technical stats container */}
                <div className="bg-slate-950/80 border border-slate-800/80 rounded-lg p-2.5 text-xs font-mono leading-relaxed mt-1 flex flex-col gap-1.5">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Lens Aperture:</span>
                    <span className="text-slate-300">f/1.6 VariFocal</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Resolution:</span>
                    <span className="text-slate-300">{selectedCamera.resolution}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Node Footprint Area:</span>
                    <span className="text-teal-400 font-semibold">
                      {(selectedCamera.angle === 30 ? 45.4 : selectedCamera.angle === 45 ? 32.8 : 22.5).toFixed(1)} m²
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Estimated Unit Cost:</span>
                    <span className="text-teal-400">${selectedCamera.cost}</span>
                  </div>
                </div>
              </div>
            ) : selectedSensor ? (
              <div className="flex flex-col gap-4 border-t border-slate-800 pt-3" id="sensor-inspector-settings">
                <div className="flex justify-between items-center">
                  <h3 className="font-mono text-xs font-bold text-teal-400 uppercase tracking-widest">
                    ⚙️ SENS Inspector: {selectedSensor.label}
                  </h3>
                  <span className="text-[10px] bg-teal-980 text-teal-300 px-1.5 py-0.5 rounded font-mono border border-teal-800/60">
                    Active
                  </span>
                </div>

                {/* Sensor Type */}
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-mono text-slate-400">Sensor Architecture Category</label>
                  <select
                    value={selectedSensor.type}
                    onChange={(e) => handleUpdateSensor({ type: e.target.value as any })}
                    className="bg-slate-950 border border-slate-800 rounded p-1.5 text-xs font-mono text-teal-300 cursor-pointer focus:border-teal-500 outline-none"
                    id="select-sensor-type"
                  >
                    <option value="radar">Doppler MicroRadar (24GHz)</option>
                    <option value="ultrasonic">Ultrasonic Transmitter</option>
                    <option value="inductive_loop">Inductive Ground Loop Coil</option>
                  </select>
                </div>

                {/* Distance From stop line */}
                <div className="flex flex-col gap-1.5 mt-2">
                  <div className="flex justify-between text-xs font-mono text-slate-400">
                    <span>Position back from Stopline</span>
                    <span className="text-teal-400 font-bold">{selectedSensor.distanceFromStopLine}m</span>
                  </div>
                  <input
                    type="range"
                    min="1"
                    max="18"
                    step="1"
                    value={selectedSensor.distanceFromStopLine}
                    onChange={(e) => handleUpdateSensor({ distanceFromStopLine: parseInt(e.target.value) })}
                    className="w-full accent-teal-400 bg-slate-950 h-1.5 rounded-lg cursor-pointer"
                    id="slider-sensor-back-pos"
                  />
                </div>

                {/* Sensor Range */}
                <div className="flex flex-col gap-1.5 mt-2">
                  <div className="flex justify-between text-xs font-mono text-slate-400">
                    <span>Active Detection Range (Radius)</span>
                    <span className="text-teal-400 font-bold">{selectedSensor.range}m</span>
                  </div>
                  <input
                    type="range"
                    min="3"
                    max="16"
                    step="1"
                    value={selectedSensor.range}
                    onChange={(e) => handleUpdateSensor({ range: parseInt(e.target.value) })}
                    className="w-full accent-teal-400 bg-slate-950 h-1.5 rounded-lg cursor-pointer"
                    id="slider-sensor-range"
                  />
                </div>

                {/* Sampling speed Frequency Hz */}
                <div className="flex flex-col gap-1.5 mt-2">
                  <div className="flex justify-between text-xs font-mono text-slate-400">
                    <span>Sampling Sampling Frequency</span>
                    <span className="text-teal-400 font-bold">{selectedSensor.frequency} Hz</span>
                  </div>
                  <input
                    type="range"
                    min="1"
                    max="20"
                    step="1"
                    value={selectedSensor.frequency}
                    onChange={(e) => handleUpdateSensor({ frequency: parseInt(e.target.value) })}
                    className="w-full accent-teal-400 bg-slate-950 h-1.5 rounded-lg cursor-pointer"
                    id="slider-sensor-freq"
                  />
                </div>
              </div>
            ) : (
              <div className="text-center py-10" id="empty-inspector-state">
                <p className="text-slate-500 font-mono text-xs">NO CAD NODE HIGHLIGHTED</p>
                <div className="mt-4 flex flex-col gap-2">
                  <span className="text-[10px] text-slate-600 font-mono">Select CAM or SENS Node to view properties</span>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Tab 2: IoT Simulation Deck */}
        {activeTab === 'sim' && (
          <div className="flex flex-col gap-4" id="simulation-tab">
            <h3 className="font-mono text-xs font-bold text-amber-500 uppercase tracking-widest border-b border-slate-800 pb-2">
              🚨 Traffic Scenario Simulator
            </h3>
            <p className="text-xs text-slate-400 leading-relaxed font-mono">
              Incorporate environmental triggers to test the smart telemetry routing to Police dispatchers and Hospitals.
            </p>

            {/* Scenario selector buttons */}
            <div className="flex flex-col gap-2.5 mt-2" id="scenarios-control-deck">
              {/* NORMAL SCENARIO */}
              <button
                onClick={() => setScenario('normal')}
                className={`flex items-center gap-3 p-3 rounded-lg border text-left cursor-pointer transition-colors ${
                  activeScenario === 'normal'
                    ? 'border-green-500 bg-green-950/20 text-green-300'
                    : 'border-slate-800 bg-slate-950 text-slate-400 hover:text-slate-200 hover:bg-slate-900/60'
                }`}
                id="btn-scen-normal"
              >
                <CheckCircle className={`w-5 h-5 shrink-0 ${activeScenario === 'normal' ? 'text-green-400 animate-pulse' : 'text-slate-500'}`} />
                <div className="font-mono text-[11px] leading-tight flex-1">
                  <p className="font-bold">NORMAL CYCLE STATE</p>
                  <p className="text-[10px] opacity-70 mt-0.5">Lanes open with regular traffic lights progression.</p>
                </div>
              </button>

              {/* HEAVY TRAFFIC -> POLICE SIGNAL */}
              <button
                onClick={() => setScenario('heavy')}
                className={`flex items-center gap-3 p-3 rounded-lg border text-left cursor-pointer transition-colors ${
                  activeScenario === 'heavy'
                    ? 'border-amber-500 bg-amber-950/20 text-amber-300'
                    : 'border-slate-800 bg-slate-950 text-slate-400 hover:text-slate-200 hover:bg-slate-900/60'
                }`}
                id="btn-scen-heavy"
              >
                <Shield className={`w-5 h-5 shrink-0 ${activeScenario === 'heavy' ? 'text-amber-400 animate-bounce' : 'text-slate-500'}`} />
                <div className="font-mono text-[11px] leading-tight flex-1">
                  <p className="font-bold">HEAVY CONGESTION ALERT</p>
                  <p className="text-[10px] opacity-70 mt-0.5">Triggers high vehicle queues. Automatic telemetry sent to local Police Station.</p>
                </div>
              </button>

              {/* ACCIDENT EMERGENCIES -> HOSPITAL CALL */}
              <button
                onClick={() => setScenario('accident')}
                className={`flex items-center gap-3 p-3 rounded-lg border text-left cursor-pointer transition-colors ${
                  activeScenario === 'accident'
                    ? 'border-red-500 bg-red-950/20 text-red-300'
                    : 'border-slate-800 bg-slate-950 text-slate-400 hover:text-slate-200 hover:bg-slate-900/60'
                }`}
                id="btn-scen-accident"
              >
                <Heart className={`w-5 h-5 shrink-0 ${activeScenario === 'accident' ? 'text-red-400 animate-pulse' : 'text-slate-500'}`} />
                <div className="font-mono text-[11px] leading-tight flex-1">
                  <p className="font-bold">ROAD ACCIDENT COLLISION</p>
                  <p className="text-[10px] opacity-70 mt-0.5">Sensors identify impact. Transmits urgent telemetry packages to City Hospital.</p>
                </div>
              </button>

              {/* STUCK AMBULANCE -> CONGESTION FLUSH */}
              <button
                onClick={() => setScenario('ambulance')}
                className={`flex items-center gap-3 p-3 rounded-lg border text-left cursor-pointer transition-colors ${
                  activeScenario === 'ambulance'
                    ? 'border-cyan-500 bg-cyan-950/20 text-cyan-300'
                    : 'border-slate-800 bg-slate-950 text-slate-400 hover:text-slate-200 hover:bg-slate-900/60'
                }`}
                id="btn-scen-ambulance"
              >
                <Truck className={`w-5 h-5 shrink-0 ${activeScenario === 'ambulance' ? 'text-cyan-400 animate-pulse' : 'text-slate-500'}`} />
                <div className="font-mono text-[11px] leading-tight flex-1">
                  <p className="font-bold">AMBULANCE TRAPPED BLOCK</p>
                  <p className="text-[10px] opacity-70 mt-0.5">Junction overrides timers, holds other lanes red, flushes trapped lane obstacles.</p>
                </div>
              </button>
            </div>

            {/* Current Active Alerts log */}
            <div className="mt-3 border border-slate-800 rounded-lg p-3 bg-slate-950/50" id="sec-sim-telemetry">
              <h4 className="text-[10px] font-mono font-bold tracking-wider uppercase text-slate-400 flex items-center justify-between mb-1.5">
                <span>🛰️ Active Signal Telemetry Pipeline</span>
                <span className="w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse" />
              </h4>

              {activeScenario === 'normal' && (
                <div className="text-[10px] font-mono text-slate-500 leading-normal" id="sim-log-normal">
                  No critical telemetry events. Sensors reporting operational states (10Hz).
                </div>
              )}

              {activeScenario === 'heavy' && (
                <div className="text-[10px] font-mono text-slate-350 flex flex-col gap-1" id="sim-log-heavy">
                  <p className="text-amber-400 font-bold">⚠️ ALERT #AL-9982 REGISTERED</p>
                  <p>Source: CAM-NE (45°), SENS-L0 (Radar)</p>
                  <p>Queue Length: 18.5 meters (CRITICAL_BACKUP)</p>
                  <p className="mt-1 text-slate-250 border-l-2 border-amber-600 pl-1.5 py-0.5 bg-amber-950/30">
                    POLICE DISPATCH SIGNAL SENT -- Routing Police Patrol Unit #104 to manage roundabout gridlock.
                  </p>
                </div>
              )}

              {activeScenario === 'accident' && (
                <div className="text-[10px] font-mono text-slate-350 flex flex-col gap-1" id="sim-log-accident">
                  <p className="text-red-400 font-bold">🚨 INCIDENT ALERT #INC-441-A</p>
                  <p>Location: Junction Center grid (X:-0.5, Z:1.2)</p>
                  <p>Collision Severity Index: 0.82 (High G-force Impact)</p>
                  <p className="mt-1 text-slate-250 border-l-2 border-red-600 pl-1.5 py-0.5 bg-red-950/30">
                    HOSPITAL ER UPLINK COMPLETE. Sent dispatch metadata for Ambulance #12. Medical crews prepared.
                  </p>
                </div>
              )}

              {activeScenario === 'ambulance' && (
                <div className="text-[10px] font-mono text-slate-350 flex flex-col gap-1" id="sim-log-ambulance">
                  <p className="text-cyan-400 font-bold">⚡ Priority Override Trigger Active</p>
                  <p>Device Signature: AMB-911-REGISTERED</p>
                  <p>Current Speed: 14 km/h (Trapped queue)</p>
                  <p className="mt-1 text-slate-250 border-l-2 border-cyan-600 pl-1.5 py-0.5 bg-cyan-950/30">
                    GREEN LIGHT OVERRIDE EMITTED. Holding conflict lanes red (3, 2, 0). Opening lane 1 (Westbound AMB path) to flow gridlock out.
                  </p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Tab 3: Bill of Materials (BOM) */}
        {activeTab === 'bom' && (
          <div className="flex flex-col gap-4" id="bom-tab">
            <div className="flex justify-between items-end border-b border-slate-800 pb-2">
              <h3 className="font-mono text-xs font-bold text-emerald-400 uppercase tracking-widest">
                📊 Equipment BOM Costing
              </h3>
              <span className="text-xs font-mono font-bold text-slate-400">Total Junction Estimate</span>
            </div>

            {/* Cost Hero widget */}
            <div className="bg-gradient-to-br from-slate-950 to-slate-900 border border-slate-850 p-4 rounded-xl flex items-center justify-between shadow-inner" id="bom-hero-cost">
              <div>
                <span className="text-[10px] font-mono uppercase text-slate-500 font-bold">Total Budget Requirement</span>
                <p className="font-mono text-2xl font-black text-emerald-400 tracking-tight mt-0.5">
                  ${totalProjectCost.toLocaleString()}
                </p>
              </div>
              <DollarSign className="w-8 h-8 text-emerald-500/25 shrink-0" />
            </div>

            {/* List of items */}
            <p className="text-[11px] font-mono text-slate-500 uppercase font-bold tracking-wider mt-1">Design Materials Details</p>
            <div className="flex flex-col gap-2 max-h-[170px] overflow-y-auto pr-1" id="bom-items-grid">
              {bomItems.map((item) => (
                <div key={item.id} className="bg-slate-950/60 border border-slate-850 p-2 rounded-lg flex justify-between items-center text-xs font-mono">
                  <div className="flex-1 min-w-0 pr-2">
                    <p className="font-bold text-slate-300 truncate">{item.name}</p>
                    <p className="text-[10px] text-slate-500 truncate">{item.manufacturer}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-slate-300 font-bold">x{item.quantity}</p>
                    <p className="text-[10px] text-emerald-400 font-semibold">${(item.unitCost * item.quantity).toLocaleString()}</p>
                  </div>
                </div>
              ))}
            </div>

            {/* Note cost analysis */}
            <p className="text-[10px] font-mono text-slate-500 leading-normal bg-slate-950 p-2 rounded border border-slate-900">
              Note: This is an estimated procurement list based on standard physical smart junction layouts. Adjusting pole heights or removing/adding camera counts in the CAD environment will dynamically shift the total budget needs.
            </p>
          </div>
        )}

        {/* Tab 4: CAD Docs & Project Spec */}
        {activeTab === 'docs' && (
          <div className="flex flex-col gap-3.5" id="docs-tab">
            <h3 className="font-mono text-xs font-bold text-indigo-400 uppercase tracking-widest border-b border-slate-800 pb-2">
              📄 System Architecture Description
            </h3>

            <div className="flex flex-col gap-2.5 text-xs font-mono leading-relaxed" id="docs-telemetry-protocol">
              <div className="border border-slate-800 p-2.5 bg-slate-950/30 rounded-lg">
                <p className="font-bold text-slate-200">Angle 1: 30° Camera Mounts</p>
                <p className="text-slate-450 text-[11px] mt-0.5">Installed on high 8m positions. Projects narrow focal-cone deep into approach highways. Identifies approaching accidents or backups early before they reach the main junction merge.</p>
              </div>

              <div className="border border-slate-800 p-2.5 bg-slate-950/30 rounded-lg">
                <p className="font-bold text-slate-200">Angle 2: 45° Camera Mounts</p>
                <p className="text-slate-450 text-[11px] mt-0.5">Installed on balanced 6.5m post arms. Balances overall visual lane perspective, enabling continuous vehicle counting and LPR License Plate metadata extraction.</p>
              </div>

              <div className="border border-slate-800 p-2.5 bg-slate-950/30 rounded-lg">
                <p className="font-bold text-slate-200">Angle 3: 60° Camera Mounts</p>
                <p className="text-slate-450 text-[11px] mt-0.5">Installed on steep vertical axes looking directly beneath the poles. Optimizes detection of immediate pedestrian crossing safety, and emergency vehicle lane blocks.</p>
              </div>

              <div className="border border-slate-800 p-2.5 bg-slate-950/30 rounded-lg">
                <p className="font-bold text-slate-200">Radar & Ultrasonic Sweeps</p>
                <p className="text-slate-450 text-[11px] mt-0.5">Placed under tarmac or on low structures near stop lines. Constantly measures queue backs up to 15m. If high backup triggers alongside camera images, immediate alerts stream server-side.</p>
              </div>
            </div>
          </div>
        )}

      </div>

      {/* Footer Actions Panel */}
      <div className="p-4 border-t border-slate-800 bg-slate-950 shrink-0 gap-2 flex flex-col" id="cad-sidebar-footer">
        <button
          onClick={handleExportReport}
          className="w-full py-2.5 bg-gradient-to-r from-sky-600 to-cyan-600 hover:from-sky-500 hover:to-cyan-500 text-white font-bold text-xs font-mono uppercase tracking-widest rounded-lg transition-transform flex items-center justify-center gap-2 cursor-pointer shadow"
          id="btn-export-technical-cad"
        >
          <FileText className="w-4 h-4" />
          <span>Export Blueprint Specs</span>
        </button>
        <div className="text-center text-[9px] font-mono text-slate-600 uppercase select-none">
          Smart Junction CAD v1.0.4
        </div>
      </div>
    </div>
  );
}
