import * as THREE from 'three';
import { InteractionTarget, LanguageCode, ResolvedGraphicsQuality, ShadowQuality } from '../types/game';
import { t } from '../i18n/translations';

export const WORLD_SCALE = 0.05; // 100 game units = 5 Three.js meters
export const PALACE_FLOOR_HEIGHT_GU = 84; // 4.2m per floor
export const PALACE_FLOOR_HEIGHT_M = PALACE_FLOOR_HEIGHT_GU * WORLD_SCALE; // 4.2m

export interface PalaceWallSeg {
  x1: number; // local to palace center (in game units)
  y1: number;
  x2: number;
  y2: number;
  thickness: number;
  floor: 0 | 1 | 'both';
  height?: number; // override height in meters (e.g. 1.1m balcony railing)
  kind?: 'wall' | 'window' | 'railing' | 'perimeter' | 'arch';
}

export interface PalaceRect {
  xMin: number;
  xMax: number;
  yMin: number;
  yMax: number;
}

export interface PalaceStaircase {
  xMin: number;
  xMax: number;
  yMin: number;
  yMax: number;
  dir: 'north' | 'south' | 'east' | 'west'; // direction walking UP from Floor 0 -> Floor 1
}

export interface PalaceFurnitureSpec {
  id: string;
  floor: 0 | 1;
  lx: number;
  ly: number;
  w: number; // game units
  d: number; // game units
  rot?: number;
  kind:
    | 'bed'
    | 'sofa'
    | 'table_round'
    | 'banquet_table'
    | 'kitchen_counter'
    | 'kitchen_island'
    | 'bathtub'
    | 'vanity'
    | 'bookshelf'
    | 'desk'
    | 'rug'
    | 'wardrobe'
    | 'fountain'
    | 'chest'
    | 'planter';
  solid?: boolean;
  action?: 'rest' | 'feast' | 'fountain' | 'treasure' | 'library';
}

export interface PalaceLightSpec {
  lx: number;
  ly: number;
  floor: 0 | 1 | 'exterior';
  kind: 'chandelier' | 'sconce' | 'garden_lamp';
  color: string;
  intensity: number;
  distance: number;
}

export interface PalaceBlueprint {
  id: 'solarium' | 'imperial';
  nameEn: string;
  nameFa: string;
  cx: number;
  cy: number;
  baseTerrainY: number; // Three.js meters
  theme: 'solarium' | 'imperial';
  groundsRect: PalaceRect; // local coords around (cx, cy)
  buildingRect: PalaceRect; // local coords around (cx, cy)
  /** Floor 1 walkable slabs (omits central atrium & staircase well so you see Floor 0 below) */
  floor1Slabs: PalaceRect[];
  /** Staircases connecting Floor 0 <-> Floor 1 */
  stairs: PalaceStaircase[];
  /** Walls & perimeter barriers (all doorways are real open gaps!) */
  walls: PalaceWallSeg[];
  /** Decorative & interactive furniture */
  furniture: PalaceFurnitureSpec[];
  /** Interior & exterior light fixtures */
  lights: PalaceLightSpec[];
  /** Exterior entrance walkways (for stone paving) */
  walkways: PalaceRect[];
}

/** Helper to build a wall line with an open doorway gap along X or Y */
function wallWithDoorX(
  x1: number,
  x2: number,
  y: number,
  doorCenterX: number,
  doorHalfWidth: number,
  thickness: number,
  floor: 0 | 1 | 'both',
  kind: PalaceWallSeg['kind'] = 'wall'
): PalaceWallSeg[] {
  const d1 = doorCenterX - doorHalfWidth;
  const d2 = doorCenterX + doorHalfWidth;
  const res: PalaceWallSeg[] = [];
  if (d1 > x1 + 4) res.push({ x1, y1: y, x2: d1, y2: y, thickness, floor, kind });
  if (x2 > d2 + 4) res.push({ x1: d2, y1: y, x2, y2: y, thickness, floor, kind });
  return res;
}

function wallWithDoorY(
  x: number,
  y1: number,
  y2: number,
  doorCenterY: number,
  doorHalfWidth: number,
  thickness: number,
  floor: 0 | 1 | 'both',
  kind: PalaceWallSeg['kind'] = 'wall'
): PalaceWallSeg[] {
  const d1 = doorCenterY - doorHalfWidth;
  const d2 = doorCenterY + doorHalfWidth;
  const res: PalaceWallSeg[] = [];
  if (d1 > y1 + 4) res.push({ x1: x, y1, x2: x, y2: d1, thickness, floor, kind });
  if (y2 > d2 + 4) res.push({ x1: x, y1: d2, x2: x, y2, thickness, floor, kind });
  return res;
}

