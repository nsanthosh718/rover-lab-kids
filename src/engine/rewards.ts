import type { PartId } from '../types';

export interface PartInfo {
  id: PartId;
  name: string;
  blurb: string;
}

/** Earned one per completed session, in this order (consistency, not speed). */
export const SESSION_PARTS: PartInfo[] = [
  { id: 'treads', name: 'Grip Treads', blurb: 'Chunky treads for rocky ground.' },
  { id: 'antenna', name: 'Long-Range Antenna', blurb: 'Hears signals from far across the plain.' },
  { id: 'lights', name: 'Headlights', blurb: 'Lights up dark tunnels and canyons.' },
  { id: 'solar', name: 'Solar Wings', blurb: 'Recharges the battery in sunlight.' },
  { id: 'camera', name: 'Camera Mast', blurb: 'A tall head that sees over boulders.' },
  { id: 'arm', name: 'Sample Arm', blurb: 'Picks up rocks and strange objects.' },
  { id: 'shield', name: 'Dust Shield', blurb: 'Blocks flying grit in a dust storm.' },
  { id: 'beacon', name: 'Signal Beacon', blurb: 'Blinks so Mission Control can find you.' },
  { id: 'drill', name: 'Core Drill', blurb: 'Takes samples from deep inside rocks.' },
  { id: 'scanner', name: 'Crystal Scanner', blurb: 'Reads the glow of alien crystals.' },
];

export const PATCHES: PartInfo[] = [
  { id: 'patch-signal', name: 'Signal Hunter Patch', blurb: 'For finishing Chapter 1 mission checks.' },
  { id: 'patch-explorer', name: 'Deep Explorer Patch', blurb: 'For finishing Chapter 2 mission checks.' },
  { id: 'drone', name: 'Dart the Scout Drone', blurb: 'Flies ahead to map the way. Joins you in Chapter 4.' },
  { id: 'patch-engineer', name: "Skitter's Engineer Badge", blurb: 'A gift from the builders for finishing Season 1.' },
];

export const ALL_PARTS = [...SESSION_PARTS, ...PATCHES];

export function partInfo(id: PartId): PartInfo {
  return ALL_PARTS.find((p) => p.id === id)!;
}

export function nextSessionPart(owned: PartId[]): PartInfo | null {
  return SESSION_PARTS.find((p) => !owned.includes(p.id)) ?? null;
}

export const ROVER_COLORS = ['#ff8a3d', '#3de0c8', '#ffd23f', '#ff5470', '#a78bfa', '#7ee35a'];
