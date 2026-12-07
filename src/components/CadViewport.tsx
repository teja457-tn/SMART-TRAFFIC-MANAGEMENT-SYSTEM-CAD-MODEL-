/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useRef, useState, useEffect } from 'react';
import { CameraNode, SensorNode, Vehicle, TrafficLight, ViewMode, RenderMode, CadViewSettings } from '../types';
import { RotateCw, Compass, ZoomIn, ZoomOut, Maximize2, Layers, Grid, Sliders, Info, ShieldAlert } from 'lucide-react';

interface CadViewportProps {
  cameras: CameraNode[];
  sensors: SensorNode[];
  vehicles: Vehicle[];
  trafficLights: TrafficLight[];
  settings: CadViewSettings;
  setSettings: React.Dispatch<React.SetStateAction<CadViewSettings>>;
  selectedNodeId: string | null;
  setSelectedNodeId: (id: string | null) => void;
  activeScenario: 'normal' | 'heavy' | 'accident' | 'ambulance';
}

export default function CadViewport({
  cameras,
  sensors,
  vehicles,
  trafficLights,
  settings,
  setSettings,
  selectedNodeId,
  setSelectedNodeId,
  activeScenario
}: CadViewportProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [dims, setDims] = useState({ width: 600, height: 480 });
  const [hoverNode, setHoverNode] = useState<{ id: string; label: string; x: number; y: number; details: string[] } | null>(null);

  // Update viewport dimensions on resize
  useEffect(() => {
    if (!containerRef.current) return;
    const resizeObserver = new ResizeObserver((entries) => {
      for (let entry of entries) {
        setDims({
          width: Math.max(400, entry.contentRect.width),
          height: Math.max(350, entry.contentRect.height)
        });
      }
    });
    resizeObserver.observe(containerRef.current);
    return () => resizeObserver.disconnect();
  }, []);

  const centerX = dims.width / 2;
  const centerY = dims.height / 2;
  const { zoom, rotateY, rotateX, showGrid, showDimensions, showFovCones, showSensorSweeps, renderMode, viewMode } = settings;

  // 3D Orthographic Projection function
  // Model Space: X: -35 to 35m (E/W Road), Z: -35 to 35m (N/S Road), Y: 0 to 12m (Vertical Height)
  const project = (x: number, y: number, z: number) => {
    const radY = (rotateY * Math.PI) / 180;
    const radX = (rotateX * Math.PI) / 180;

    // Rotate around Y-axis (Yaw offset)
    const x1 = x * Math.cos(radY) - z * Math.sin(radY);
    const z1 = x * Math.sin(radY) + z * Math.cos(radY);
    const y1 = y;

    // Rotate around X-axis (Pitch tilt)
    const x2 = x1;
    const y2 = y1 * Math.cos(radX) - z1 * Math.sin(radX);
    const z2 = y1 * Math.sin(radX) + z1 * Math.cos(radX);

    // Coordinate conversion to screen pixel coordinates
    const screenX = centerX + x2 * zoom;
    const screenY = centerY - y2 * zoom; // Invert Y since screen 0 is top

    return { x: screenX, y: screenY, zDepth: z2 };
  };

  // Mouse Handlers for 3D Orbit Dragging
  const handleMouseDown = (e: React.MouseEvent) => {
    if ((e.target as HTMLElement).closest('.cad-control-btn')) return;
    setIsDragging(true);
    setDragStart({ x: e.clientX, y: e.clientY });
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging) return;
    const dx = e.clientX - dragStart.x;
    const dy = e.clientY - dragStart.y;

    setSettings((prev) => {
      // Prevent horizontal rotation lock in orthographic standard views for user convenience
      const newY = (prev.rotateY + dx * 0.4) % 360;
      const newX = Math.max(10, Math.min(85, prev.rotateX - dy * 0.4));
      return {
        ...prev,
        rotateY: newY,
        rotateX: newX,
        viewMode: 'isometric' // Switch to custom orbit if dragged
      };
    });

    setDragStart({ x: e.clientX, y: e.clientY });
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  // Preset Views setter
  const setPresetView = (view: ViewMode) => {
    switch (view) {
      case 'isometric':
        setSettings((prev) => ({ ...prev, viewMode: 'isometric', rotateY: 45, rotateX: 35 }));
        break;
      case 'top':
        setSettings((prev) => ({ ...prev, viewMode: 'top', rotateY: 0, rotateX: 89.9 }));
        break;
      case 'front':
        setSettings((prev) => ({ ...prev, viewMode: 'front', rotateY: 0, rotateX: 10 }));
        break;
      case 'side':
        setSettings((prev) => ({ ...prev, viewMode: 'side', rotateY: 90, rotateX: 10 }));
        break;
    }
  };

  // Grid Plane Generator (Y=0)
  const renderGridLines = () => {
    if (!showGrid) return null;
    const lines: React.ReactElement[] = [];
    const step = 5; // grid interval in meters
    const bound = 30; // maximum range of roads

    // Lines parallel to Z axis (increasing X)
    for (let x = -bound; x <= bound; x += step) {
      const p1 = project(x, 0, -bound);
      const p2 = project(x, 0, bound);
      lines.push(
        <line
          key={`grid-x-${x}`}
          x1={p1.x}
          y1={p1.y}
          x2={p2.x}
          y2={p2.y}
          stroke={x === 0 ? 'rgba(56, 189, 248, 0.25)' : 'rgba(51, 65, 85, 0.15)'}
          strokeWidth={x === 0 ? 1.5 : 1}
          id={`grid-x-line-${x}`}
        />
      );
    }

    // Lines parallel to X axis (increasing Z)
    for (let z = -bound; z <= bound; z += step) {
      const p1 = project(-bound, 0, z);
      const p2 = project(bound, 0, z);
      lines.push(
        <line
          key={`grid-z-${z}`}
          x1={p1.x}
          y1={p1.y}
          x2={p2.x}
          y2={p2.y}
          stroke={z === 0 ? 'rgba(56, 189, 248, 0.25)' : 'rgba(51, 65, 85, 0.15)'}
          strokeWidth={z === 0 ? 1.5 : 1}
          id={`grid-z-line-${z}`}
        />
      );
    }

    return lines;
  };

  // Draw Roads and Markings (Stop lines, divider lines)
  const drawRoadLayout = () => {
    const isWire = renderMode === 'wireframe';

    // Primary coordinates in meters
    // Road widths: 10m total (each lane is 5m)
    const cornersEastWest = [
      project(-35, 0, -5),
      project(35, 0, -5),
      project(35, 0, 5),
      project(-35, 0, 5)
    ];

    const cornersNorthSouth = [
      project(-5, 0, -35),
      project(5, 0, -35),
      project(5, 0, 35),
      project(-5, 0, 35)
    ];

    const stopLines = [
      // Eastbound stop line (X = -5) on lane Z in [0, 5]
      { p1: project(-5, 0, 0), p2: project(-5, 0, 5), name: 'Eastbound Lane' },
      // Westbound stop line (X = 5) on lane Z in [-5, 0]
      { p1: project(5, 0, -5), p2: project(5, 0, 0), name: 'Westbound Lane' },
      // Northbound stop line (Z = -5) on lane X in [0, 5]
      { p1: project(0, 0, -5), p2: project(5, 0, -5), name: 'Northbound Lane' },
      // Southbound stop line (Z = 5) on lane X in [-5, 0]
      { p1: project(-5, 0, 5), p2: project(0, 0, 5), name: 'Southbound Lane' }
    ];

    // Divider dashed markings
    const dividers = [
      // West road dividing line
      { p1: project(-35, 0, 0), p2: project(-5, 0, 0) },
      // East road dividing line
      { p1: project(5, 0, 0), p2: project(35, 0, 0) },
      // South road dividing line
      { p1: project(0, 0, 5), p2: project(0, 0, 35) },
      // North road dividing line
      { p1: project(0, 0, -35), p2: project(0, 0, -5) }
    ];

    return (
      <g id="cad-road-layout">
        {/* Road Surface */}
        <polygon
          points={cornersEastWest.map(p => `${p.x},${p.y}`).join(' ')}
          fill={isWire ? 'none' : 'rgba(15, 23, 42, 0.45)'}
          stroke="#475569"
          strokeWidth={1.5}
          id="road-east-west-surface"
        />
        <polygon
          points={cornersNorthSouth.map(p => `${p.x},${p.y}`).join(' ')}
          fill={isWire ? 'none' : 'rgba(15, 23, 42, 0.45)'}
          stroke="#475569"
          strokeWidth={1.5}
          id="road-north-south-surface"
        />

        {/* Intersection center clean pad */}
        {!isWire && (
          <polygon
            points={[
              project(-5, 0, -5),
              project(5, 0, -5),
              project(5, 0, 5),
              project(-5, 0, 5)
            ].map(p => `${p.x},${p.y}`).join(' ')}
            fill="rgba(30, 41, 59, 0.5)"
            id="intersection-center-pad"
          />
        )}

        {/* Dividers */}
        {dividers.map((div, i) => (
          <line
            key={`div-${i}`}
            x1={div.p1.x}
            y1={div.p1.y}
            x2={div.p2.x}
            y2={div.p2.y}
            stroke="#eab308"
            strokeDasharray="6,4"
            strokeWidth={1.5}
            id={`divider-line-${i}`}
          />
        ))}

        {/* Lane stop lines */}
        {stopLines.map((st, i) => (
          <line
            key={`stop-${i}`}
            x1={st.p1.x}
            y1={st.p1.y}
            x2={st.p2.x}
            y2={st.p2.y}
            stroke="#f8fafc"
            strokeWidth={2.5}
            id={`stop-line-${i}`}
          />
        ))}
      </g>
    );
  };

  // Draw CAD dimensions and measurements text overlays
  const drawDimensionMarkings = () => {
    if (!showDimensions) return null;

    // Dimension lines list
    // Syntax: start coords, end coords, text anchor/offset direction, label
    const dimensions = [
      {
        x1: -5, y1: 0, z1: -8,
        x2: 5, y2: 0, z2: -8,
        textOffset: -12,
        label: 'Junction Crossing: 10.00m',
        color: '#38bdf8'
      },
      {
        x1: -8, y1: 0, z1: -5,
        x2: -8, y2: 0, z2: 5,
        textOffset: -12,
        label: 'Road Width: 10.00m',
        color: '#38bdf8'
      },
      {
        x1: -5, y1: 0, z1: 2.5,
        x2: -5, y2: 0, z2: 5.0,
        textOffset: 12,
        label: 'Lane: 2.50m (Typ.)',
        color: '#0d9488'
      },
      // Pole NE vertical dimension helper
      {
        x1: 6, y1: 0, z1: -6,
        x2: 6, y2: 6.5, z2: -6,
        textOffset: 15,
        label: 'Pole Clearance: 6.50m',
        color: '#f43f5e'
      }
    ];

    // Marker arrows definition is in <defs> in main SVG
    return (
      <g id="cad-dimensions-group">
        {dimensions.map((dim, i) => {
          const pt1 = project(dim.x1, dim.y1, dim.z1);
          const pt2 = project(dim.x2, dim.y2, dim.z2);

          // Get angle to orient text neatly or display horizontally
          const midX = (pt1.x + pt2.x) / 2;
          const midY = (pt1.y + pt2.y) / 2;

          return (
            <g key={`dim-${i}`} className="text-[10px] font-mono leading-none">
              {/* Leader extension lines */}
              <line
                x1={pt1.x}
                y1={pt1.y}
                x2={pt1.x}
                y2={pt1.y - 3}
                stroke={dim.color}
                strokeWidth={0.5}
                strokeOpacity={0.6}
              />
              <line
                x1={pt2.x}
                y1={pt2.y}
                x2={pt2.x}
                y2={pt2.y - 3}
                stroke={dim.color}
                strokeWidth={0.5}
                strokeOpacity={0.6}
              />
              {/* Double-headed arrow line */}
              <line
                x1={pt1.x}
                y1={pt1.y}
                x2={pt2.x}
                y2={pt2.y}
                stroke={dim.color}
                strokeWidth={1}
                markerStart="url(#dimension-arrow-start)"
                markerEnd="url(#dimension-arrow-end)"
                id={`dim-arrow-line-${i}`}
              />
              {/* Background pill for text for high readability */}
              <rect
                x={midX - dim.label.length * 2.7 - 2}
                y={midY - 14 + dim.textOffset / 4}
                width={dim.label.length * 5.4 + 4}
                height={12}
                fill="#0f172a"
                rx={2}
                stroke={dim.color}
                strokeWidth={0.5}
                strokeOpacity={0.4}
              />
              <text
                x={midX}
                y={midY - 5 + dim.textOffset / 4}
                fill={dim.color}
                textAnchor="middle"
                className="font-semibold select-none"
              >
                {dim.label}
              </text>
            </g>
          );
        })}
      </g>
    );
  };

  // Calculate Camera Footprint shape on the Y=0 plane
  // Depending on mounting corner and selected pitch angle (30, 45, 60)
  const renderCameraCones = () => {
    if (!showFovCones) return null;

    return (
      <g id="cad-camera-cones">
        {cameras.map((cam) => {
          if (cam.status === 'disabled') return null;

          // Determine base mounting pole coordinates (meters)
          let poleX = 6;
          let poleZ = -6;
          let dirX = -1; // facing towards intersection
          let dirZ = 1;

          if (cam.corner === 'North-West') { poleX = -6; poleZ = -6; dirX = 1; dirZ = 1; }
          else if (cam.corner === 'North-East') { poleX = 6; poleZ = -6; dirX = -1; dirZ = 1; }
          else if (cam.corner === 'South-West') { poleX = -6; poleZ = 6; dirX = 1; dirZ = -1; }
          else if (cam.corner === 'South-East') { poleX = 6; poleZ = 6; dirX = -1; dirZ = -1; }

          // Camera sits at poleX, height, poleZ (slightly offset by 1m towards center representing outreach arm)
          const camX = poleX + dirX * 1;
          const camY = cam.height;
          const camZ = poleZ + dirZ * 1;

          // Project dynamic footprint coordinates on the road (Y=0) based on camera pitch angle
          // Pitch 30 is shallow (looks far down the lane)
          // Pitch 60 is steep (looks straight down close to pole)
          let reachDist = 0;
          let spreadWidthNear = 3;
          let spreadWidthFar = 8;
          let focalColor = 'rgba(16, 185, 129, 0.12)';
          let outlineColor = '#10b981';

          if (cam.angle === 30) {
            reachDist = 20; // far range
            spreadWidthNear = 2.5;
            spreadWidthFar = 9.5;
          } else if (cam.angle === 45) {
            reachDist = 12; // medium range
            spreadWidthNear = 3.5;
            spreadWidthFar = 7.5;
          } else if (cam.angle === 60) {
            reachDist = 5.5; // close range vertical
            spreadWidthNear = 4.5;
            spreadWidthFar = 5.5;
          }

          // If camera is alerting (e.g. heavy traffic or accident or stuck ambulance in view), turn footprint orange/red and pulse
          if (cam.status === 'alerting') {
            focalColor = 'rgba(239, 68, 68, 0.22)';
            outlineColor = '#ef4444';
          }

          // Define trapezoid footprint path in 3D centered along target direction
          // Let's assume camera targets along its respective lane:
          // NW camera targets Southbound lane (moving -Z to +Z, situated around X = -2.5) or Eastbound lane
          // Let's model a 3D trapezoid projected onto Y=0 plane
          const ftNear1 = { x: camX + dirX * 1.5 - spreadWidthNear / 2, y: 0, z: camZ + dirZ * 1.5 - spreadWidthNear / 2 };
          const ftNear2 = { x: camX + dirX * 1.5 + spreadWidthNear / 2, y: 0, z: camZ + dirZ * 1.5 + spreadWidthNear / 2 };
          const ftFar1 = { x: camX + dirX * reachDist + spreadWidthFar / 2 * dirZ, y: 0, z: camZ + dirZ * reachDist - spreadWidthFar / 2 * dirX };
          const ftFar2 = { x: camX + dirX * reachDist - spreadWidthFar / 2 * dirZ, y: 0, z: camZ + dirZ * reachDist + spreadWidthFar / 2 * dirX };

          const pCam = project(camX, camY, camZ);
          const pNear1 = project(ftNear1.x, ftNear1.y, ftNear1.z);
          const pNear2 = project(ftNear2.x, ftNear2.y, ftNear2.z);
          const pFar1 = project(ftFar1.x, ftFar1.y, ftFar1.z);
          const pFar2 = project(ftFar2.x, ftFar2.y, ftFar2.z);

          const isSelected = selectedNodeId === cam.id;

          return (
            <g key={`cone-${cam.id}`} id={`fov-cone-${cam.id}`}>
              {/* 3D projection pyramid outline wires */}
              <line x1={pCam.x} y1={pCam.y} x2={pNear1.x} y2={pNear1.y} stroke={outlineColor} strokeWidth={0.5} strokeOpacity={0.4} />
              <line x1={pCam.x} y1={pCam.y} x2={pNear2.x} y2={pNear2.y} stroke={outlineColor} strokeWidth={0.5} strokeOpacity={0.4} />
              <line x1={pCam.x} y1={pCam.y} x2={pFar1.x} y2={pFar1.y} stroke={outlineColor} strokeWidth={0.5} strokeOpacity={0.4} />
              <line x1={pCam.x} y1={pCam.y} x2={pCam.x} y2={pFar2.y} stroke={outlineColor} strokeWidth={0.5} strokeOpacity={0.4} />

              {/* Trapezoid footprint footprint shape */}
              <polygon
                points={`${pNear1.x},${pNear1.y} ${pNear2.x},${pNear2.y} ${pFar1.x},${pFar1.y} ${pFar2.x},${pFar2.y}`}
                fill={focalColor}
                stroke={outlineColor}
                strokeWidth={isSelected ? 2 : 1}
                strokeDasharray={isSelected ? 'none' : '4,3'}
                className="transition-colors duration-300"
                id={`fov-footprint-poly-${cam.id}`}
              />

              {/* FOV Annotation indicator */}
              <text
                x={pFar1.x + (pFar2.x - pFar1.x) / 2}
                y={pFar1.y + (pFar2.y - pFar1.y) / 2}
                fill={outlineColor}
                className="text-[9px] font-mono font-bold fill-current opacity-80"
                textAnchor="middle"
              >
                FOV {cam.angle}° {cam.status === 'alerting' ? '⚠️ ACTV' : ''}
              </text>
            </g>
          );
        })}
      </g>
    );
  };

  // Draw Radar/Ultrasonic sensor detection sweeps on lane level
  const renderSensorSweeps = () => {
    if (!showSensorSweeps) return null;

    return (
      <g id="cad-sensor-sweeps">
        {sensors.map((sens) => {
          if (sens.status === 'disabled') return null;

          // Determine sensor coordinates based on Lane ID & distanceFromStopLine
          let senX = 0;
          let senZ = 0;

          // Recall Lane assignments:
          // Lane 0: Eastbound (flow: -30 to +30, target stop line X = -5, lane sits on Z = 2.5)
          // Lane 1: Westbound (flow: +30 to -30, target stop line X = 5, lane sits on Z = -2.5)
          // Lane 2: Northbound (flow: -30 to +30, target stop line Z = -5, lane sits on X = 2.5)
          // Lane 3: Southbound (flow: +30 to -30, target stop line Z = 5, lane sits on X = -2.5)
          if (sens.laneId === 0) {
            senX = -5 - sens.distanceFromStopLine;
            senZ = 2.5;
          } else if (sens.laneId === 1) {
            senX = 5 + sens.distanceFromStopLine;
            senZ = -2.5;
          } else if (sens.laneId === 2) {
            senX = 2.5;
            senZ = -5 - sens.distanceFromStopLine;
          } else if (sens.laneId === 3) {
            senX = -2.5;
            senZ = 5 + sens.distanceFromStopLine;
          }

          const pt = project(senX, 0, senZ);

          // Render range sweep circle: project a 3D circle flat on Y=0
          const sweepPoints: string[] = [];
          const r = sens.range;

          for (let th = 0; th <= 360; th += 30) {
            const rad = (th * Math.PI) / 180;
            const pCircle = project(senX + r * Math.cos(rad), 0, senZ + r * Math.sin(rad));
            sweepPoints.push(`${pCircle.x},${pCircle.y}`);
          }

          const hasSelected = selectedNodeId === sens.id;
          const isAlert = sens.status === 'alerting';
          const drawColor = isAlert ? '#ef4444' : hasSelected ? '#38bdf8' : '#0d9488';
          const fillColor = isAlert ? 'rgba(239, 68, 68, 0.08)' : 'rgba(13, 148, 136, 0.03)';

          return (
            <g key={`sweep-${sens.id}`} id={`sensor-sweep-${sens.id}`}>
              {/* Sweep Area */}
              <polygon
                points={sweepPoints.join(' ')}
                fill={fillColor}
                stroke={drawColor}
                strokeWidth={hasSelected ? 1.5 : 0.8}
                strokeDasharray="2,2"
              />
              {/* Core Sensor Dot */}
              <circle
                cx={pt.x}
                cy={pt.y}
                r={4}
                fill={isAlert ? '#ef4444' : '#06b6d4'}
                className={isAlert ? 'animate-ping' : ''}
              />
              <circle
                cx={pt.x}
                cy={pt.y}
                r={3}
                fill={isAlert ? '#b91c1c' : '#0d9488'}
                stroke="#fff"
                strokeWidth={0.5}
                className="cursor-pointer"
                onClick={() => setSelectedNodeId(sens.id)}
                id={`sensor-node-dot-${sens.id}`}
              />
              {/* Hover label */}
              {isAlert && (
                <text
                  x={pt.x}
                  y={pt.y - 8}
                  fill="#ef4444"
                  className="text-[8px] font-mono font-bold bg-slate-950 animate-pulse fill-current"
                  textAnchor="middle"
                >
                  SENS TRIG
                </text>
              )}
            </g>
          );
        })}
      </g>
    );
  };

  // Draw Camera Poles and Traffic Lights masts in 3D
  const renderPolesAndHardware = () => {
    const isWire = renderMode === 'wireframe';

    // 4 Corner Poles
    const poles = [
      { id: 'pole-nw', x: -6, z: -6, label: 'NW Pole', corners: 'North-West' },
      { id: 'pole-ne', x: 6, z: -6, label: 'NE Pole', corners: 'North-East' },
      { id: 'pole-se', x: 6, z: 6, label: 'SE Pole', corners: 'South-East' },
      { id: 'pole-sw', x: -6, z: 6, label: 'SW Pole', corners: 'South-West' }
    ];

    return (
      <g id="cad-hardware-poles">
        {poles.map((pole) => {
          const base = project(pole.x, 0, pole.z);
          // Standard pole height is 6.5 meters
          const top = project(pole.x, 6.5, pole.z);

          // Outreach arm details targeting towards road (let's extend 1.2 meters diagonally)
          let armTargetX = pole.x + (pole.x < 0 ? 1.5 : -1.5);
          let armTargetZ = pole.z + (pole.z < 0 ? 1.5 : -1.5);
          const topArmEnd = project(armTargetX, 6.5, armTargetZ);

          // Get associated camera if active
          const activeCam = cameras.find(c => c.corner === pole.corners);
          const isSelected = activeCam && selectedNodeId === activeCam.id;

          // Traffic light coordinates mounted on the same post at height 3.0m
          // Direct pointing traffic light for respective lane
          let lightX = pole.x + (pole.x < 0 ? 0.3 : -0.3);
          let lightZ = pole.z + (pole.z < 0 ? 0.3 : -0.3);
          const lightBase = project(lightX, 3.5, lightZ);

          // Determine light status
          let tLight: TrafficLight | undefined;
          if (pole.corners === 'North-West') tLight = trafficLights[3]; // Southbound
          else if (pole.corners === 'North-East') tLight = trafficLights[1]; // Westbound
          else if (pole.corners === 'South-East') tLight = trafficLights[0]; // Eastbound
          else if (pole.corners === 'South-West') tLight = trafficLights[2]; // Northbound

          const tLightColor = tLight?.status === 'green' ? '#10b981' : tLight?.status === 'yellow' ? '#f59e0b' : '#ef4444';

          return (
            <g key={pole.id} id={`pole-hardware-${pole.id}`}>
              {/* Vertical post cylinder represented as line or CAD shape */}
              <line
                x1={base.x}
                y1={base.y}
                x2={top.x}
                y2={top.y}
                stroke={isSelected ? '#38bdf8' : '#64748b'}
                strokeWidth={isSelected ? 4 : 2.5}
                strokeLinecap="round"
                id={`pole-line-${pole.id}`}
              />

              {/* Outreach Arm */}
              <line
                x1={top.x}
                y1={top.y}
                x2={topArmEnd.x}
                y2={topArmEnd.y}
                stroke={isSelected ? '#38bdf8' : '#475569'}
                strokeWidth={2}
                id={`outreach-arm-line-${pole.id}`}
              />
              {/* Secondary bracing strut */}
              <line
                x1={top.x - (pole.x < 0 ? -0.4 : 0.4)}
                y1={top.y - 1}
                x2={topArmEnd.x}
                y2={topArmEnd.y}
                stroke="#64748b"
                strokeWidth={1}
                strokeOpacity={0.6}
              />

              {/* Camera Unit box at the arm end */}
              {activeCam && activeCam.status !== 'disabled' && (
                <g className="cursor-pointer" onClick={() => setSelectedNodeId(activeCam.id)} id={`camera-component-${activeCam.id}`}>
                  {/* Outer glow aura for selected node */}
                  {isSelected && (
                    <circle
                      cx={topArmEnd.x}
                      cy={topArmEnd.y}
                      r={15}
                      fill="none"
                      stroke="#38bdf8"
                      strokeWidth={1}
                      strokeDasharray="3,2"
                      className="animate-spin"
                    />
                  )}

                  {/* Shaded box or wireframe box */}
                  <rect
                    x={topArmEnd.x - 5}
                    y={topArmEnd.y - 3}
                    width={10}
                    height={6}
                    fill={isWire ? 'none' : activeCam.status === 'alerting' ? '#ef4444' : '#1e293b'}
                    stroke={isSelected ? '#38bdf8' : activeCam.status === 'alerting' ? '#f87171' : '#94a3b8'}
                    strokeWidth={1.5}
                    rx={1}
                  />
                  {/* Camera lens projection indicator line pointing downwards */}
                  <line
                    x1={topArmEnd.x}
                    y1={topArmEnd.y + 3}
                    x2={topArmEnd.x + (pole.x < 0 ? 3 : -3)}
                    y2={topArmEnd.y + 7}
                    stroke={activeCam.status === 'alerting' ? '#ef4444' : '#38bdf8'}
                    strokeWidth={1.5}
                  />
                  {/* Floating ID tag label */}
                  <text
                    x={topArmEnd.x}
                    y={topArmEnd.y - 8}
                    fill={isSelected ? '#38bdf8' : '#e2e8f0'}
                    className="text-[9px] font-mono leading-none break-all select-none font-bold"
                    textAnchor="middle"
                  >
                    CAM-{pole.corners.split('-').map(w => w[0]).join('')}
                  </text>
                </g>
              )}

              {/* Traffic light signal indicator */}
              {!isWire && tLight && (
                <g id={`traffic-light-node-${pole.id}`}>
                  {/* Backdrop Pole mount bar */}
                  <line
                    x1={base.x}
                    y1={lightBase.y}
                    x2={lightBase.x}
                    y2={lightBase.y}
                    stroke="#475569"
                    strokeWidth={1}
                  />
                  {/* Light Signal Body */}
                  <rect
                    x={lightBase.x - 3}
                    y={lightBase.y - 7}
                    width={6}
                    height={14}
                    fill="#0f172a"
                    stroke="#475569"
                    strokeWidth={1}
                    rx={1}
                  />
                  {/* Active Lamp dot */}
                  <circle
                    cx={lightBase.x}
                    cy={lightBase.y - 3 + (tLight.status === 'red' ? 0 : tLight.status === 'yellow' ? 3 : 6)}
                    r={2.2}
                    fill={tLightColor}
                    className={tLight.overrideActive ? 'animate-pulse' : ''}
                  />
                  <circle
                    cx={lightBase.x}
                    cy={lightBase.y - 3 + (tLight.status === 'red' ? 0 : tLight.status === 'yellow' ? 3 : 6)}
                    r={2.2}
                    fill="none"
                    stroke={tLightColor}
                    strokeWidth={1}
                    className={tLight.overrideActive ? 'animate-ping' : ''}
                  />
                </g>
              )}
            </g>
          );
        })}
      </g>
    );
  };

  // Draw Dynamic Traffic Vehicles in 3D Space
  const renderVehicles = () => {
    return (
      <g id="cad-vehicles-simulation">
        {vehicles.map((veh) => {
          // Compute vehicle current progress 3D coordinate along its target lane
          // Recalling coordinates calculations based on Lane ID:
          // Lane 0: Eastbound (flow: -35 to +35, Z = 2.5)
          // Lane 1: Westbound (flow: +35 to -35, Z = -2.5)
          // Lane 2: Northbound (flow: -35 to +35, X = 2.5)
          // Lane 3: Southbound (flow: +35 to -35, X = -2.5)
          let x = 0;
          let z = 0;
          const rangeInMeters = 70; // -35m to +35m total
          const progFraction = veh.progress / 100;

          if (veh.laneId === 0) {
            x = -35 + progFraction * rangeInMeters;
            z = 2.5;
          } else if (veh.laneId === 1) {
            x = 35 - progFraction * rangeInMeters;
            z = -2.5;
          } else if (veh.laneId === 2) {
            x = 2.5;
            z = -35 + progFraction * rangeInMeters;
          } else if (veh.laneId === 3) {
            x = -2.5;
            z = 35 - progFraction * rangeInMeters;
          }

          // Let's add slight noise offset side-to-side inside lane for organic look
          const ptBase = project(x, 0, z);

          // Draw the physical vehicle as a 3D rectangular bounding box (shaded/wireframe)
          // Width: 1.6m, Height: 1.4m, Length: based on type (meters)
          const l = veh.length;
          const w = 1.6;
          const h = veh.type === 'truck' ? 2.4 : veh.type === 'ambulance' ? 2.0 : 1.35;

          // Determine standard orient angle (vectors) based on lane
          let dxBox = 0;
          let dzBox = 0;
          if (veh.laneId === 0) { dxBox = l; dzBox = w; }
          else if (veh.laneId === 1) { dxBox = -l; dzBox = -w; }
          else if (veh.laneId === 2) { dxBox = -w; dzBox = l; }
          else if (veh.laneId === 3) { dxBox = w; dzBox = -l; }

          // Vertices of vehicle box bottom & top in relative 3D coords
          // Centered at (x, z)
          const hOffset = h;

          // We can project a nice bounding box polygon representation
          // Bottom face corners
          const b1 = project(x - dxBox / 2, 0, z - dzBox / 2);
          const b2 = project(x + dxBox / 2, 0, z - dzBox / 2);
          const b3 = project(x + dxBox / 2, 0, z + dzBox / 2);
          const b4 = project(x - dxBox / 2, 0, z + dzBox / 2);

          // Top face corners
          const t1 = project(x - dxBox / 2, hOffset, z - dzBox / 2);
          const t2 = project(x + dxBox / 2, hOffset, z - dzBox / 2);
          const t3 = project(x + dxBox / 2, hOffset, z + dzBox / 2);
          const t4 = project(x - dxBox / 2, hOffset, z + dzBox / 2);

          const isWire = renderMode === 'wireframe';
          const vehicleColor = veh.type === 'ambulance' ? '#dc2626' : veh.type === 'police' ? '#2563eb' : veh.color;

          return (
            <g key={veh.id} id={`sim-vehicle-${veh.id}`} className="transition-all duration-75">
              {/* Underneath drop shadow projection to anchor it */}
              {!isWire && (
                <polygon
                  points={`${b1.x},${b1.y} ${b2.x},${b2.y} ${b3.x},${b3.y} ${b4.x},${b4.y}`}
                  fill="rgba(2, 6, 23, 0.55)"
                  id={`vehicle-shadow-${veh.id}`}
                />
              )}

              {/* Shaded faces helper */}
              {!isWire ? (
                <>
                  {/* Side face 1 (b1-b2-t2-t1) */}
                  <polygon
                    points={`${b1.x},${b1.y} ${b2.x},${b2.y} ${t2.x},${t2.y} ${t1.x},${t1.y}`}
                    fill={vehicleColor}
                    fillOpacity={0.8}
                    stroke="rgba(0,0,0,0.3)"
                    strokeWidth={0.5}
                  />
                  {/* Side face 2 (b2-b3-t3-t2) */}
                  <polygon
                    points={`${b2.x},${b2.y} ${b3.x},${b3.y} ${t3.x},${t3.y} ${t2.x},${t2.y}`}
                    fill={vehicleColor}
                    fillOpacity={0.9}
                    stroke="rgba(0,0,0,0.3)"
                    strokeWidth={0.5}
                  />
                  {/* Top face (t1-t2-t3-t4) */}
                  <polygon
                    points={`${t1.x},${t1.y} ${t2.x},${t2.y} ${t3.x},${t3.y} ${t4.x},${t4.y}`}
                    fill={vehicleColor}
                    stroke="rgba(255,255,255,0.25)"
                    strokeWidth={0.5}
                  />
                </>
              ) : (
                /* Wireframe vector lines */
                <g stroke={vehicleColor} strokeWidth={1} fill="none">
                  <polygon points={`${b1.x},${b1.y} ${b2.x},${b2.y} ${b3.x},${b3.y} ${b4.x},${b4.y}`} />
                  <polygon points={`${t1.x},${t1.y} ${t2.x},${t2.y} ${t3.x},${t3.y} ${t4.x},${t4.y}`} />
                  <line x1={b1.x} y1={b1.y} x2={t1.x} y2={t1.y} />
                  <line x1={b2.x} y1={b2.y} x2={t2.x} y2={t2.y} />
                  <line x1={b3.x} y1={b3.y} x2={t3.x} y2={t3.y} />
                  <line x1={b4.x} y1={b4.y} x2={t4.x} y2={t4.y} />
                </g>
              )}

              {/* Special Ambulance flasher warning cone indicator */}
              {veh.type === 'ambulance' && (
                <g id={`ambulance-flasher-${veh.id}`}>
                  {/* Flashing light bulb top */}
                  <circle
                    cx={(t1.x + t3.x) / 2}
                    cy={(t1.y + t3.y) / 2 - 2}
                    r={3}
                    fill="#3b82f6"
                    className="animate-pulse"
                  />
                  <circle
                    cx={(t1.x + t3.x) / 2}
                    cy={(t1.y + t3.y) / 2 - 2}
                    r={6}
                    fill="none"
                    stroke="#ef4444"
                    strokeWidth={1}
                    className="animate-ping"
                  />
                  {/* Text identifier */}
                  <text
                    x={(t1.x + t3.x) / 2}
                    y={(t1.y + t3.y) / 2 - 8}
                    fill="#ef4444"
                    className="text-[9px] font-mono leading-none break-words font-black fill-current animate-pulse bg-slate-950 px-1 py-0.5 rounded"
                    textAnchor="middle"
                  >
                    🚑 AMB (STUCK)
                  </text>
                  {/* Priority Clearance signal line overlay */}
                  <line
                    x1={(t1.x + t3.x) / 2}
                    y1={(t1.y + t3.y) / 2}
                    x2={centerX}
                    y2={centerY}
                    stroke="#06b6d4"
                    strokeWidth={1.5}
                    strokeDasharray="4,2"
                    className="opacity-70 animate-pulse"
                  />
                </g>
              )}

              {/* Congestion indicator */}
              {veh.isStuck && (
                <text
                  x={b2.x}
                  y={b2.y + 12}
                  fill="#f59e0b"
                  className="text-[8px] font-mono bg-slate-950 font-semibold fill-current"
                  textAnchor="middle"
                >
                  ⚠️ STUCK
                </text>
              )}
            </g>
          );
        })}
      </g>
    );
  };

  // Render a visual coordinate widget displaying direction N, S, E, W
  const renderCompassWidget = () => {
    const rY = (rotateY * Math.PI) / 180;
    // Direction vector representing North (positive Z)
    const nX = 0;
    const nZ = 1;

    // Rotate North vector by yaw
    const rotNX = nX * Math.cos(rY) - nZ * Math.sin(rY);
    const rotNY = nX * Math.sin(rY) + nZ * Math.cos(rY);

    const len = 24;
    const cX = dims.width - 50;
    const cY = 50;

    return (
      <g id="compass-widget" className="select-none pointer-events-none opacity-80 font-mono">
        {/* Ring background */}
        <circle cx={cX} cy={cY} r={28} fill="rgba(15, 23, 42, 0.75)" stroke="#334155" strokeWidth={1} />
        {/* Outer tick marks */}
        <circle cx={cX} cy={cY} r={24} fill="none" stroke="#475569" strokeWidth={0.5} strokeDasharray="2,3" />

        {/* Needle Line representing N and S */}
        <line
          x1={cX - rotNX * len}
          y1={cY + rotNY * len}
          x2={cX + rotNX * len}
          y2={cY - rotNY * len}
          stroke="#475569"
          strokeWidth={1.5}
        />

        {/* North needle tip (red) */}
        <polygon
          points={`${cX + rotNX * len},${cY - rotNY * len} ${cX - rotNY * 4 + rotNX * 12},${cY - rotNX * 4 - rotNY * 12} ${cX + rotNY * 4 + rotNX * 12},${cY + rotNX * 4 - rotNY * 12}`}
          fill="#ef4444"
          stroke="#ef4444"
          strokeWidth={0.5}
        />

        <text x={cX + rotNX * (len + 10)} y={cY - rotNY * (len + 10) + 3} fill="#ef4444" textAnchor="middle" className="text-[10px] font-bold">N</text>
        <text x={cX - rotNX * (len + 10)} y={cY + rotNY * (len + 10) + 3} fill="#64748b" textAnchor="middle" className="text-[10px]">S</text>

        {/* Compass Heading state display */}
        <text x={cX} y={cY + 24} fill="#94a3b8" textAnchor="middle" className="text-[8px] font-semibold">
          YAW: {Math.round(rotateY)}°
        </text>
      </g>
    );
  };

  // Dynamic status feedback indicator banner in corner
  const renderHardwareStatusIndicator = () => {
    let title = 'CAD Standard Layout';
    let status = 'System Online - Normal Flow';
    let colorClass = 'text-green-400 border-green-500/30 bg-green-950/20';

    if (activeScenario === 'heavy') {
      title = 'HEAVY TRAFFIC DETECTED';
      status = 'Alerting Police Station Dispatch';
      colorClass = 'text-amber-400 border-amber-500/30 bg-amber-950/20 animate-pulse';
    } else if (activeScenario === 'accident') {
      title = 'CRITICAL ROAD ACCIDENT';
      status = 'Hospital ER & Emergency Dispatch Alerted';
      colorClass = 'text-red-400 border-red-500/30 bg-red-950/20 animate-pulse';
    } else if (activeScenario === 'ambulance') {
      title = 'AMBULANCE DETECTED (STUCK)';
      status = 'Activating Traffic Congestion Reduction override';
      colorClass = 'text-cyan-400 border-cyan-500/30 bg-cyan-950/20 animate-pulse';
    }

    return (
      <div id="cad-status-banner" className={`absolute top-4 left-4 z-10 px-3 py-1.5 border rounded-lg flex items-center gap-2 max-w-xs ${colorClass}`}>
        <div className={`w-2 h-2 rounded-full ${activeScenario !== 'normal' ? 'bg-current animate-ping' : 'bg-green-500'}`} />
        <div className="font-mono text-[10px] leading-tight">
          <p className="font-bold uppercase tracking-wider">{title}</p>
          <p className="opacity-80 mt-0.5">{status}</p>
        </div>
      </div>
    );
  };

  return (
    <div
      ref={containerRef}
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseUp}
      className={`relative w-full h-full min-h-[420px] bg-slate-950 border border-slate-800 rounded-xl overflow-hidden cursor-grab active:cursor-grabbing select-none flex flex-col justify-between`}
      id="cad-viewport-container"
    >
      {/* CAD Grid Backdrop Layer (CSS Canvas effect) */}
      <div
        className="absolute inset-0 opacity-15 pointer-events-none"
        style={{
          backgroundImage: 'radial-gradient(#334155 1px, transparent 1px)',
          backgroundSize: '16px 16px'
        }}
      />

      {/* Header telemetry overlays */}
      {renderHardwareStatusIndicator()}

      {/* Primary SVG Canvas Drawing */}
      <svg
        width={dims.width}
        height={dims.height}
        className="absolute inset-0 pointer-events-auto"
        id="cad-svg-canvas"
      >
        <defs>
          {/* Arrow markers for dimensions */}
          <marker
            id="dimension-arrow-start"
            viewBox="0 0 10 10"
            refX="0"
            refY="5"
            markerWidth="6"
            markerHeight="6"
            orient="auto-start-reverse"
          >
            <path d="M 10 1 L 0 5 L 10 9 z" fill="context-stroke" />
          </marker>
          <marker
            id="dimension-arrow-end"
            viewBox="0 0 10 10"
            refX="10"
            refY="5"
            markerWidth="6"
            markerHeight="6"
            orient="auto"
          >
            <path d="M 0 1 L 10 5 L 0 9 z" fill="context-stroke" />
          </marker>
        </defs>

        {/* 1. Grid Line vectors (Y=0 plane) */}
        {renderGridLines()}

        {/* 2. Primary ground road layers */}
        {drawRoadLayout()}

        {/* 3. Camera FOV cones underneath hardware */}
        {renderCameraCones()}

        {/* 4. Sensor sweep range circles */}
        {renderSensorSweeps()}

        {/* 5. Vehicles traversing */}
        {renderVehicles()}

        {/* 6. Hardware structural posts, traffic signals & masts */}
        {renderPolesAndHardware()}

        {/* 7. Dimension measurement line annotations */}
        {drawDimensionMarkings()}

        {/* 8. Rotating digital 3D Compass */}
        {renderCompassWidget()}

        {/* 9. Render Selected Node Tooltip Overlay directly on SVG */}
        {hoverNode && (
          <g id="hover-node-tooltip" transform={`translate(${hoverNode.x + 10}, ${hoverNode.y - 10})`}>
            {/* Tooltip Backdrop container */}
            <rect
              width={160}
              height={hoverNode.details.length * 12 + 16}
              fill="rgba(15, 23, 42, 0.92)"
              stroke="#0ea5e9"
              strokeWidth={1}
              rx={4}
            />
            <text x={8} y={15} fill="#0ea5e9" className="text-[10px] font-bold font-mono">
              {hoverNode.label}
            </text>
            {hoverNode.details.map((detail, index) => (
              <text
                key={index}
                x={8}
                y={28 + index * 12}
                fill="#94a3b8"
                className="text-[9px] font-mono leading-none"
              >
                {detail}
              </text>
            ))}
          </g>
        )}
      </svg>

      {/* Axis RGB System visualization (Bottom Left HUD) */}
      <div className="absolute bottom-4 left-4 z-10 p-2.5 bg-slate-900/80 border border-slate-800 rounded-lg backdrop-blur-sm pointer-events-none flex flex-col gap-1.5 font-mono text-[9px] text-slate-400 select-none" id="cad-hud-axes">
        <div className="flex items-center gap-1.5">
          <div className="w-1.5 h-1.5 bg-red-500 rounded-full" />
          <span>X: East-West</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-1.5 h-1.5 bg-green-500 rounded-full" />
          <span>Y: Altitude (Mast)</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-1.5 h-1.5 bg-blue-500 rounded-full" />
          <span>Z: North-South</span>
        </div>
        <div className="border-t border-slate-800/80 pt-1 mt-1 flex items-center gap-1 text-[8px] text-slate-500">
          <Compass className="w-2.5 h-2.5" />
          <span>DRAG CANVA TO ROTATE</span>
        </div>
      </div>

      {/* CAD Camera Control Bar (Bottom Right HUD) */}
      <div className="absolute bottom-4 right-4 z-10 flex items-center gap-1.5 p-1.5 bg-slate-900/95 border border-slate-800 rounded-lg backdrop-blur-sm" id="cad-camera-controls-panel">
        {/* Preset Views */}
        <div className="flex items-center border-r border-slate-800 pr-1.5 mr-1 gap-1">
          <button
            onClick={() => setPresetView('isometric')}
            className={`cad-control-btn px-2 py-1 text-[10px] font-mono font-bold rounded hover:bg-slate-800 cursor-pointer ${
              viewMode === 'isometric' ? 'bg-cyan-950/40 text-cyan-400 border border-cyan-800/50' : 'text-slate-400'
            }`}
            title="Isometric orthographic projection"
            id="view-btn-iso"
          >
            ISO
          </button>
          <button
            onClick={() => setPresetView('top')}
            className={`cad-control-btn px-2 py-1 text-[10px] font-mono font-bold rounded hover:bg-slate-800 cursor-pointer ${
              viewMode === 'top' ? 'bg-cyan-950/40 text-cyan-400 border border-cyan-800/50' : 'text-slate-400'
            }`}
            title="Top angle layouts view"
            id="view-btn-top"
          >
            TOP
          </button>
          <button
            onClick={() => setPresetView('front')}
            className={`cad-control-btn px-2 py-1 text-[10px] font-mono font-bold rounded hover:bg-slate-800 cursor-pointer ${
              viewMode === 'front' ? 'bg-cyan-950/40 text-cyan-400 border border-cyan-800/50' : 'text-slate-400'
            }`}
            title="Front elevation view"
            id="view-btn-front"
          >
            FRN
          </button>
          <button
            onClick={() => setPresetView('side')}
            className={`cad-control-btn px-2 py-1 text-[10px] font-mono font-bold rounded hover:bg-slate-800 cursor-pointer ${
              viewMode === 'side' ? 'bg-cyan-950/40 text-cyan-400 border border-cyan-800/50' : 'text-slate-400'
            }`}
            title="Side elevation Z-plane view"
            id="view-btn-side"
          >
            SDE
          </button>
        </div>

        {/* Zoom handles */}
        <button
          onClick={() => setSettings((p) => ({ ...p, zoom: Math.min(18, p.zoom + 1) }))}
          className="cad-control-btn p-1.5 md:p-2 text-slate-400 hover:text-white rounded hover:bg-slate-800 cursor-pointer"
          title="Zoom In"
          id="viewport-zoom-in"
        >
          <ZoomIn className="w-3.5 h-3.5" />
        </button>
        <button
          onClick={() => setSettings((p) => ({ ...p, zoom: Math.max(5, p.zoom - 1) }))}
          className="cad-control-btn p-1.5 md:p-2 text-slate-400 hover:text-white rounded hover:bg-slate-800 cursor-pointer"
          title="Zoom Out"
          id="viewport-zoom-out"
        >
          <ZoomOut className="w-3.5 h-3.5" />
        </button>

        {/* Toggle options */}
        <div className="flex items-center pl-1.5 border-l border-slate-800 gap-1">
          <button
            onClick={() => setSettings((p) => ({ ...p, showGrid: !p.showGrid }))}
            className={`cad-control-btn p-1.5 rounded hover:bg-slate-800 cursor-pointer ${showGrid ? 'text-cyan-400 bg-sky-950/30' : 'text-slate-400'}`}
            title="Toggle Grid Lines"
            id="viewport-toggle-grid"
          >
            <Grid className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => setSettings((p) => ({ ...p, showDimensions: !p.showDimensions }))}
            className={`cad-control-btn p-1.5 rounded hover:bg-slate-800 cursor-pointer ${showDimensions ? 'text-cyan-400 bg-sky-950/30' : 'text-slate-400'}`}
            title="Toggle CAD Dimension Annotations"
            id="viewport-toggle-dimensions"
          >
            <Maximize2 className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => setSettings((p) => ({ ...p, renderMode: p.renderMode === 'shaded' ? 'wireframe' : 'shaded' }))}
            className={`cad-control-btn p-1.5 rounded hover:bg-slate-800 cursor-pointer ${renderMode === 'shaded' ? 'text-amber-400 bg-amber-950/20' : 'text-slate-400'}`}
            title="Toggle Shaded / Wireframe Render modes"
            id="viewport-toggle-render-mode"
          >
            <Layers className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