/* ============================================================================
   PALACE 1: SOLARIUM ROYAL ESTATE (Main Island — Southern Coastal Terrace)
   Center: (2620, 2180), Perimeter Grounds: 760x600 (38m x 30m)
   Building: 560x360 (28m x 18m) + 2 Floors + Duplex Atrium + Balcony
============================================================================ */
const SOLARIUM_PALACE: PalaceBlueprint = {
  id: 'solarium',
  nameEn: 'Solarium Royal Palace',
  nameFa: 'کاخ سلطنتی سولاریوم',
  cx: 2620,
  cy: 2130,
  baseTerrainY: 1.55,
  theme: 'solarium',
  groundsRect: { xMin: -380, xMax: 380, yMin: -250, yMax: 350 },
  buildingRect: { xMin: -280, xMax: 280, yMin: -180, yMax: 180 },
  floor1Slabs: [
    // West Upper Wing
    { xMin: -280, xMax: -80, yMin: -180, yMax: 180 },
    // East Upper Wing
    { xMin: 80, xMax: 280, yMin: -180, yMax: 180 },
    // North Mezzanine Landing (connects stairs top at y=-110 to West & East wings)
    { xMin: -80, xMax: 80, yMin: -180, yMax: -110 },
    // Narrow side overlook walkways flanking the atrium
    { xMin: -80, xMax: -44, yMin: -110, yMax: 180 },
    { xMin: 44, xMax: 80, yMin: -110, yMax: 180 },
    // South Sea-View Balcony
    { xMin: -175, xMax: 175, yMin: 180, yMax: 238 },
  ],
  stairs: [
    // Central Grand Staircase: Floor 0 at y=+15 climbing North to Floor 1 at y=-110
    { xMin: -38, xMax: 38, yMin: -110, yMax: 15, dir: 'north' },
  ],
  walkways: [
    // South Royal Gate Promenade
    { xMin: -65, xMax: 65, yMin: 180, yMax: 375 },
    // West Garden Gate Path
    { xMin: -405, xMax: -280, yMin: -45, yMax: 45 },
    // Courtyard cross-walk
    { xMin: -220, xMax: 220, yMin: 235, yMax: 295 },
  ],
  walls: [
    // --- OUTER PERIMETER WALLS (Wide Open South & West Grand Gates!) ---
    ...wallWithDoorX(-380, 380, 350, 0, 72, 16, 0, 'perimeter'), // Open 144gu South Gate
    { x1: -380, y1: -250, x2: 380, y2: -250, thickness: 16, floor: 0, kind: 'perimeter' }, // North wall
    ...wallWithDoorY(-380, -250, 350, 0, 62, 16, 0, 'perimeter'), // Open 124gu West Gate
    { x1: 380, y1: -250, x2: 380, y2: 350, thickness: 16, floor: 0, kind: 'perimeter' }, // East wall

    // --- PALACE EXTERIOR WALLS (GROUND FLOOR = 0) ---
    ...wallWithDoorX(-280, 280, 180, 0, 56, 14, 0, 'window'), // South front facade w/ 112gu Grand Entrance
    { x1: -280, y1: -180, x2: 280, y2: -180, thickness: 14, floor: 0, kind: 'window' }, // North rear facade
    ...wallWithDoorY(-280, -180, 180, 0, 42, 14, 0, 'window'), // West side facade w/ garden door
    { x1: 280, y1: -180, x2: 280, y2: 180, thickness: 14, floor: 0, kind: 'window' }, // East side facade

    // --- PALACE EXTERIOR WALLS (UPPER FLOOR = 1) ---
    // South wall has two open doors onto the South Sea-View Balcony at x=-120 and x=+120
    ...wallWithDoorX(-280, 0, 180, -120, 28, 14, 1, 'window'),
    ...wallWithDoorX(0, 280, 180, 120, 28, 14, 1, 'window'),
    { x1: -280, y1: -180, x2: 280, y2: -180, thickness: 14, floor: 1, kind: 'window' },
    { x1: -280, y1: -180, x2: -280, y2: 180, thickness: 14, floor: 1, kind: 'window' },
    { x1: 280, y1: -180, x2: 280, y2: 180, thickness: 14, floor: 1, kind: 'window' },

    // --- SOUTH BALCONY RAILINGS (Floor 1) ---
    { x1: -175, y1: 238, x2: 175, y2: 238, thickness: 8, floor: 1, height: 1.15, kind: 'railing' },
    { x1: -175, y1: 180, x2: -175, y2: 238, thickness: 8, floor: 1, height: 1.15, kind: 'railing' },
    { x1: 175, y1: 180, x2: 175, y2: 238, thickness: 8, floor: 1, height: 1.15, kind: 'railing' },

    // --- FLOOR 0 INTERIOR ROOM PARTITIONS ---
    // West Atrium Wall (doors to Dining/Kitchen at y=-85 and Living Room at y=+95)
    ...wallWithDoorY(-80, -180, 10, -85, 32, 10, 0),
    ...wallWithDoorY(-80, 10, 180, 95, 32, 10, 0),
    // West Wing Cross Wall between Kitchen/Dining & Living Room (door at x=-180)
    ...wallWithDoorX(-280, -80, 10, -180, 32, 10, 0),
    // East Atrium Wall (doors to Guest Suite at y=-85 and Reception Salon at y=+95)
    ...wallWithDoorY(80, -180, 10, -85, 32, 10, 0),
    ...wallWithDoorY(80, 10, 180, 95, 32, 10, 0),
    // East Wing Cross Wall between Guest Suite & Reception Salon (door at x=+140)
    ...wallWithDoorX(80, 280, 10, 140, 28, 10, 0),
    // Ground Bathroom Partition inside North-East corner (x=200, y=-180..+10, door at y=-85)
    ...wallWithDoorY(200, -180, 10, -85, 26, 9, 0),
    // Staircase side balustrades (keep player neatly on the steps on Floor 0 & Floor 1)
    { x1: -40, y1: -110, x2: -40, y2: 15, thickness: 8, floor: 'both', height: 1.1, kind: 'railing' },
    { x1: 40, y1: -110, x2: 40, y2: 15, thickness: 8, floor: 'both', height: 1.1, kind: 'railing' },
    { x1: -44, y1: 15, x2: -44, y2: 180, thickness: 6, floor: 1, height: 1.1, kind: 'railing' },
    { x1: 44, y1: 15, x2: 44, y2: 180, thickness: 6, floor: 1, height: 1.1, kind: 'railing' },

    // --- FLOOR 1 INTERIOR ROOM PARTITIONS ---
    // Upper West Corridor Walls (doors at y=-145 into Study/Library & y=+95? Wait: doorway at y=-145 into Study)
    ...wallWithDoorY(-80, -180, -10, -142, 28, 10, 1),
    { x1: -80, y1: -10, x2: -80, y2: 180, thickness: 10, floor: 1 },
    // Partition between North-West Library & South-West Master Suite (door at x=-180)
    ...wallWithDoorX(-280, -80, -10, -210, 32, 10, 1),
    // Master Ensuite Bathroom inside South-West wing (x=-155, y=-10..180, door at y=+80)
    ...wallWithDoorY(-155, -10, 180, 80, 26, 9, 1),
    // Upper East Corridor Walls (door at y=-142 into Upper Lounge)
    ...wallWithDoorY(80, -180, -10, -142, 28, 10, 1),
    { x1: 80, y1: -10, x2: 80, y2: 180, thickness: 10, floor: 1 },
    // Partition between Upper Lounge & Royal Bedroom (door at x=+180)
    ...wallWithDoorX(80, 280, -10, 180, 32, 10, 1),
  ],
  furniture: [
    // Courtyard Twin Marble Fountains (flanking South Promenade)
    { id: 'sol_fountain_w', floor: 0, lx: -165, ly: 270, w: 54, d: 54, kind: 'fountain', solid: true, action: 'fountain' },
    { id: 'sol_fountain_e', floor: 0, lx: 165, ly: 270, w: 54, d: 54, kind: 'fountain', solid: true, action: 'fountain' },
    // Foyer Royal Carpet & Planters
    { id: 'sol_foyer_rug', floor: 0, lx: 0, ly: 105, w: 72, d: 110, kind: 'rug', solid: false },
    { id: 'sol_planter_1', floor: 0, lx: -65, ly: 162, w: 18, d: 18, kind: 'planter', solid: true },
    { id: 'sol_planter_2', floor: 0, lx: 65, ly: 162, w: 18, d: 18, kind: 'planter', solid: true },
    // Floor 0 SW Living Room
    { id: 'sol_living_rug', floor: 0, lx: -180, ly: 95, w: 92, d: 76, kind: 'rug', solid: false },
    { id: 'sol_sofa_1', floor: 0, lx: -230, ly: 95, w: 26, d: 68, kind: 'sofa', solid: true },
    { id: 'sol_sofa_2', floor: 0, lx: -175, ly: 145, w: 68, d: 26, kind: 'sofa', solid: true },
    { id: 'sol_coffee_tbl', floor: 0, lx: -175, ly: 95, w: 32, d: 22, kind: 'table_round', solid: true },
    // Floor 0 NW Grand Kitchen & Banquet Dining
    { id: 'sol_banquet', floor: 0, lx: -145, ly: -90, w: 68, d: 38, kind: 'banquet_table', solid: true, action: 'feast' },
    { id: 'sol_k_counter', floor: 0, lx: -252, ly: -115, w: 28, d: 110, kind: 'kitchen_counter', solid: true },
    { id: 'sol_k_island', floor: 0, lx: -205, ly: -145, w: 56, d: 24, kind: 'kitchen_island', solid: true },
    // Floor 0 SE Reception Salon
    { id: 'sol_salon_rug', floor: 0, lx: 185, ly: 95, w: 90, d: 76, kind: 'rug', solid: false },
    { id: 'sol_salon_sofa', floor: 0, lx: 235, ly: 95, w: 26, d: 68, kind: 'sofa', solid: true },
    { id: 'sol_salon_tbl', floor: 0, lx: 175, ly: 95, w: 36, d: 36, kind: 'table_round', solid: true },
    // Floor 0 NE Guest Bedroom & Marble Bath
    { id: 'sol_guest_bed', floor: 0, lx: 140, ly: -135, w: 52, d: 44, kind: 'bed', solid: true, action: 'rest' },
    { id: 'sol_guest_wardrobe', floor: 0, lx: 105, ly: -28, w: 40, d: 20, kind: 'wardrobe', solid: true },
    { id: 'sol_bath0_tub', floor: 0, lx: 248, ly: -140, w: 38, d: 26, kind: 'bathtub', solid: true },
    { id: 'sol_bath0_vanity', floor: 0, lx: 248, ly: -32, w: 24, d: 40, kind: 'vanity', solid: true },
    // Floor 1 NW Private Study / Library & Royal Treasure Chest
    { id: 'sol_lib_desk', floor: 1, lx: -195, ly: -110, w: 52, d: 28, kind: 'desk', solid: true, action: 'library' },
    { id: 'sol_lib_shelf1', floor: 1, lx: -255, ly: -95, w: 22, d: 95, kind: 'bookshelf', solid: true },
    { id: 'sol_lib_chest', floor: 1, lx: -125, ly: -155, w: 28, d: 20, kind: 'chest', solid: true, action: 'treasure' },
    // Floor 1 SW Master Suite & Master Bath
    { id: 'sol_master_bed', floor: 1, lx: -225, ly: 85, w: 58, d: 48, kind: 'bed', solid: true, action: 'rest' },
    { id: 'sol_master_rug', floor: 1, lx: -215, ly: 85, w: 78, d: 78, kind: 'rug', solid: false },
    { id: 'sol_master_tub', floor: 1, lx: -115, ly: 140, w: 42, d: 28, kind: 'bathtub', solid: true },
    { id: 'sol_master_vanity', floor: 1, lx: -112, ly: 22, w: 36, d: 22, kind: 'vanity', solid: true },
    // Floor 1 NE Upper Lounge & SE Royal Bedroom
    { id: 'sol_up_sofa', floor: 1, lx: 225, ly: -95, w: 26, d: 68, kind: 'sofa', solid: true },
    { id: 'sol_up_tbl', floor: 1, lx: 165, ly: -95, w: 34, d: 34, kind: 'table_round', solid: true },
    { id: 'sol_se_bed', floor: 1, lx: 215, ly: 95, w: 52, d: 46, kind: 'bed', solid: true, action: 'rest' },
    { id: 'sol_se_chest', floor: 1, lx: 120, ly: 32, w: 28, d: 20, kind: 'chest', solid: true, action: 'treasure' },
  ],
  lights: [
    // Bright Chandeliers & Ceiling Lights (Active Night & Day)
    { lx: 0, ly: 75, floor: 1, kind: 'chandelier', color: '#ffd980', intensity: 2.9, distance: 32 },
    { lx: -180, ly: 95, floor: 0, kind: 'chandelier', color: '#ffd57a', intensity: 2.2, distance: 20 },
    { lx: -180, ly: -95, floor: 0, kind: 'chandelier', color: '#ffe199', intensity: 2.2, distance: 20 },
    { lx: 180, ly: 95, floor: 0, kind: 'chandelier', color: '#ffd57a', intensity: 2.2, distance: 20 },
    { lx: 165, ly: -95, floor: 0, kind: 'sconce', color: '#ffcf6e', intensity: 1.8, distance: 16 },
    { lx: -185, ly: -95, floor: 1, kind: 'chandelier', color: '#ffd980', intensity: 2.1, distance: 20 },
    { lx: -200, ly: 85, floor: 1, kind: 'chandelier', color: '#ffd57a', intensity: 2.1, distance: 20 },
    { lx: 185, ly: -95, floor: 1, kind: 'sconce', color: '#ffd980', intensity: 1.9, distance: 18 },
    { lx: 185, ly: 95, floor: 1, kind: 'sconce', color: '#ffd57a', intensity: 1.9, distance: 18 },
    // Exterior Courtyard & Grand Gate Lamps
    { lx: -85, ly: 350, floor: 'exterior', kind: 'garden_lamp', color: '#ffcb6b', intensity: 2.4, distance: 22 },
    { lx: 85, ly: 350, floor: 'exterior', kind: 'garden_lamp', color: '#ffcb6b', intensity: 2.4, distance: 22 },
    { lx: -380, ly: -70, floor: 'exterior', kind: 'garden_lamp', color: '#ffcb6b', intensity: 2.1, distance: 18 },
    { lx: -380, ly: 70, floor: 'exterior', kind: 'garden_lamp', color: '#ffcb6b', intensity: 2.1, distance: 18 },
    { lx: -165, ly: 225, floor: 'exterior', kind: 'garden_lamp', color: '#ffe082', intensity: 2.0, distance: 18 },
    { lx: 165, ly: 225, floor: 'exterior', kind: 'garden_lamp', color: '#ffe082', intensity: 2.0, distance: 18 },
  ],
};

