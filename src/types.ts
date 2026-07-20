// CinePlan - Core Type Definitions

export type ObjectCategory = 'structure' | 'actor' | 'camera' | 'lighting' | 'grip' | 'set';

export interface Point {
  x: number;
  y: number;
}

export interface CanvasObject {
  id: string;
  type: string;
  category: ObjectCategory;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number; // degrees
  scaleX: number;
  scaleY: number;
  locked: boolean;
  visible: boolean;
  layerId: string;
  label: string;
  color: string;
  opacity: number;
  // Camera specific
  fov?: number; // field of view angle in degrees
  focalLength?: number; // mm
  cameraHeight?: number; // meters
  cameraType?: string;
  // Light specific
  beamAngle?: number; // degrees
  intensity?: number; // percentage
  colorTemp?: number; // Kelvin
  lightColor?: string;
  diffusion?: number; // percentage
  lightHeight?: number; // meters
  lightType?: string;
  // Actor specific
  actorPose?: 'standing' | 'sitting' | 'lying' | 'group';
  lookDirection?: number; // degrees
  moveDirection?: number; // degrees
  moveDistance?: number; // meters
  // Marks
  mark?: string; // A, B, C, etc.
  // Group
  groupId?: string;
}

export interface Layer {
  id: string;
  name: string;
  visible: boolean;
  locked: boolean;
  color: string;
  order: number;
}

export interface ProjectMeta {
  name: string;
  script: string;
  scene: string;
  take: string;
  location: string;
  time: string;
  notes: string;
}

export interface HistoryEntry {
  objects: CanvasObject[];
  layers: Layer[];
}

export type ToolMode = 'select' | 'pan' | 'measure';

export interface ViewState {
  zoom: number;
  panX: number;
  panY: number;
}

export interface ObjectDefinition {
  type: string;
  category: ObjectCategory;
  label: string;
  icon: string;
  defaultWidth: number;
  defaultHeight: number;
  defaultColor: string;
  defaults: Partial<CanvasObject>;
}

export interface SnapResult {
  x: number;
  y: number;
  snapped: boolean;
  snapLines: SnapLine[];
}

export interface SnapLine {
  type: 'horizontal' | 'vertical';
  position: number;
}

export interface MeasureResult {
  from: Point;
  to: Point;
  distance: number; // meters
}
