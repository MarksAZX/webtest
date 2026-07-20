import { create } from 'zustand';
import { v4 as uuidv4 } from 'uuid';
import { 
  saveProjectToIndexedDB,
  fetchProjectsFromIndexedDB,
  deleteProjectFromIndexedDB
} from '@/lib/indexeddb';

// We always have IndexedDB available, so database is always configured
const isDatabaseConfigured = () => true;

export interface SceneObject {
  id: string;
  type: 'camera' | 'light' | 'actor' | 'grip' | 'structure' | 'prop';
  subType: string;
  x: number;
  y: number;
  rotation: number;
  width: number;
  height: number;
  name: string;
  color: string;
  locked: boolean;
  hidden: boolean;
  
  // Camera fields
  brand?: string;
  fov?: number; // Cone angle in degrees
  focalLength?: number; // mm
  camHeight?: number; // meters
  targetX?: number; // Camera movement track target / path
  targetY?: number;

  // Light fields
  role?: 'key' | 'fill' | 'back' | 'practical' | 'none';
  intensity?: number; // 0 - 100
  temperature?: number; // Kelvin (2000 - 10000)
  beamAngle?: number; // beam cone angle (10 - 180)
  diffusion?: boolean;
  lightHeight?: number; // meters

  // Actor fields
  pose?: 'standing' | 'sitting' | 'lying' | 'group';
  movementEndX?: number; // Actor movement path end
  movementEndY?: number;
  showMovementLine?: boolean;
  showFov?: boolean;
  showBeam?: boolean;
}

export interface CineScene {
  id: string;
  name: string;
  objects: SceneObject[];
}

export interface ProjectMetadata {
  name: string;
  description: string;
  script: string;
  scene: string;
  take: string;
  location: string;
  time: string;
  notes: string;
  director?: string;
  camera?: string;
  roll?: string;
  fps?: string;
  sound?: string;
  prodCo?: string;
  thumbnailUrl?: string;
}

export interface CineProject {
  id: string;
  name: string;
  description: string;
  updatedAt: string;
  metadata: ProjectMetadata;
  scenes: CineScene[];
}

interface CinePlanStore {
  projects: CineProject[];
  currentProjectId: string | null;
  currentSceneId: string | null;
  objects: SceneObject[];
  selectedIds: string[];
  toolMode: 'select' | 'pan' | 'measure' | 'eraser';
  snapEnabled: boolean;
  showCones: boolean;
  showFovs: boolean;
  showMovementLines: boolean;
  showCameraTracks: boolean;
  isPresentationMode: boolean;
  syncStatus: 'idle' | 'syncing' | 'error' | 'offline';
  supabaseError: string | null;
  viewState: { zoom: number; x: number; y: number };
  
  // History
  history: SceneObject[][];
  historyIndex: number;

  // Project Meta fields
  projectMeta: ProjectMetadata;

  // Measurement Tool temp state
  measurePoints: { x: number; y: number }[] | null;

  // Actions
  loadProjects: () => Promise<void>;
  retrySupabaseSync: () => Promise<void>;
  createProject: (name: string, description: string) => CineProject;
  deleteProject: (id: string) => void;
  openScene: (projectId: string, sceneId: string) => void;
  saveCurrentScene: () => void;
  
  setObjects: (objects: SceneObject[]) => void;
  addObject: (obj: Omit<SceneObject, 'id'>) => void;
  updateObject: (id: string, updates: Partial<SceneObject>) => void;
  updateObjectLocally: (id: string, updates: Partial<SceneObject>) => void;
  deleteSelected: () => void;
  duplicateSelected: () => void;
  selectAll: () => void;
  setSelectedIds: (ids: string[]) => void;
  setToolMode: (mode: 'select' | 'pan' | 'measure' | 'eraser') => void;
  setSnapEnabled: (enabled: boolean) => void;
  setShowCones: (enabled: boolean) => void;
  setShowFovs: (enabled: boolean) => void;
  setShowMovementLines: (enabled: boolean) => void;
  setShowCameraTracks: (enabled: boolean) => void;
  setPresentationMode: (enabled: boolean) => void;
  setViewState: (updates: Partial<{ zoom: number; x: number; y: number }>) => void;
  resetView: () => void;
  updateMetadata: (updates: Partial<ProjectMetadata>) => void;
  updateProjectMetadata: (projectId: string, updates: Partial<ProjectMetadata>) => void;
  
  // History Actions
  pushHistory: (newObjects: SceneObject[]) => void;
  undo: () => void;
  redo: () => void;
  