/* ============================================================================
   PALACE 2: OBSIDIAN-JADE IMPERIAL PALACE (Second Island — Stormfang Isle)
   Center: (6080, 1480), Perimeter Grounds: 720x560 (36m x 28m)
   Building: 360x520 (18m x 26m) + 2 Floors + West Terrace Balconies
============================================================================ */
const IMPERIAL_PALACE: PalaceBlueprint = {
  id: 'imperial',
  nameEn: 'Obsidian-Jade Imperial Palace',
  nameFa: 'کاخ امپراتوری ابسیدین و یشم',
  cx: 6080,
  cy: 1480,
  baseTerrainY: 2.0,
  theme: 'imperial',
  groundsRect: { xMin: -380, xMax: 340, yMin: -280, yMax: 280 },
  buildingRect: { xMin: -180, xMax: 180, yMin: -260, yMax: 260 },
  floor1Slabs: [
    // North Upper Wing
    { xMin: -180, xMax: 180, yMin: -260, yMax: -80 },
    // South Upper Wing
    { xMin: -180, xMax: 180, yMin: 80, yMax: 260 },
    // East Mezzanine Landing (connects top of East-climbing stairs at x=+110)
    { xMin: 110, xMax: 180, yMin: -80, yMax: 80 },
    // Side Mezzanine Overlooks
    { xMin: -180, xMax: 110, yMin: -80, yMax: -44 },
    { xMin: -180, xMax: 110, yMin: 44, yMax: 80 },
    // Twin West Imperial Balconies overlooking Stormfang Citadel
    { xMin: -236, xMax: -180, yMin: -225, yMax: -105 },
    { xMin: -236, xMax: -180, yMin: 105, yMax: 225 },
  ],
  stairs: [
    // Central Great Hall Staircase: climbs East from x=-15 (Floor 0) to x=+110 (Floor 1)
    { xMin: -15, xMax: 110, yMin: -38, yMax: 38, dir: 'east' },
  ],
  walkways: [
    // Grand West Gate Promenade (leads straight to ws_palace_imperial)
    { xMin: -420, xMax: -180, yMin: -65, yMax: 65 },
    // South Garden Gate Path
    { xMin: -55, xMax: 55, yMin: 180, yMax: 300 },
  ],
  walls: [
    // --- OUTER PERIMETER CITADEL WALLS (Wide Open West & South Grand Gates!) ---
    ...wallWithDoorY(-380, -280, 280, 0, 72, 16, 0, 'perimeter'), // Open 144gu West Gate
    { x1: 340, y1: -280, x2: 340, y2: 280, thickness: 16, floor: 0, kind: 'perimeter' },
    { x1: -380, y1: -280, x2: 340, y2: -280, thickness: 16, floor: 0, kind: 'perimeter' },
    ...wallWithDoorX(-380, 340, 280, -60, 60, 16, 0, 'perimeter'), // Open 120gu South Gate

    // --- PALACE EXTERIOR WALLS (GROUND FLOOR = 0) ---
    ...wallWithDoorY(-180, -260, 260, 0, 56, 14, 0, 'window'), // West facade w/ 112gu Grand Entrance
    { x1: 180, y1: -260, x2: 180, y2: 260, thickness: 14, floor: 0, kind: 'window' }, // East facade
    { x1: -180, y1: -260, x2: 180, y2: -260, thickness: 14, floor: 0, kind: 'window' }, // North facade
    { x1: -180, y1: 260, x2: 180, y2: 260, thickness: 14, floor: 0, kind: 'window' }, // South facade

    // --- PALACE EXTERIOR WALLS (UPPER FLOOR = 1) ---
    // West facade has open doors onto North-West & South-West Balconies
    ...wallWithDoorY(-180, -260, 0, -165, 28, 14, 1, 'window'),
    ...wallWithDoorY(-180, 0, 260, 165, 28, 14, 1, 'window'),
    { x1: 180, y1: -260, x2: 180, y2: 260, thickness: 14, floor: 1, kind: 'window' },
    { x1: -180, y1: -260, x2: 180, y2: -260, thickness: 14, floor: 1, kind: 'window' },
    { x1: -180, y1: 260, x2: 180, y2: 260, thickness: 14, floor: 1, kind: 'window' },

    // --- WEST BALCONIES RAILINGS (Floor 1) ---
    { x1: -236, y1: -225, x2: -236, y2: -105, thickness: 8, floor: 1, height: 1.15, kind: 'railing' },
    { x1: -236, y1: -225, x2: -180, y2: -225, thickness: 8, floor: 1, height: 1.15, kind: 'railing' },
    { x1: -236, y1: -105, x2: -180, y2: -105, thickness: 8, floor: 1, height: 1.15, kind: 'railing' },

    { x1: -236, y1: 105, x2: -236, y2: 225, thickness: 8, floor: 1, height: 1.15, kind: 'railing' },
    { x1: -236, y1: 105, x2: -180, y2: 105, thickness: 8, floor: 1, height: 1.15, kind: 'railing' },
    { x1: -236, y1: 225, x2: -180, y2: 225, thickness: 8, floor: 1, height: 1.15, kind: 'railing' },

    // --- FLOOR 0 INTERIOR ROOM PARTITIONS ---
    // North Great Hall Wall (doors into Reception Hall & Imperial Kitchen)
    ...wallWithDoorX(-180, 180, -80, -90, 32, 10, 0),
    ...wallWithDoorY(-10, -260, -80, -170, 32, 10, 0), // Separates Reception & Banquet Kitchen
    // South Great Hall Wall (doors into Living Lounge & Guard Quarters)
    ...wallWithDoorX(-180, 180, 80, -90, 32, 10, 0),
    ...wallWithDoorY(-10, 80, 260, 170, 32, 10, 0), // Separates Lounge & Guest Suite/Bath
    ...wallWithDoorX(-10, 180, 180, 85, 26, 9, 0), // Bath inside SE corner
    // Staircase rails
    { x1: -15, x2: 110, y1: -40, y2: -40, thickness: 8, floor: 'both', height: 1.1, kind: 'railing' },
    { x1: -15, x2: 110, y1: 40, y2: 40, thickness: 8, floor: 'both', height: 1.1, kind: 'railing' },
    { x1: -180, x2: -15, y1: -44, y2: -44, thickness: 6, floor: 1, height: 1.1, kind: 'railing' },
    { x1: -180, x2: -15, y1: 44, y2: 44, thickness: 6, floor: 1, height: 1.1, kind: 'railing' },

    // --- FLOOR 1 INTERIOR ROOM PARTITIONS ---
    // North Wing doors from East Mezzanine (x=145, y=-80)
    ...wallWithDoorX(-180, 180, -80, 142, 28, 10, 1),
    ...wallWithDoorY(0, -260, -80, -175, 28, 10, 1), // Warlord Suite & Jade Bathhouse
    // South Wing doors from East Mezzanine (x=145, y=+80)
    ...wallWithDoorX(-180, 180, 80, 142, 28, 10, 1),
    ...wallWithDoorY(0, 80, 260, 175, 28, 10, 1), // Imperial Library & Private Chamber
  ],
  furniture: [
    // Courtyard Imperial Fountain (North side of West promenade so promenade stays crystal open)
    { id: 'imp_fountain_n', floor: 0, lx: -285, ly: -155, w: 54, d: 54, kind: 'fountain', solid: true, action: 'fountain' },
    { id: 'imp_fountain_s', floor: 0, lx: -285, ly: 155, w: 54, d: 54, kind: 'fountain', solid: true, action: 'fountain' },
    // Great Hall Jade Carpet
    { id: 'imp_hall_rug', floor: 0, lx: -95, ly: 0, w: 105, d: 70, kind: 'rug', solid: false },
    // Floor 0 NW Reception & NE Banquet Kitchen
    { id: 'imp_rec_sofa', floor: 0, lx: -140, ly: -175, w: 26, d: 68, kind: 'sofa', solid: true },
    { id: 'imp_rec_tbl', floor: 0, lx: -90, ly: -175, w: 34, d: 34, kind: 'table_round', solid: true },
    { id: 'imp_banquet', floor: 0, lx: 85, ly: -145, w: 72, d: 38, kind: 'banquet_table', solid: true, action: 'feast' },
    { id: 'imp_k_counter', floor: 0, lx: 145, ly: -225, w: 58, d: 26, kind: 'kitchen_counter', solid: true },
    { id: 'imp_k_island', floor: 0, lx: 85, ly: -215, w: 48, d: 24, kind: 'kitchen_island', solid: true },
    // Floor 0 SW Living Room & SE Bedroom + Bath
    { id: 'imp_liv_sofa', floor: 0, lx: -140, ly: 175, w: 26, d: 68, kind: 'sofa', solid: true },
    { id: 'imp_liv_tbl', floor: 0, lx: -88, ly: 175, w: 34, d: 24, kind: 'table_round', solid: true },
    { id: 'imp_guest_bed', floor: 0, lx: 90, ly: 130, w: 52, d: 44, kind: 'bed', solid: true, action: 'rest' },
    { id: 'imp_bath0_tub', floor: 0, lx: 130, ly: 225, w: 42, d: 26, kind: 'bathtub', solid: true },
    { id: 'imp_bath0_vanity', floor: 0, lx: 35, ly: 232, w: 36, d: 22, kind: 'vanity', solid: true },
    // Floor 1 North Master Suite & Jade Bathhouse
    { id: 'imp_master_bed', floor: 1, lx: -95, ly: -210, w: 58, d: 48, kind: 'bed', solid: true, action: 'rest' },
    { id: 'imp_master_rug', floor: 1, lx: -95, ly: -165, w: 76, d: 76, kind: 'rug', solid: false },
    { id: 'imp_master_wardrobe', floor: 1, lx: -152, ly: -115, w: 24, d: 44, kind: 'wardrobe', solid: true },
    { id: 'imp_jade_tub', floor: 1, lx: 105, ly: -215, w: 48, d: 34, kind: 'bathtub', solid: true },
    { id: 'imp_jade_vanity', floor: 1, lx: 145, ly: -135, w: 24, d: 44, kind: 'vanity', solid: true },
    // Floor 1 South Imperial Library, Study & Royal Treasure Chest
    { id: 'imp_lib_desk', floor: 1, lx: -95, ly: 165, w: 52, d: 28, kind: 'desk', solid: true, action: 'library' },
    { id: 'imp_lib_shelf', floor: 1, lx: -152, ly: 220, w: 22, d: 65, kind: 'bookshelf', solid: true },
    { id: 'imp_vault_chest', floor: 1, lx: 85, ly: 215, w: 30, d: 22, kind: 'chest', solid: true, action: 'treasure' },
    { id: 'imp_se_bed', floor: 1, lx: 120, ly: 135, w: 48, d: 42, kind: 'bed', solid: true, action: 'rest' },
  ],
  lights: [
    // Warm Amber & Jade Chandeliers inside every room
    { lx: -75, ly: 0, floor: 1, kind: 'chandelier', color: '#ffe0a3', intensity: 3.1, distance: 32 },
    { lx: -95, ly: -170, floor: 0, kind: 'chandelier', color: '#ffd888', intensity: 2.3, distance: 20 },
    { lx: 90, ly: -170, floor: 0, kind: 'chandelier', color: '#ffe2a6', intensity: 2.3, distance: 20 },
    { lx: -95, ly: 170, floor: 0, kind: 'chandelier', color: '#ffd888', intensity: 2.3, distance: 20 },
    { lx: 90, ly: 170, floor: 0, kind: 'sconce', color: '#ffcf6e', intensity: 2.0, distance: 18 },
    { lx: -95, ly: -170, floor: 1, kind: 'chandelier', color: '#ffe0a3', intensity: 2.3, distance: 20 },
    { lx: 95, ly: -170, floor: 1, kind: 'sconce', color: '#a7f3d0', intensity: 2.0, distance: 18 },
    { lx: -95, ly: 170, floor: 1, kind: 'chandelier', color: '#ffe0a3', intensity: 2.3, distance: 20 },
    { lx: 95, ly: 170, floor: 1, kind: 'sconce', color: '#ffd888', intensity: 2.0, distance: 18 },
    // Exterior Gate & Courtyard Garden Lamps
    { lx: -380, ly: -85, floor: 'exterior', kind: 'garden_lamp', color: '#ffd166', intensity: 2.5, distance: 24 },
    { lx: -380, ly: 85, floor: 'exterior', kind: 'garden_lamp', color: '#ffd166', intensity: 2.5, distance: 24 },
    { lx: -245, ly: -75, floor: 'exterior', kind: 'garden_lamp', color: '#a7f3d0', intensity: 2.1, distance: 18 },
    { lx: -245, ly: 75, floor: 'exterior', kind: 'garden_lamp', color: '#a7f3d0', intensity: 2.1, distance: 18 },
    { lx: -60, ly: 280, floor: 'exterior', kind: 'garden_lamp', color: '#ffd166', intensity: 2.2, distance: 18 },
  ],
};

