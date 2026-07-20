'use client';

import React from 'react';
import {
  // Category icons
  Buildings,
  MaskHappy,
  VideoCamera,
  Lightbulb,
  Wrench,
  Armchair,
  // Structure
  RectangleDashed,
  Door,
  WindowsLogo,
  Stairs,
  Circle,
  Square,
  // Actors
  Person,
  Chair,
  Bed,
  Users,
  // Camera
  Camera,
  FilmSlate,
  Stack,
  LineVertical,
  ArrowsClockwise,
  Truck,
  ArrowsLeftRight,
  PersonSimple,
  Crane,
  AirplaneTilt,
  // Lighting
  Sun,
  Flashlight,
  SquareHalfBottom,
  GridFour,
  BatteryVerticalFull,
  SunDim,
  Target,
  Lamp,
  // Grip
  Alien,
  MicrophoneStage,
  FlagBanner,
  Diamond,
  Cloud,
  SquareHalf,
  Cube,
  CircleDashed,
  // Set
  Table,
  Tree,
  Car,
  Monitor,
  Package,
  Lockers,
  // Template icons
  ChatCircle,
  MusicNote,
  // Fallback
  Question,
} from '@phosphor-icons/react';

// ---------------------------------------------------------------------------
// Category icon mapping
// ---------------------------------------------------------------------------
const categoryIconMap: Record<string, React.ElementType> = {
  structure: Buildings,
  actor: MaskHappy,
  camera: VideoCamera,
  lighting: Lightbulb,
  grip: Wrench,
  set: Armchair,
};

// ---------------------------------------------------------------------------
// Object type icon mapping
// ---------------------------------------------------------------------------
const objectIconMap: Record<string, React.ElementType> = {
  // Structure
  wall: RectangleDashed,
  door: Door,
  window: WindowsLogo,
  stairs: Stairs,
  column: Circle,
  floor: Square,

  // Actors
  'person-standing': Person,
  'person-sitting': Chair,
  'person-lying': Bed,
  'person-group': Users,

  // Cameras
  'camera-generic': VideoCamera,
  'camera-dslr': Camera,
  'camera-cinema': FilmSlate,
  tripod: Stack,
  monopod: LineVertical,
  gimbal: ArrowsClockwise,
  dolly: Truck,
  slider: ArrowsLeftRight,
  steadicam: PersonSimple,
  crane: Crane,
  drone: AirplaneTilt,

  // Lighting
  cob: Sun,
  fresnel: Flashlight,
  softbox: SquareHalfBottom,
  'led-panel': GridFour,
  'led-tube': BatteryVerticalFull,
  hmi: SunDim,
  spot: Target,
  practical: Lamp,
  'light-window': WindowsLogo,

  // Grip
  'c-stand': Alien,
  boom: MicrophoneStage,
  flag: FlagBanner,
  reflector: Diamond,
  diffuser: Cloud,
  'neg-fill': SquareHalf,
  'apple-box': Cube,
  sandbag: CircleDashed,

  // Set
  table: Table,
  sofa: Armchair,
  chair: Chair,
  bed: Bed,
  wardrobe: Lockers,
  tv: Monitor,
  plant: Tree,
  car: Car,
  misc: Package,
};

// ---------------------------------------------------------------------------
// Template icon mapping
// ---------------------------------------------------------------------------
const templateIconMap: Record<string, React.ElementType> = {
  interview: MicrophoneStage,
  dialogue: ChatCircle,
  'music-video': MusicNote,
  commercial: Package,
  'short-film': FilmSlate,
};

// ---------------------------------------------------------------------------
// Public helpers — return the component type (useful for static references)
// ---------------------------------------------------------------------------

/**
 * Returns the Phosphor icon component for a given category ID.
 * Falls back to `Question` when the category is unknown.
 */
export function getCategoryIcon(categoryId: string): React.ElementType {
  return categoryIconMap[categoryId] ?? Question;
}

/**
 * Returns the Phosphor icon component for a given object type string.
 * Falls back to `Question` when the type is unknown.
 */
export function getObjectIcon(type: string): React.ElementType {
  return objectIconMap[type] ?? Question;
}

/**
 * Returns the Phosphor icon component for a given template ID.
 * Falls back to `Question` when the template is unknown.
 */
export function getTemplateIcon(templateId: string): React.ElementType {
  return templateIconMap[templateId] ?? Question;
}

// ---------------------------------------------------------------------------
// Ready-to-use rendering components (avoids "component created during render"
// lint errors that arise from `const Icon = getXYZIcon(id); <Icon … />`)
// ---------------------------------------------------------------------------

interface IconRenderProps {
  size?: number;
  weight?: 'thin' | 'light' | 'regular' | 'bold' | 'fill' | 'duotone';
  className?: string;
}

interface CategoryIconProps extends IconRenderProps {
  categoryId: string;
}

/** Render a Phosphor icon for a given category ID. */
export function CategoryIcon({ categoryId, size = 14, weight = 'bold', className }: CategoryIconProps) {
  const Comp = categoryIconMap[categoryId] ?? Question;
  return <Comp size={size} weight={weight} className={className} />;
}

interface ObjectIconProps extends IconRenderProps {
  type: string;
}

/** Render a Phosphor icon for a given object type. */
export function ObjectIcon({ type, size = 18, weight = 'bold', className }: ObjectIconProps) {
  const Comp = objectIconMap[type] ?? Question;
  return <Comp size={size} weight={weight} className={className} />;
}

interface TemplateIconProps extends IconRenderProps {
  templateId: string;
}

/** Render a Phosphor icon for a given template ID. */
export function TemplateIcon({ templateId, size = 28, weight = 'bold', className }: TemplateIconProps) {
  const Comp = templateIconMap[templateId] ?? Question;
  return <Comp size={size} weight={weight} className={className} />;
}