  // Measurement Tool Actions
  setMeasurePoints: (points: { x: number; y: number }[] | null) => void;

  // Presets and Templates
  loadTemplate: (templateName: 'interview' | 'dialogue' | 'short' | 'music_video' | 'commercial') => void;
}

const initialMetadata: ProjectMetadata = {
  name: 'Nova Planta de Cena',
  description: '',
  script: '',
  scene: '1',
  take: '1',
  location: 'Estúdio A',
  time: 'Dia',
  notes: '',
  director: 'DIRETOR',
  camera: 'OPERADOR',
  roll: 'A01',
  fps: '24',
  sound: 'SYNC',
  prodCo: 'MINHA PRODUTORA',
  thumbnailUrl: '',
};

export const useCinePlanStore = create<CinePlanStore>((set, get) => ({
  projects: [],
  currentProjectId: null,
  currentSceneId: null,
  objects: [],
  selectedIds: [],
  toolMode: 'select',
  snapEnabled: true,
  showCones: true,
  showFovs: true,
  showMovementLines: true,
  showCameraTracks: true,
  isPresentationMode: false,
  syncStatus: 'idle',
  supabaseError: null,
  viewState: { zoom: 1, x: 100, y: 100 },
  history: [[]],
  historyIndex: 0,
  projectMeta: initialMetadata,
  measurePoints: null,

  loadProjects: async () => {
    // First read from LocalStorage for immediate UI response
    const saved = localStorage.getItem('cineplan-projects');
    if (saved) {
      try {
        const parsed = JSON.parse(saved) as CineProject[];
        set({ projects: parsed });
      } catch (e) {
        console.error('Failed to parse projects from localstorage', e);
      }
    }

    set({ syncStatus: 'syncing', supabaseError: null });
    
    try {
      const dbProjects = await fetchProjectsFromIndexedDB();
      
      // Merge local and IndexedDB projects (keep the newest version of each project)
      const local = get().projects;
      const mergedMap = new Map<string, CineProject>();
      
      // Load database projects
      dbProjects.forEach((item: any) => {
        mergedMap.set(item.id, {
          id: item.id,
          name: item.name,
          description: item.description || '',
          updatedAt: item.updatedAt || new Date().toISOString(),
          metadata: item.metadata || { ...initialMetadata, name: item.name },
          scenes: item.scenes || [],
        });
      });
      
      // Merge with local projects if local is newer
      local.forEach(p => {
        const existing = mergedMap.get(p.id);
        if (!existing || new Date(p.updatedAt).getTime() > new Date(existing.updatedAt).getTime()) {
          mergedMap.set(p.id, p);
          // If local is newer, save in background
          saveProjectToIndexedDB(p);
        }
      });

      const merged = Array.from(mergedMap.values()).sort(
        (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
      );

      localStorage.setItem('cineplan-projects', JSON.stringify(merged));
      set({ projects: merged, syncStatus: 'idle', supabaseError: null });
    } catch (err: any) {
      console.error('Error fetching from IndexedDB:', err);
      set({ 
        syncStatus: 'error', 
        supabaseError: err?.message || 'Erro IndexedDB'
      });
    }
  },

  retrySupabaseSync: async () => {
    await get().loadProjects();
    const { currentProjectId, projects } = get();
    if (currentProjectId) {
      const activeProject = projects.find(p => p.id === currentProjectId);
      if (activeProject) {
        set({ syncStatus: 'syncing' });
        try {
          await saveProjectToIndexedDB(activeProject);
          set({ syncStatus: 'idle', supabaseError: null });
        } catch (err: any) {
          set({ syncStatus: 'error', supabaseError: err?.message });
        }
      }
    }
  },

  createProject: (name, description) => {
    const newProject: CineProject = {
      id: uuidv4(),
      name,
      description,
      updatedAt: new Date().toISOString(),
      metadata: { ...initialMetadata, name },
      scenes: [
        {
          id: uuidv4(),
          name: 'Cena 1',
          objects: [],
        },
      ],
    };

    set((state) => {
      const projects = [newProject, ...state.projects];
      localStorage.setItem('cineplan-projects', JSON.stringify(projects));
      return { projects };
    });

    saveProjectToIndexedDB(newProject).catch((err) => {
      console.warn('Background IndexedDB save failed:', err);
    });

    return newProject;
  },

  deleteProject: (id) => {
    set((state) => {
      const projects = state.projects.filter((p) => p.id !== id);
      localStorage.setItem('cineplan-projects', JSON.stringify(projects));
      return {
        projects,
        currentProjectId: state.currentProjectId === id ? null : state.currentProjectId,
        currentSceneId: state.currentSceneId === id ? null : state.currentSceneId,
      };
    });

    deleteProjectFromIndexedDB(id).catch((err) => {
      console.warn('Background IndexedDB delete failed:', err);
    });
  },

  openScene: (projectId, sceneId) => {
    const state = get();
    const project = state.projects.find((p) => p.id === projectId);
    if (!project) return;

    let scene = project.scenes.find((s) => s.id === sceneId);
    if (!scene && project.scenes.length > 0) {
      scene = project.scenes[0];
    }

    if (scene) {
      set({
        currentProjectId: projectId,
        currentSceneId: scene.id,
        objects: scene.objects || [],
        selectedIds: [],
        projectMeta: project.metadata || { ...initialMetadata, name: project.name },
        history: [scene.objects || []],
        historyIndex: 0,
      });
    }
  },

  saveCurrentScene: () => {
    const { currentProjectId, currentSceneId, objects, projectMeta, projects } = get();
    if (!currentProjectId || !currentSceneId) return;

    set({ syncStatus: 'syncing' });

    const updatedProjects = projects.map((p) => {
      if (p.id === currentProjectId) {
        return {
          ...p,
          name: projectMeta.name,
          updatedAt: new Date().toISOString(),
          metadata: projectMeta,
          scenes: p.scenes.map((s) => {
            if (s.id === currentSceneId) {
              return { ...s, name: `Cena ${projectMeta.scene}`, objects };
            }
            return s;
          }),
        };
      }
      return p;
    });

    localStorage.setItem('cineplan-projects', JSON.stringify(updatedProjects));
    set({ projects: updatedProjects });

    const activeProject = updatedProjects.find(p => p.id === currentProjectId);
    if (activeProject) {
      saveProjectToIndexedDB(activeProject)
        .then(() => {
          set({ syncStatus: 'idle', supabaseError: null });
        })
        .catch((err: any) => {
          set({ syncStatus: 'error', supabaseError: err?.message || 'Error saving to IndexedDB' });
        });
    } else {
      set({ syncStatus: 'idle' });
    }
  },

  setObjects: (objects) => {
    set({ objects });
    get().pushHistory(objects);
  },

  addObject: (obj) => {
    const id = uuidv4();
    const newObj: SceneObject = { ...obj, id };
    
    // Auto increment default camera or light labels
    if (newObj.type === 'camera' && !newObj.name.includes('CAM')) {
      const existingCams = get().objects.filter(o => o.type === 'camera').length;
      newObj.name = `CAM ${String.fromCharCode(65 + existingCams)}`; // CAM A, CAM B...
    } else if (newObj.type === 'light' && !newObj.name.includes('LIGHT')) {
      const existingLights = get().objects.filter(o => o.type === 'light').length;
      newObj.name = `LUZ ${existingLights + 1}`;
    }

    const updated = [...get().objects, newObj];
    set({ objects: updated, selectedIds: [id] });
    get().pushHistory(updated);
    get().saveCurrentScene();
  },

  updateObject: (id, updates) => {
    const updated = get().objects.map((o) => {
      if (o.id === id) {
        return { ...o, ...updates } as SceneObject;
      }
      return o;
    });
    set({ objects: updated });
    get().pushHistory(updated);
    get().saveCurrentScene();
  },

  updateObjectLocally: (id, updates) => {
    set((state) => ({
      objects: state.objects.map((o) => (o.id === id ? { ...o, ...updates } : o)),
    }));
  },

  deleteSelected: () => {
    const { selectedIds, objects } = get();
    if (selectedIds.length === 0) return;
    const updated = objects.filter((o) => !selectedIds.includes(o.id));
    set({ objects: updated, selectedIds: [] });
    get().pushHistory(updated);
    get().saveCurrentScene();
  },

  duplicateSelected: () => {
    const { selectedIds, objects } = get();
    if (selectedIds.length === 0) return;

    const newObjects: SceneObject[] = [];
    const newIds: string[] = [];

    objects.forEach((o) => {
      if (selectedIds.includes(o.id)) {
        const copy: SceneObject = {
          ...o,
          id: uuidv4(),
          x: o.x + 30, // Offset position
          y: o.y + 30,
          name: `${o.name} (Cópia)`,
        };
        newObjects.push(copy);
        newIds.push(copy.id);
      }
    });

    const updated = [...objects, ...newObjects];
    set({ objects: updated, selectedIds: newIds });
    get().pushHistory(updated);
    get().saveCurrentScene();
  },

  selectAll: () => {
    const ids = get().objects.filter(o => !o.hidden && !o.locked).map(o => o.id);
    set({ selectedIds: ids });
  },

  setSelectedIds: (selectedIds) => set({ selectedIds }),
  setToolMode: (toolMode) => set({ toolMode }),
  setSnapEnabled: (snapEnabled) => set({ snapEnabled }),
  setShowCones: (showCones) => set({ showCones }),
  setShowFovs: (showFovs) => set({ showFovs }),
  setShowMovementLines: (showMovementLines) => set({ showMovementLines }),
  setShowCameraTracks: (showCameraTracks) => set({ showCameraTracks }),
  setPresentationMode: (isPresentationMode) => set({ isPresentationMode }),
  setViewState: (updates) => set((state) => ({ viewState: { ...state.viewState, ...updates } })),
  resetView: () => set({ viewState: { zoom: 1, x: 100, y: 100 } }),
  
  updateMetadata: (updates) => {
    set((state) => ({ projectMeta: { ...state.projectMeta, ...updates } }));
    get().saveCurrentScene();
  },

  updateProjectMetadata: (projectId, updates) => {
    set((state) => {
      const updatedProjects = state.projects.map((p) => {
        if (p.id === projectId) {
          const newMetadata = { ...p.metadata, ...updates };
          return {
            ...p,
            name: newMetadata.name || p.name,
            description: newMetadata.description !== undefined ? newMetadata.description : p.description,
            updatedAt: new Date().toISOString(),
            metadata: newMetadata,
          };
        }
        return p;
      });

      localStorage.setItem('cineplan-projects', JSON.stringify(updatedProjects));
      
      const currentMeta = state.currentProjectId === projectId 
        ? { ...state.projectMeta, ...updates } 
        : state.projectMeta;

      // Sync to IndexedDB in background
      const activeProject = updatedProjects.find(p => p.id === projectId);
      if (activeProject) {
        saveProjectToIndexedDB(activeProject).catch((err) => {
          console.warn('Background IndexedDB save failed:', err);
        });
      }

      return {
        projects: updatedProjects,
        projectMeta: currentMeta,
      };
    });
  },

  pushHistory: (newObjects) => {
    const { history, historyIndex } = get();
    const cleanHistory = history.slice(0, historyIndex + 1);
    set({
      history: [...cleanHistory, JSON.parse(JSON.stringify(newObjects))],
      historyIndex: cleanHistory.length,
    });
  },

  undo: () => {
    const { history, historyIndex } = get();
    if (historyIndex > 0) {
      const idx = historyIndex - 1;
      set({
        historyIndex: idx,
        objects: JSON.parse(JSON.stringify(history[idx])),
        selectedIds: [],
      });
      get().saveCurrentScene();
    }
  },

  redo: () => {
    const { history, historyIndex } = get();
    if (historyIndex < history.length - 1) {
      const idx = historyIndex + 1;
      set({
        historyIndex: idx,
        objects: JSON.parse(JSON.stringify(history[idx])),
        selectedIds: [],
      });
      get().saveCurrentScene();
    }
  },

  setMeasurePoints: (measurePoints) => set({ measurePoints }),

  loadTemplate: (templateName) => {
    let templateObjs: SceneObject[] = [];

    if (templateName === 'interview') {
      templateObjs = [
        {
          id: uuidv4(),
          type: 'actor',
          subType: 'Sitting',
          name: 'Entrevistador',
          x: 250,
          y: 250,
          rotation: 90,
          width: 40,
          height: 40,
          color: '#ef4444',
          locked: false,
          hidden: false,
          pose: 'sitting',
        },
        {
          id: uuidv4(),
          type: 'actor',
          subType: 'Sitting',
          name: 'Entrevistado',
          x: 450,
          y: 250,
          rotation: 270,
          width: 40,
          height: 40,
          color: '#34d399',
          locked: false,
          hidden: false,
          pose: 'sitting',
        },
        {
          id: uuidv4(),
          type: 'camera',
          subType: 'Cinema',
          name: 'CAM A (Geral)',
          x: 350,
          y: 450,
          rotation: 0,
          width: 30,
          height: 20,
          color: '#2563eb',
          locked: false,
          hidden: false,
          fov: 45,
          focalLength: 35,
          camHeight: 1.5,
          showFov: true,
        },
        {
          id: uuidv4(),
          type: 'camera',
          subType: 'DSLR',
          name: 'CAM B (Detalhe)',
          x: 180,
          y: 380,
          rotation: 45,
          width: 30,
          height: 20,
          color: '#3b82f6',
          locked: false,
          hidden: false,
          fov: 30,
          focalLength: 85,
          camHeight: 1.5,
          showFov: true,
        },
        {
          id: uuidv4(),
          type: 'light',
          subType: 'COB',
          name: 'Luz Principal (Key)',
          x: 150,
          y: 180,
          rotation: 135,
          width: 24,
          height: 24,
          color: '#fbbf24',
          locked: false,
          hidden: false,
          role: 'key',
          intensity: 80,
          temperature: 5600,
          beamAngle: 60,
          diffusion: true,
        },
        {
          id: uuidv4(),
          type: 'light',
          subType: 'Panel',
          name: 'Preenchimento (Fill)',
          x: 550,
          y: 180,
          rotation: 225,
          width: 24,
          height: 24,
          color: '#f59e0b',
          locked: false,
          hidden: false,
          role: 'fill',
          intensity: 40,
          temperature: 5600,
          beamAngle: 90,
          diffusion: true,
        },
        {
          id: uuidv4(),
          type: 'light',
          subType: 'Practical',
          name: 'Contra-Luz (Backlight)',
          x: 350,
          y: 100,
          rotation: 180,
          width: 20,
          height: 20,
          color: '#fcd34d',
          locked: false,
          hidden: false,
          role: 'back',
          intensity: 60,
          temperature: 3200,
          beamAngle: 45,
        },
        {
          id: uuidv4(),
          type: 'prop',
          subType: 'Sofa',
          name: 'Sofá de Estúdio',
          x: 350,
          y: 250,
          rotation: 0,
          width: 150,
          height: 60,
          color: '#8b5cf6',
          locked: false,
          hidden: false,
        }
      ];
    } else if (templateName === 'dialogue') {
      templateObjs = [
        {
          id: uuidv4(),
          type: 'actor',
          subType: 'Standing',
          name: 'Ator 1',
          x: 300,
          y: 300,
          rotation: 0,
          width: 40,
          height: 40,
          color: '#ef4444',
          locked: false,
          hidden: false,
          pose: 'standing',
          movementEndX: 400,
          movementEndY: 300,
          showMovementLine: true,
        },
        {
          id: uuidv4(),
          type: 'actor',
          subType: 'Standing',
          name: 'Ator 2',
          x: 500,
          y: 300,
          rotation: 180,
          width: 40,
          height: 40,
          color: '#3b82f6',
          locked: false,
          hidden: false,
          pose: 'standing',
        },
        {
          id: uuidv4(),
          type: 'camera',
          subType: 'Cinema',
          name: 'Câmera A',
          x: 250,
          y: 420,
          rotation: 15,
          width: 30,
          height: 20,
          color: '#10b981',
          locked: false,
          hidden: false,
          fov: 40,
          focalLength: 50,
          showFov: true,
        },
        {
          id: uuidv4(),
          type: 'camera',
          subType: 'Cinema',
          name: 'Câmera B',
          x: 550,
          y: 420,
          rotation: -15,
          width: 30,
          height: 20,
          color: '#10b981',
          locked: false,
          hidden: false,
          fov: 40,
          focalLength: 50,
          showFov: true,
        },
        {
          id: uuidv4(),
          type: 'light',
          subType: 'COB',
          name: 'Key Light Ator 1',
          x: 400,
          y: 150,
          rotation: 180,
          width: 24,
          height: 24,
          color: '#f59e0b',
          locked: false,
          hidden: false,
          intensity: 80,
          temperature: 5600,
          beamAngle: 80,
          showBeam: true,
        }
      ];
    } else {
      // Basic starter objects
      templateObjs = [
        {
          id: uuidv4(),
          type: 'actor',
          subType: 'Standing',
          name: 'Protagonista',
          x: 400,
          y: 250,
          rotation: 0,
          width: 40,
          height: 40,
          color: '#ef4444',
          locked: false,
          hidden: false,
        },
        {
          id: uuidv4(),
          type: 'camera',
          subType: 'Cinema',
          name: 'CAM A',
          x: 400,
          y: 450,
          rotation: 0,
          width: 30,
          height: 20,
          color: '#3b82f6',
          locked: false,
          hidden: false,
          fov: 45,
          focalLength: 35,
          showFov: true,
        }
      ];
    }

    set({ objects: templateObjs, selectedIds: [] });
    get().pushHistory(templateObjs);
    get().saveCurrentScene();
  }
}));