export const PALACES: PalaceBlueprint[] = [SOLARIUM_PALACE, IMPERIAL_PALACE];

/* ============================================================================
   UNIFIED PALACE PHYSICS, MULTI-FLOOR ELEVATION & COLLISION ENGINE
============================================================================ */

export function getPalaceAt(x: number, y: number): { palace: PalaceBlueprint; insideBuilding: boolean; inGrounds: boolean } | null {
  for (const p of PALACES) {
    const lx = x - p.cx;
    const ly = y - p.cy;
    const inGrounds =
      lx >= p.groundsRect.xMin - 40 &&
      lx <= p.groundsRect.xMax + 40 &&
      ly >= p.groundsRect.yMin - 40 &&
      ly <= p.groundsRect.yMax + 40;
    if (!inGrounds) continue;
    const insideBuilding =
      lx >= p.buildingRect.xMin &&
      lx <= p.buildingRect.xMax &&
      ly >= p.buildingRect.yMin &&
      ly <= p.buildingRect.yMax;
    return { palace: p, insideBuilding, inGrounds: true };
  }
  return null;
}

/** Smoothly flattens terrain across each palace estate so buildings sit flush on flat stone/garden grounds */
export function getPalaceTerrainOverride(x: number, y: number): { weight: number; targetY: number } | null {
  for (const p of PALACES) {
    const lx = x - p.cx;
    const ly = y - p.cy;
    const pad = 95;
    if (
      lx >= p.groundsRect.xMin - pad &&
      lx <= p.groundsRect.xMax + pad &&
      ly >= p.groundsRect.yMin - pad &&
      ly <= p.groundsRect.yMax + pad
    ) {
      const dx = Math.max(0, p.groundsRect.xMin - lx, lx - p.groundsRect.xMax);
      const dy = Math.max(0, p.groundsRect.yMin - ly, ly - p.groundsRect.yMax);
      const dist = Math.hypot(dx, dy);
      if (dist <= 0.1) return { weight: 1, targetY: p.baseTerrainY };
      if (dist < pad) {
        const w = 1 - dist / pad;
        return { weight: w * w * (3 - 2 * w), targetY: p.baseTerrainY };
      }
    }
  }
  return null;
}

