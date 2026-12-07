/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type CameraAngle = 30 | 45 | 60;

export type ViewMode = 'isometric' | 'top' | 'front' | 'side';

export type RenderMode = 'wireframe' | 'shaded' | 'schematic';

export interface CameraNode {
  id: string;
  label: string;
  corner: 'North-West' | 'North-East' | 'South-West' | 'South-East';
  angle: CameraAngle; // Pitch angle: 30° (long range), 45° (medium balance), 60° (high steep close-up)
  height: number;     // Mounting height in meters (e.g., 5.0m to 8.5m)
  tilt: number;       // Azimuth / Yaw tilt in degrees
  focalLength: number;// Lens focal length (e.g., 4mm, 6mm, 8mm)
  status: 'operational' | 'alerting' | 'disabled';
  resolution: string; // e.g. "4K UHD", "1080p FHD"
  cost: number;
}

export interface SensorNode {
  id: string;
  label: string;
  type: 'radar' | 'ultrasonic' | 'inductive_loop';
  laneId: number;      // Target lane
  distanceFromStopLine: number; // in meters (how far back it is placed)
  range: number;       // Detection range in meters (e.g. 5m to 20m)
  frequency: number;   // Sampling rate in Hz
  status: 'operational' | 'alerting' | 'disabled';
  cost: number;
}

export interface Vehicle {
  id: string;
  type: 'sedan' | 'suv' | 'truck' | 'ambulance' | 'police';
  laneId: number;      // 0: Eastbound, 1: Westbound, 2: Northbound, 3: Southbound
  progress: number;    // percentage 0 to 100 along the lane
  speed: number;       // current speed in km/h
  isStuck: boolean;    // stuck in traffic congestion
  color: string;
  length: number;      // visual length on CAD view (meters)
}

export interface TrafficLight {
  laneId: number;
  status: 'red' | 'yellow' | 'green';
  timer: number;       // countdown timer
  overrideActive: boolean; // green light priority override (e.g., for ambulance)
}

export interface alertPayload {
  id: string;
  timestamp: string;
  source: string;      // e.g. "Camera-NW", "Sensor-Lane2"
  type: 'heavy_traffic' | 'accident' | 'ambulance_stuck';
  destination: 'Police Dispatch' | 'Hospital Emergency Service' | 'Traffic HQ';
  severity: 'warning' | 'critical' | 'info';
  message: string;
  dispatchedUnit?: string; // e.g. "Ambulance #14", "Patrol Car #208"
  resolved: boolean;
}

export interface CadViewSettings {
  viewMode: ViewMode;
  renderMode: RenderMode;
  showGrid: boolean;
  showDimensions: boolean;
  showFovCones: boolean;
  showSensorSweeps: boolean;
  zoom: number;
  rotateY: number; // Orbit rotation around vertical axis
  rotateX: number; // Pitch tilt
}

export interface BomItem {
  id: string;
  category: 'camera' | 'sensor' | 'hardware' | 'installation';
  name: string;
  description: string;
  unitCost: number;
  quantity: number;
  manufacturer: string;
}