function pointInRect(lx: number, ly: number, r: PalaceRect, pad = 0): boolean {
  return lx >= r.xMin - pad && lx <= r.xMax + pad && ly >= r.yMin - pad && ly <= r.yMax + pad;
}

/**
 * Computes player floor (0 or 1) and continuous elevation (in game units above terrain)
 * cleanly supporting walking up/down staircases and across Floor 1 rooms & balconies.
 */
export function computePalaceFloorAndElevation(
  x: number,
  y: number,
  prevFloor: number,
  region: string
): { floor: number; elevation: number; palaceId: string | null } {
  if (region !== 'main') return { floor: 0, elevation: 0, palaceId: null };

  for (const p of PALACES) {
    const lx = x - p.cx;
    const ly = y - p.cy;
    if (!pointInRect(lx, ly, p.groundsRect, 60)) continue;

    // 1. Check staircases (smooth ramp between 0 and PALACE_FLOOR_HEIGHT_GU)
    for (const st of p.stairs) {
      if (lx >= st.xMin && lx <= st.xMax && ly >= st.yMin - 6 && ly <= st.yMax + 6) {
        let ratio = 0;
        if (st.dir === 'north') {
          ratio = (st.yMax - ly) / Math.max(1, st.yMax - st.yMin);
        } else if (st.dir === 'south') {
          ratio = (ly - st.yMin) / Math.max(1, st.yMax - st.yMin);
        } else if (st.dir === 'east') {
          ratio = (lx - st.xMin) / Math.max(1, st.xMax - st.xMin);
        } else {
          ratio = (st.xMax - lx) / Math.max(1, st.xMax - st.xMin);
        }
        ratio = Math.max(0, Math.min(1, ratio));
        return {
          floor: ratio >= 0.52 ? 1 : 0,
          elevation: ratio * PALACE_FLOOR_HEIGHT_GU,
          palaceId: p.id,
        };
      }
    }

    // 2. If currently on Floor 1, stay on Floor 1 while over any Floor 1 slab
    if (prevFloor === 1) {
      const onUpperSlab = p.floor1Slabs.some((slab) => pointInRect(lx, ly, slab, 6));
      if (onUpperSlab) {
        return { floor: 1, elevation: PALACE_FLOOR_HEIGHT_GU, palaceId: p.id };
      }
    }

    // 3. Otherwise Ground Floor (marble podium slightly elevated +8gu inside building)
    const inBuilding = pointInRect(lx, ly, p.buildingRect, 4);
    return {
      floor: 0,
      elevation: inBuilding ? 8 : 0,
      palaceId: p.id,
    };
  }

  return { floor: 0, elevation: 0, palaceId: null };
}

function circleIntersectsSegment(
  cx: number,
  cy: number,
  r: number,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  halfThick: number
): boolean {
  const vx = x2 - x1;
  const vy = y2 - y1;
  const lenSq = vx * vx + vy * vy;
  if (lenSq < 0.001) return Math.hypot(cx - x1, cy - y1) < r + halfThick;
  let tVal = ((cx - x1) * vx + (cy - y1) * vy) / lenSq;
  tVal = Math.max(0, Math.min(1, tVal));
  const px = x1 + tVal * vx;
  const py = y1 + tVal * vy;
  return Math.hypot(cx - px, cy - py) < r + halfThick;
}

/** Checks exact per-floor palace walls, railings, and solid furniture */
export function checkPalaceCollision(
  x: number,
  y: number,
  floor: number,
  radius: number,
  region: string
): boolean {
  if (region !== 'main') return false;

  for (const p of PALACES) {
    const lx = x - p.cx;
    const ly = y - p.cy;
    if (!pointInRect(lx, ly, p.groundsRect, 30)) continue;

    // Check walls matching current floor
    for (const w of p.walls) {
      if (w.floor !== 'both' && w.floor !== floor) continue;
      if (circleIntersectsSegment(lx, ly, radius, w.x1, w.y1, w.x2, w.y2, w.thickness * 0.5)) {
        return true;
      }
    }

    // Check solid furniture on current floor
    for (const f of p.furniture) {
      if (!f.solid || f.floor !== floor) continue;
      const hw = f.w * 0.45 + radius * 0.72;
      const hd = f.d * 0.45 + radius * 0.72;
      if (Math.abs(lx - f.lx) < hw && Math.abs(ly - f.ly) < hd) {
        return true;
      }
    }

    // Prevent falling off Floor 1 open balconies/mezzanine into atrium void
    if (floor === 1) {
      const onStairs = p.stairs.some(
        (st) => lx >= st.xMin - 4 && lx <= st.xMax + 4 && ly >= st.yMin - 8 && ly <= st.yMax + 8
      );
      const onSlab = p.floor1Slabs.some((sl) => pointInRect(lx, ly, sl, -radius * 0.4));
      if (!onStairs && !onSlab) return true;
    }
  }
  return false;
}

/** Blocks arrows/bullets from passing through solid palace exterior/interior walls */
export function checkPalaceProjectileHit(x: number, y: number, z: number, region: string): boolean {
  if (region !== 'main') return false;
  const projFloor: 0 | 1 = z >= PALACE_FLOOR_HEIGHT_GU * 0.65 ? 1 : 0;

  for (const p of PALACES) {
    const lx = x - p.cx;
    const ly = y - p.cy;
    if (!pointInRect(lx, ly, p.groundsRect, 20)) continue;
    for (const w of p.walls) {
      if (w.kind === 'railing') continue; // can shoot over low balcony railings!
      if (w.floor !== 'both' && w.floor !== projFloor) continue;
      if (circleIntersectsSegment(lx, ly, 4, w.x1, w.y1, w.x2, w.y2, w.thickness * 0.5)) {
        return true;
      }
    }
  }
  return false;
}

export function getPalaceNearestInteractive(
  px: number,
  py: number,
  floor: number,
  region: string,
  lang: LanguageCode = 'en'
): { dist: number; target: InteractionTarget } | null {
  if (region !== 'main') return null;
  let bestDist = 78;
  let bestTarget: InteractionTarget | null = null;

  for (const p of PALACES) {
    const lx = px - p.cx;
    const ly = py - p.cy;
    if (!pointInRect(lx, ly, p.groundsRect, 40)) continue;

    for (const f of p.furniture) {
      if (!f.action || f.floor !== floor) continue;
      const d = Math.hypot(lx - f.lx, ly - f.ly);
      if (d < bestDist) {
        bestDist = d;
        const label =
          f.action === 'rest'
            ? t(lang, 'palaceRestLabel')
            : f.action === 'feast'
            ? t(lang, 'palaceFeastLabel')
            : f.action === 'fountain'
            ? t(lang, 'palaceFountainLabel')
            : f.action === 'treasure'
            ? t(lang, 'palaceTreasureLabel')
            : t(lang, 'palaceLibraryLabel');
        const actionLabel =
          f.action === 'rest'
            ? t(lang, 'palaceRestAction')
            : f.action === 'feast'
            ? t(lang, 'palaceFeastAction')
            : f.action === 'fountain'
            ? t(lang, 'palaceFountainAction')
            : f.action === 'treasure'
            ? t(lang, 'palaceTreasureAction')
            : t(lang, 'palaceLibraryAction');
        bestTarget = {
          kind: 'palace_object',
          id: f.id,
          label,
          actionLabel,
          icon: f.action === 'rest' ? 'bed' : f.action === 'feast' ? 'food' : f.action === 'fountain' ? 'water' : 'chest',
          x: p.cx + f.lx,
          y: p.cy + f.ly,
          palaceAction: f.action,
          palaceId: p.id,
        };
      }
    }
  }

  return bestTarget ? { dist: bestDist, target: bestTarget } : null;
}

/* ============================================================================
   3D PALACE PROCEDURAL TEXTURES & ARCHITECTURE BUILDER
============================================================================ */

function makeCanvasTex(
  size: number,
  draw: (ctx: CanvasRenderingContext2D, s: number) => void,
  repeatX = 1,
  repeatY = 1
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  draw(ctx, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  return tex;
}

export interface PalaceRenderHandle {
  group: THREE.Group;
  interiorLights: THREE.PointLight[];
  exteriorLights: THREE.PointLight[];
  windowMeshes: THREE.Mesh[];
  fountainRings: THREE.Mesh[];
  dispose: () => void;
}

export function buildPalaces3D(options: {
  quality: ResolvedGraphicsQuality;
  shadowQuality: ShadowQuality;
}): PalaceRenderHandle {
  const root = new THREE.Group();
  const interiorLights: THREE.PointLight[] = [];
  const exteriorLights: THREE.PointLight[] = [];
  const windowMeshes: THREE.Mesh[] = [];
  const fountainRings: THREE.Mesh[] = [];
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };
  const trackTex = (tx: THREE.CanvasTexture): THREE.CanvasTexture => {
    textures.push(tx);
    return tx;
  };

  const texRes = options.quality === 'low' ? 128 : 256;
  const castShadows = options.shadowQuality === 'high' || options.shadowQuality === 'medium';

  // Rich procedural marble, dark basalt, parquet wood, stone paving, and royal rug textures
  const creamMarbleTex = trackTex(
    makeCanvasTex(
      texRes,
      (ctx, s) => {
        ctx.fillStyle = '#f4efe6';
        ctx.fillRect(0, 0, s, s);
        ctx.strokeStyle = 'rgba(182, 165, 138, 0.35)';
        ctx.lineWidth = 2;
        for (let i = 0; i < 10; i++) {
          ctx.beginPath();
          ctx.moveTo((i * s) / 10, 0);
          ctx.bezierCurveTo(s * 0.3, s * 0.4, s * 0.7, s * 0.6, ((i + 2) * s) / 10, s);
          ctx.stroke();
        }
        ctx.strokeStyle = 'rgba(155, 140, 120, 0.4)';
        ctx.strokeRect(0, 0, s / 2, s / 2);
        ctx.strokeRect(s / 2, s / 2, s / 2, s / 2);
      },
      6,
      6
    )
  );

  const imperialTileTex = trackTex(
    makeCanvasTex(
      texRes,
      (ctx, s) => {
        ctx.fillStyle = '#252b31';
        ctx.fillRect(0, 0, s, s);
        ctx.fillStyle = '#1b2226';
        ctx.fillRect(0, 0, s / 2, s / 2);
        ctx.fillRect(s / 2, s / 2, s / 2, s / 2);
        ctx.strokeStyle = 'rgba(16, 185, 129, 0.25)';
        ctx.lineWidth = 2;
        ctx.strokeRect(2, 2, s - 4, s - 4);
      },
      6,
      6
    )
  );

  const parquetTex = trackTex(
    makeCanvasTex(
      texRes,
      (ctx, s) => {
        ctx.fillStyle = '#8b572a';
        ctx.fillRect(0, 0, s, s);
        for (let y = 0; y < s; y += s / 8) {
          ctx.fillStyle = (y / (s / 8)) % 2 === 0 ? 'rgba(65, 34, 10, 0.25)' : 'rgba(185, 126, 68, 0.18)';
          ctx.fillRect(0, y, s, s / 8 - 1);
        }
      },
      5,
      5
    )
  );

  const pavingTex = trackTex(
    makeCanvasTex(
      texRes,
      (ctx, s) => {
        ctx.fillStyle = '#cbbba2';
        ctx.fillRect(0, 0, s, s);
        ctx.strokeStyle = 'rgba(110, 96, 78, 0.42)';
        ctx.lineWidth = 2;
        const step = s / 4;
        for (let x = 0; x < s; x += step) {
          for (let y = 0; y < s; y += step) {
            ctx.strokeRect(x + 1, y + 1, step - 2, step - 2);
          }
        }
      },
      4,
      4
    )
  );

  for (const palace of PALACES) {
    const pGroup = new THREE.Group();
    pGroup.position.set(palace.cx * WORLD_SCALE, palace.baseTerrainY, palace.cy * WORLD_SCALE);
    const isImperial = palace.theme === 'imperial';

    // Theme Palette Materials
    const wallMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: isImperial ? '#2b3138' : '#f3ead9',
        roughness: 0.72,
        metalness: isImperial ? 0.14 : 0.04,
      })
    );
    const perimeterMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: isImperial ? '#374151' : '#e6dcc8',
        roughness: 0.82,
        metalness: 0.08,
      })
    );
    const trimMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: isImperial ? '#10b981' : '#d4a64a',
        roughness: 0.34,
        metalness: 0.62,
      })
    );
    const goldMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#f5b82e',
        roughness: 0.25,
        metalness: 0.78,
      })
    );
    const floor0Mat = trackMat(
      new THREE.MeshStandardMaterial({
        map: isImperial ? imperialTileTex : creamMarbleTex,
        roughness: 0.32,
        metalness: 0.08,
      })
    );
    const floor1Mat = trackMat(
      new THREE.MeshStandardMaterial({
        map: parquetTex,
        roughness: 0.48,
        metalness: 0.05,
      })
    );
    const pavingMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: pavingTex,
        color: isImperial ? '#94a3b8' : '#efe3ce',
        roughness: 0.86,
      })
    );
    const roofMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: isImperial ? '#0f172a' : '#c05638',
        roughness: 0.64,
        metalness: isImperial ? 0.28 : 0.08,
      })
    );
    const woodFurnMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: isImperial ? '#4a2614' : '#7c4a24',
        roughness: 0.56,
      })
    );
    const fabricMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: isImperial ? '#065f46' : '#8b1e24',
        roughness: 0.85,
      })
    );
    const pillowMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#fff8ec',
        roughness: 0.78,
      })
    );
    const waterMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#38bdf8',
        emissive: '#0284c7',
        emissiveIntensity: 0.45,
        roughness: 0.14,
        metalness: 0.2,
      })
    );
    const windowGlowMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#fef08a',
        emissive: '#f59e0b',
        emissiveIntensity: 0.95,
        transparent: true,
        opacity: 0.72,
        roughness: 0.18,
      })
    );

    const addBox = (
      wM: number,
      hM: number,
      dM: number,
      xM: number,
      yM: number,
      zM: number,
      mat: THREE.Material,
      shadow = castShadows
    ) => {
      const m = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(wM, hM, dM)), mat);
      m.position.set(xM, yM, zM);
      m.castShadow = shadow;
      m.receiveShadow = true;
      pGroup.add(m);
      return m;
    };

    // 1. Landscaped Estate Courtyard Lawn & Paved Royal Walkways
    const gw = (palace.groundsRect.xMax - palace.groundsRect.xMin) * WORLD_SCALE;
    const gd = (palace.groundsRect.yMax - palace.groundsRect.yMin) * WORLD_SCALE;
    const gcx = ((palace.groundsRect.xMin + palace.groundsRect.xMax) * 0.5) * WORLD_SCALE;
    const gcz = ((palace.groundsRect.yMin + palace.groundsRect.yMax) * 0.5) * WORLD_SCALE;
    const gardenLawn = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(gw, 0.16, gd)),
      trackMat(new THREE.MeshStandardMaterial({ color: isImperial ? '#1e462a' : '#2e6f38', roughness: 0.92 }))
    );
    gardenLawn.position.set(gcx, 0.04, gcz);
    gardenLawn.receiveShadow = true;
    pGroup.add(gardenLawn);

    for (const wk of palace.walkways) {
      const ww = (wk.xMax - wk.xMin) * WORLD_SCALE;
      const wd = (wk.yMax - wk.yMin) * WORLD_SCALE;
      addBox(
        ww,
        0.18,
        wd,
        ((wk.xMin + wk.xMax) * 0.5) * WORLD_SCALE,
        0.1,
        ((wk.yMin + wk.yMax) * 0.5) * WORLD_SCALE,
        pavingMat,
        false
      );
    }

    // 2. Ground Floor Podium Marble Slab (+0.4m = +8 game units)
    const bw = (palace.buildingRect.xMax - palace.buildingRect.xMin) * WORLD_SCALE;
    const bd = (palace.buildingRect.yMax - palace.buildingRect.yMin) * WORLD_SCALE;
    const bcx = ((palace.buildingRect.xMin + palace.buildingRect.xMax) * 0.5) * WORLD_SCALE;
    const bcz = ((palace.buildingRect.yMin + palace.buildingRect.yMax) * 0.5) * WORLD_SCALE;
    addBox(bw + 0.6, 0.42, bd + 0.6, bcx, 0.21, bcz, floor0Mat, false);

    // 3. Upper Floor (Floor 1) Slabs & Coffered Ceilings
    for (const slab of palace.floor1Slabs) {
      const sw = (slab.xMax - slab.xMin) * WORLD_SCALE;
      const sd = (slab.yMax - slab.yMin) * WORLD_SCALE;
      const scx = ((slab.xMin + slab.xMax) * 0.5) * WORLD_SCALE;
      const scz = ((slab.yMin + slab.yMax) * 0.5) * WORLD_SCALE;
      addBox(sw, 0.28, sd, scx, PALACE_FLOOR_HEIGHT_M - 0.1, scz, floor1Mat, castShadows);
    }

    // Grand Roof & Skylight Dome over Central Duplex Atrium
    addBox(bw + 1.4, 0.45, bd + 1.4, bcx, PALACE_FLOOR_HEIGHT_M * 2 + 0.22, bcz, roofMat, castShadows);
    // Decorative Roof Cornice + Crown Parapet + Glowing Skylight Cupola
    addBox(bw + 1.8, 0.28, bd + 1.8, bcx, PALACE_FLOOR_HEIGHT_M * 2 + 0.52, bcz, trimMat, false);
    const domeBase = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(3.2, 4.1, 1.8, 12)),
      roofMat
    );
    domeBase.position.set(bcx, PALACE_FLOOR_HEIGHT_M * 2 + 1.35, bcz);
    pGroup.add(domeBase);
    const domeCupola = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(2.7, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.52)),
      goldMat
    );
    domeCupola.position.set(bcx, PALACE_FLOOR_HEIGHT_M * 2 + 2.15, bcz);
    pGroup.add(domeCupola);

    // 4. Grand Staircase Steps (real 3D stepped marble treads!)
    for (const st of palace.stairs) {
      const numSteps = 16;
      const sw = (st.xMax - st.xMin) * WORLD_SCALE;
      const sd = (st.yMax - st.yMin) * WORLD_SCALE;
      const scx = ((st.xMin + st.xMax) * 0.5) * WORLD_SCALE;
      const scz = ((st.yMin + st.yMax) * 0.5) * WORLD_SCALE;
      for (let i = 0; i < numSteps; i++) {
        const frac = (i + 0.5) / numSteps;
        const stepY = 0.4 + frac * (PALACE_FLOOR_HEIGHT_M - 0.4);
        let sx = scx;
        let sz = scz;
        let treadW = sw;
        let treadD = sd / numSteps;
        if (st.dir === 'north') {
          sz = st.yMax * WORLD_SCALE - frac * sd;
        } else if (st.dir === 'south') {
          sz = st.yMin * WORLD_SCALE + frac * sd;
        } else if (st.dir === 'east') {
          sx = st.xMin * WORLD_SCALE + frac * sw;
          treadW = sw / numSteps;
          treadD = sd;
        } else {
          sx = st.xMax * WORLD_SCALE - frac * sw;
          treadW = sw / numSteps;
          treadD = sd;
        }
        addBox(treadW + 0.08, 0.34, treadD + 0.08, sx, stepY - 0.14, sz, i % 2 === 0 ? floor0Mat : trimMat, false);
      }
    }

    // 5. Walls, Tall Illuminated Windows, Balcony Railings & Open Grand Perimeter Gates
    for (const w of palace.walls) {
      const dx = (w.x2 - w.x1) * WORLD_SCALE;
      const dz = (w.y2 - w.y1) * WORLD_SCALE;
      const len = Math.hypot(dx, dz);
      if (len < 0.1) continue;
      const angle = Math.atan2(dx, dz);
      const midX = ((w.x1 + w.x2) * 0.5) * WORLD_SCALE;
      const midZ = ((w.y1 + w.y2) * 0.5) * WORLD_SCALE;
      const thickM = Math.max(0.28, w.thickness * WORLD_SCALE);

      const buildWallOnFloor = (fl: 0 | 1) => {
        const baseY = fl === 0 ? 0.4 : PALACE_FLOOR_HEIGHT_M;
        const hM =
          w.height ??
          (w.kind === 'perimeter' ? 3.4 : w.kind === 'railing' ? 1.15 : PALACE_FLOOR_HEIGHT_M - 0.1);
        const segGroup = new THREE.Group();
        segGroup.position.set(midX, baseY + hM * 0.5, midZ);
        segGroup.rotation.y = angle + Math.PI / 2;

        const mat = w.kind === 'perimeter' ? perimeterMat : w.kind === 'railing' ? trimMat : wallMat;
        const mainMesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(len, hM, thickM)), mat);
        mainMesh.castShadow = castShadows && w.kind !== 'railing';
        mainMesh.receiveShadow = true;
        segGroup.add(mainMesh);

        // Decorative crown/base trim on major walls
        if (w.kind !== 'railing') {
          const cap = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(len + 0.1, 0.22, thickM + 0.14)), trimMat);
          cap.position.y = hM * 0.5 - 0.1;
          segGroup.add(cap);
        }

        // Tall luminous palace windows along exterior facade walls
        if (w.kind === 'window' && len >= 3.2) {
          const count = Math.max(1, Math.floor(len / 3.8));
          for (let i = 0; i < count; i++) {
            const wx = -len * 0.5 + ((i + 0.5) / count) * len;
            const winMesh = new THREE.Mesh(
              trackGeo(new THREE.BoxGeometry(1.45, 2.15, thickM + 0.08)),
              windowGlowMat
            );
            winMesh.position.set(wx, 0.15, 0);
            segGroup.add(winMesh);
            windowMeshes.push(winMesh);
          }
        }
        pGroup.add(segGroup);
      };

      if (w.floor === 'both') {
        buildWallOnFloor(0);
        buildWallOnFloor(1);
      } else {
        buildWallOnFloor(w.floor);
      }
    }

    // 6. Grand Gate Archways & Front Portico Columns (visually unmistakable entrances!)
    const addGrandGateArch = (xM: number, zM: number, rotY: number, spanM: number) => {
      const gArch = new THREE.Group();
      gArch.position.set(xM, 0, zM);
      gArch.rotation.y = rotY;
      [-spanM * 0.5, spanM * 0.5].forEach((px) => {
        const pillar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.1, 5.2, 1.1)), perimeterMat);
        pillar.position.set(px, 2.6, 0);
        pillar.castShadow = castShadows;
        const finial = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.55, 10, 8)), goldMat);
        finial.position.set(px, 5.55, 0);
        gArch.add(pillar, finial);
      });
      // High overhead lintel (never blocks player walking underneath!)
      const lintel = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(spanM + 1.6, 0.9, 1.25)), trimMat);
      lintel.position.set(0, 4.95, 0);
      gArch.add(lintel);
      pGroup.add(gArch);
    };

    if (palace.id === 'solarium') {
      addGrandGateArch(0, 350 * WORLD_SCALE, 0, 7.6);
      addGrandGateArch(-380 * WORLD_SCALE, 0, Math.PI / 2, 6.6);
      // Palace front portico columns flanking open main doorway
      [-3.4, 3.4].forEach((cxM) => {
        const col = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.36, 0.44, PALACE_FLOOR_HEIGHT_M * 1.9, 10)), wallMat);
        col.position.set(cxM, PALACE_FLOOR_HEIGHT_M * 0.95, 194 * WORLD_SCALE);
        col.castShadow = castShadows;
        pGroup.add(col);
      });
    } else {
      addGrandGateArch(-380 * WORLD_SCALE, 0, Math.PI / 2, 7.6);
      addGrandGateArch(-60 * WORLD_SCALE, 280 * WORLD_SCALE, 0, 6.4);
      [-3.4, 3.4].forEach((czM) => {
        const col = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.38, 0.46, PALACE_FLOOR_HEIGHT_M * 1.9, 10)), wallMat);
        col.position.set(-194 * WORLD_SCALE, PALACE_FLOOR_HEIGHT_M * 0.95, czM);
        col.castShadow = castShadows;
        pGroup.add(col);
      });
    }

    // 7. Interior & Courtyard Luxury Furniture
    for (const f of palace.furniture) {
      const fx = f.lx * WORLD_SCALE;
      const fz = f.ly * WORLD_SCALE;
      const fy = f.floor === 1 ? PALACE_FLOOR_HEIGHT_M + 0.05 : 0.42;
      const fw = f.w * WORLD_SCALE;
      const fd = f.d * WORLD_SCALE;
      const fg = new THREE.Group();
      fg.position.set(fx, fy, fz);

      switch (f.kind) {
        case 'rug': {
          const rug = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(fw, 0.04, fd)), fabricMat);
          rug.position.y = 0.02;
          const border = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(fw * 0.86, 0.045, fd * 0.86)), goldMat);
          border.position.y = 0.025;
          fg.add(rug, border);
          break;
        }
        case 'bed': {
          const frame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(fw, 0.38, fd)), woodFurnMat);
          frame.position.y = 0.22;
          const mattress = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(fw * 0.92, 0.34, fd * 0.9)), pillowMat);
          mattress.position.y = 0.5;
          const blanket = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(fw * 0.65, 0.36, fd * 0.88)), fabricMat);
          blanket.position.set(fw * 0.14, 0.51, 0);
          const head = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24, 1.35, fd)), woodFurnMat);
          head.position.set(-fw * 0.46, 0.68, 0);
          fg.add(frame, mattress, blanket, head);
          break;
        }
        case 'sofa': {
          const base = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(fw, 0.45, fd)), fabricMat);
          base.position.y = 0.25;
          const back = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(fw * 0.28, 0.85, fd)), fabricMat);
          back.position.set(-fw * 0.35, 0.55, 0);
          fg.add(base, back);
          break;
        }
        case 'banquet_table':
        case 'desk':
        case 'table_round': {
          const isRound = f.kind === 'table_round';
          const top = new THREE.Mesh(
            isRound
              ? trackGeo(new THREE.CylinderGeometry(fw * 0.5, fw * 0.5, 0.14, 14))
              : trackGeo(new THREE.BoxGeometry(fw, 0.14, fd)),
            woodFurnMat
          );
          top.position.y = 0.78;
          const leg = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(fw * 0.45, 0.75, fd * 0.45)), woodFurnMat);
          leg.position.y = 0.38;
          fg.add(top, leg);
          if (f.kind === 'banquet_table') {
            const platter = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.32, 0.25, 0.12, 10)), goldMat);
            platter.position.y = 0.91;
            fg.add(platter);
          }
          break;
        }
        case 'kitchen_counter':
        case 'kitchen_island':
        case 'vanity': {
          const cab = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(fw, 0.86, fd)), woodFurnMat);
          cab.position.y = 0.43;
          const counter = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(fw + 0.12, 0.12, fd + 0.12)), floor0Mat);
          counter.position.y = 0.9;
          fg.add(cab, counter);
          break;
        }
        case 'bathtub': {
          const outer = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(fw, 0.65, fd)), pillowMat);
          outer.position.y = 0.32;
          const water = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(fw * 0.8, 0.12, fd * 0.74)), waterMat);
          water.position.y = 0.62;
          fg.add(outer, water);
          break;
        }
        case 'bookshelf':
        case 'wardrobe': {
          const body = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(fw, 2.2, fd)), woodFurnMat);
          body.position.y = 1.1;
          fg.add(body);
          if (f.kind === 'bookshelf') {
            for (let s = 0; s < 3; s++) {
              const row = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(fw + 0.04, 0.28, fd * 0.86)), s % 2 === 0 ? fabricMat : goldMat);
              row.position.y = 0.55 + s * 0.58;
              fg.add(row);
            }
          }
          break;
        }
        case 'chest': {
          const box = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(fw, 0.65, fd)), woodFurnMat);
          box.position.y = 0.32;
          const band = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(fw + 0.06, 0.18, fd + 0.06)), goldMat);
          band.position.y = 0.52;
          fg.add(box, band);
          break;
        }
        case 'fountain': {
          const basin = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(fw * 0.48, fw * 0.54, 0.65, 12)), perimeterMat);
          basin.position.y = 0.32;
          const pool = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(fw * 0.42, fw * 0.42, 0.12, 12)), waterMat);
          pool.position.y = 0.62;
          const spire = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.24, 0.36, 1.5, 10)), trimMat);
          spire.position.y = 0.95;
          const ring = new THREE.Mesh(
            trackGeo(new THREE.TorusGeometry(fw * 0.32, 0.06, 6, 18)),
            waterMat
          );
          ring.rotation.x = Math.PI / 2;
          ring.position.y = 0.72;
          fountainRings.push(ring);
          fg.add(basin, pool, spire, ring);
          break;
        }
        case 'planter': {
          const pot = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.45, 0.32, 0.6, 8)), trimMat);
          pot.position.y = 0.3;
          const bush = new THREE.Mesh(
            trackGeo(new THREE.DodecahedronGeometry(0.55, 1)),
            trackMat(new THREE.MeshStandardMaterial({ color: '#2e8b3c', roughness: 0.82 }))
          );
          bush.position.y = 0.85;
          fg.add(pot, bush);
          break;
        }
      }
      pGroup.add(fg);
    }

    // 8. Chandeliers, Wall Sconces & Courtyard Garden Lamps (Crucial for Luminous Night Interiors!)
    const bulbMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#fff3c4',
        emissive: '#ffb74d',
        emissiveIntensity: 2.2,
      })
    );
    for (const l of palace.lights) {
      const lxM = l.lx * WORLD_SCALE;
      const lzM = l.ly * WORLD_SCALE;
      const lyM =
        l.floor === 'exterior'
          ? 2.85
          : l.floor === 1
          ? PALACE_FLOOR_HEIGHT_M * 2 - 0.65
          : PALACE_FLOOR_HEIGHT_M - 0.65;

      if (l.kind === 'chandelier') {
        const ring = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.72, 0.08, 6, 16)), goldMat);
        ring.rotation.x = Math.PI / 2;
        ring.position.set(lxM, lyM, lzM);
        const core = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.32, 0)), bulbMat);
        core.position.set(lxM, lyM - 0.15, lzM);
        pGroup.add(ring, core);
      } else if (l.kind === 'garden_lamp') {
        const post = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.1, 0.14, 2.7, 7)), trimMat);
        post.position.set(lxM, 1.35, lzM);
        const globe = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.28, 8, 8)), bulbMat);
        globe.position.set(lxM, 2.85, lzM);
        pGroup.add(post, globe);
      } else {
        const sconce = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.2, 8, 8)), bulbMat);
        sconce.position.set(lxM, lyM, lzM);
        pGroup.add(sconce);
      }

      // Add real Three.js PointLights (budgeted by Graphics Preset; primary chandeliers always active!)
      const allowLight =
        options.quality === 'ultra' ||
        options.quality === 'high' ||
        (options.quality === 'medium' && l.kind !== 'sconce') ||
        (options.quality === 'low' && l.kind === 'chandelier');

      if (allowLight) {
        const pt = new THREE.PointLight(l.color, l.intensity, l.distance, 1.35);
        pt.position.set(lxM, lyM - 0.35, lzM);
        pGroup.add(pt);
        if (l.floor === 'exterior') {
          exteriorLights.push(pt);
        } else {
          interiorLights.push(pt);
        }
      }
    }

    root.add(pGroup);
  }

  return {
    group: root,
    interiorLights,
    exteriorLights,
    windowMeshes,
    fountainRings,
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
    },
  };
}
