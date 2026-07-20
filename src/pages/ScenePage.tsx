import React, { useEffect, useState, useRef, useSyncExternalStore } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useCinePlanStore } from '@/store/cineplan-store';
import CineCanvas from '@/components/canvas/CineCanvas';
import ObjectLibrary from '@/components/panels/ObjectLibrary';
import PropertiesPanel from '@/components/panels/PropertiesPanel';
import LayersPanel from '@/components/panels/LayersPanel';
import ProjectInfo from '@/components/panels/ProjectInfo';
import Toolbar from '@/components/toolbar/Toolbar';
import TemplateSelector from '@/components/panels/TemplateSelector';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetTitle } from '@/components/ui/sheet';
import {
  BookOpen, Info, SlidersHorizontal, ChevronLeft, ChevronRight,
  ArrowLeft, Film, Undo2, Redo2, Grid,
  HelpCircle, Cloud, CloudOff, RefreshCw, X, Layers,
  Hand, MousePointer2, Eraser, Ruler, Download
} from 'lucide-react';

type RightPanel = 'properties' | 'layers' | 'project';

const toolModeLabels: Record<string, string> = {
  select: 'Selecionar',
  pan: 'Mover Tela',
  measure: 'Medir Distância',
};

function SyncIndicator({ status }: { status: string }) {
  return (
    <div className="flex items-center gap-1.5" title={
      status === 'idle' ? 'Sincronizado' :
      status === 'syncing' ? 'Salvando...' :
      status === 'error' ? 'Erro na sincronização' :
      'Offline'
    }>
      {status === 'idle' && <Cloud size={12} className="text-emerald-500" />}
      {status === 'syncing' && <RefreshCw size={12} className="text-amber-500 animate-spin" />}
      {status === 'error' && <CloudOff size={12} className="text-destructive" />}
      {status === 'offline' && <CloudOff size={12} className="text-muted-foreground" />}
      <span className="text-[10px] font-medium hidden sm:inline">
        {status === 'idle' ? 'Salvo' : status === 'syncing' ? 'Sincronizando...' : 'Offline'}
      </span>
    </div>
  );
}

export default function ScenePage() {
  const navigate = useNavigate();
  const { id: projectId } = useParams<{ id: string }>();
  const store = useCinePlanStore();

  const [leftPanelOpen, setLeftPanelOpen] = useState(true);
  const [rightPanelTab, setRightPanelTab] = useState<RightPanel>('properties');
  const [rightPanelOpen, setRightPanelOpen] = useState(true);
  const [isMobile, setIsMobile] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobileRightOpen, setMobileRightOpen] = useState(false);
  const [templateOpen, setTemplateOpen] = useState(false);
  const [showShortcuts, setShowShortcuts] = useState(false);
  
  // Custom toast notifications for auto-saves
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Hydration-safe mounted check
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );

  const isMobileCheckedRef = useRef(false);
  const lastAutoSaveRef = useRef<string | null>(null);

  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < 1024);
    if (!isMobileCheckedRef.current) {
      check();
      isMobileCheckedRef.current = true;
    }
    window.addEventListener('resize', check);
    return () => window.removeEventListener('resize', check);
  }, []);

  // Show keyboard shortcut hint briefly on desktop
  useEffect(() => {
    if (mounted && !isMobile) {
      const timer = setTimeout(() => setShowShortcuts(true), 1200);
      const hideTimer = setTimeout(() => setShowShortcuts(false), 5000);
      return () => { clearTimeout(timer); clearTimeout(hideTimer); };
    }
  }, [mounted, isMobile]);

  // Load projects if needed and open the scene
  useEffect(() => {
    const s = useCinePlanStore.getState();
    if (s.projects.length === 0) {
      s.loadProjects();
    }
  }, []);

  // Open scene when project data is available
  useEffect(() => {
    if (store.projects.length > 0 && projectId) {
      const project = store.projects.find(p => p.id === projectId);
      if (project) {
        const sceneId = project.scenes[0]?.id;
        if (sceneId && store.currentSceneId !== sceneId) {
          store.openScene(project.id, sceneId);
        }
      }
    }
  }, [projectId, store.projects, store.currentSceneId]);

  // Auto-save periodically with built-in lightweight notification
  useEffect(() => {
    const interval = setInterval(() => {
      const s = useCinePlanStore.getState();
      if (s.currentSceneId) {
        s.saveCurrentScene();
        setToastMessage('Planta de cena salva automaticamente');
        setTimeout(() => setToastMessage(null), 3000);
      }
    }, 25000);
    return () => clearInterval(interval);
  }, []);

  // Global state listener that detects changes in the floor plan and project metadata,
  // and automatically pushes updates to the database to ensure constant synchronization.
  useEffect(() => {
    if (!store.currentSceneId) return;

    const timer = setTimeout(() => {
      store.saveCurrentScene();
      setToastMessage('Sincronização concluída (Banco de dados atualizado)');
      setTimeout(() => setToastMessage(null), 2000);
    }, 1200); // 1.2s debounce to avoid slamming DB while actively dragging elements

    return () => clearTimeout(timer);
  }, [store.objects, store.projectMeta, store.currentSceneId]);

  // Global keyboard shortcuts
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      // Help overlay
      if (e.key === '?' && !e.ctrlKey && !e.metaKey && !(e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement)) {
        setShowShortcuts(prev => !prev);
      }
      // Grid Snapping toggler
      if (e.key?.toLowerCase() === 'g' && !e.ctrlKey && !e.metaKey && !(e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement)) {
        store.setSnapEnabled(!store.snapEnabled);
      }
      // Select Mode
      if (e.key?.toLowerCase() === 'v' && !e.ctrlKey && !e.metaKey && !(e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement)) {
        store.setToolMode('select');
      }
      // Pan Mode
      if (e.key?.toLowerCase() === 'h' && !e.ctrlKey && !e.metaKey && !(e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement)) {
        store.setToolMode('pan');
      }
      // Measure Mode
      if (e.key?.toLowerCase() === 'm' && !e.ctrlKey && !e.metaKey && !(e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement)) {
        store.setToolMode('measure');
      }
      // Delete selected objects
      if ((e.key === 'Delete' || e.key === 'Backspace') && !(e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement)) {
        store.deleteSelected();
      }
      // Duplicate selected with Ctrl + D
      if (e.key?.toLowerCase() === 'd' && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        store.duplicateSelected();
      }
      // Undo with Ctrl + Z
      if (e.key?.toLowerCase() === 'z' && (e.ctrlKey || e.metaKey) && !e.shiftKey) {
        e.preventDefault();
        store.undo();
      }
      // Redo with Ctrl + Shift + Z or Ctrl + Y
      if ((e.key?.toLowerCase() === 'z' && (e.ctrlKey || e.metaKey) && e.shiftKey) || (e.key?.toLowerCase() === 'y' && (e.ctrlKey || e.metaKey))) {
        e.preventDefault();
        store.redo();
      }
      // Select All with Ctrl + A
      if (e.key?.toLowerCase() === 'a' && (e.ctrlKey || e.metaKey) && !(e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement)) {
        e.preventDefault();
        store.selectAll();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [store]);

  const rightTabItems: { id: RightPanel; label: string; icon: React.ElementType; mobileLabel: string }[] = [
    { id: 'properties', label: 'Props', icon: SlidersHorizontal, mobileLabel: 'Props' },
    { id: 'layers', label: 'Camadas', icon: Layers, mobileLabel: 'Camadas' },
    { id: 'project', label: 'Produção', icon: Info, mobileLabel: 'Projeto' },
  ];

  if (!mounted) return null;

  // Fully presentation mode view
  if (store.isPresentationMode) {
    return (
      <div className="h-screen w-screen flex flex-col overflow-hidden bg-background text-foreground animate-fade-in relative">
        <div className="absolute top-4 left-4 z-40 bg-background/90 backdrop-blur border border-border p-3.5 rounded-xl shadow-2xl max-w-sm flex flex-col gap-1 select-none pointer-events-auto">
          <h2 className="text-sm font-bold flex items-center gap-2">
            <Film className="w-4 h-4 text-primary" /> {store.projectMeta.name}
          </h2>
          <p className="text-xs text-muted-foreground font-medium">
            Cena {store.projectMeta.scene} • Plano {store.projectMeta.take}
          </p>
          {store.projectMeta.location && (
            <p className="text-[10px] text-muted-foreground">Locação: {store.projectMeta.location}</p>
          )}
          {store.projectMeta.script && (
            <p className="text-[10px] bg-muted p-2 rounded mt-2 max-h-[120px] overflow-y-auto italic">
              "{store.projectMeta.script}"
            </p>
          )}
          
          <Button 
            variant="destructive" 
            size="sm" 
            onClick={() => store.setPresentationMode(false)}
            className="w-full h-8 mt-2.5 text-xs font-bold"
          >
            Sair do Modo de Set
          </Button>
        </div>

        <main className="flex-1 relative min-h-0">
          <CineCanvas />
        </main>
      </div>
    );
  }

  // Mobile/Tablet Layout (collapsible responsive design using Radix Sheets)
  if (isMobile) {
    return (
      <div className="h-screen w-screen flex flex-col overflow-hidden bg-background text-foreground animate-fade-in">
        {/* Compact Mobile Header */}
        <header className="h-12 border-b border-border bg-background/95 backdrop-blur flex items-center px-2.5 gap-2 select-none" role="toolbar">
          <Button variant="ghost" size="sm" className="h-9 w-9 p-0" onClick={() => { store.saveCurrentScene(); navigate('/'); }} aria-label="Voltar">
            <ArrowLeft className="w-5 h-5 text-muted-foreground hover:text-foreground" />
          </Button>
          
          <Button variant="outline" size="sm" className="h-9 gap-1.5 px-2.5 text-xs font-bold" onClick={() => setMobileMenuOpen(true)} aria-label="Adicionar elementos">
            <BookOpen className="w-4 h-4 text-primary" />
            Add Objeto
          </Button>

          <div className="flex-1 min-w-0 bg-accent/60 rounded-lg px-2.5 py-1 flex items-center gap-1.5">
            <Film className="w-4 h-4 text-primary flex-shrink-0" />
            <span className="text-xs font-bold truncate leading-none text-foreground">{store.projectMeta.name}</span>
          </div>

          <div className="flex items-center gap-1">
            <Button variant="ghost" size="sm" className="h-9 w-9 p-0" onClick={() => store.undo()} aria-label="Desfazer">
              <Undo2 className="w-4 h-4" />
            </Button>
            <Button variant="ghost" size="sm" className="h-9 w-9 p-0" onClick={() => store.redo()} aria-label="Refazer">
              <Redo2 className="w-4 h-4" />
            </Button>
            <Button variant="ghost" size="sm" className="h-9 w-9 p-0" onClick={() => setMobileRightOpen(true)} aria-label="Propriedades">
              <SlidersHorizontal className="w-4 h-4 text-primary" />
            </Button>
          </div>
        </header>

        {/* Workspace */}
        <main className="flex-1 relative min-h-0">
          <CineCanvas />
          
          {/* Floating Mobile Toolbar */}
          <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex items-center bg-[#18181b]/95 backdrop-blur shadow-2xl border border-white/10 rounded-full px-2 py-1.5 gap-1 z-20">
            <button 
              onClick={() => store.setToolMode('select')}
              className={`p-2.5 rounded-full transition-all ${store.toolMode === 'select' ? 'bg-primary text-primary-foreground shadow-sm' : 'text-zinc-400 hover:text-zinc-100'}`}
              title="Selecionar"
            >
              <MousePointer2 size={18} />
            </button>
            <button 
              onClick={() => store.setToolMode('pan')}
              className={`p-2.5 rounded-full transition-all ${store.toolMode === 'pan' ? 'bg-primary text-primary-foreground shadow-sm' : 'text-zinc-400 hover:text-zinc-100'}`}
              title="Mover (Hand)"
            >
              <Hand size={18} />
            </button>
            <button 
              onClick={() => store.setToolMode('eraser')}
              className={`p-2.5 rounded-full transition-all ${store.toolMode === 'eraser' ? 'bg-red-500 text-white shadow-sm' : 'text-zinc-400 hover:text-red-400'}`}
              title="Apagar"
            >
              <Eraser size={18} />
            </button>
            <div className="w-px h-6 bg-white/10 mx-1" />
            <button 
              onClick={() => store.setToolMode('measure')}
              className={`p-2.5 rounded-full transition-all ${store.toolMode === 'measure' ? 'bg-amber-500 text-black shadow-sm' : 'text-zinc-400 hover:text-amber-400'}`}
              title="Régua"
            >
              <Ruler size={18} />
            </button>
            <div className="w-px h-6 bg-white/10 mx-1" />
            <button 
              onClick={() => window.dispatchEvent(new CustomEvent('export-canvas'))}
              className="p-2.5 rounded-full transition-all text-blue-400 hover:bg-blue-500 hover:text-white"
              title="Exportar PNG"
            >
              <Download size={18} />
            </button>
          </div>
        </main>

        {/* Lightweight Mobile Status Bar */}
        <footer className="h-8 border-t border-border bg-background flex items-center justify-between px-3 text-[10px] text-muted-foreground select-none">
          <div className="flex items-center gap-1.5 font-semibold text-primary uppercase">
            <span className="w-1.5 h-1.5 bg-primary rounded-full animate-pulse" />
            {toolModeLabels[store.toolMode] || store.toolMode}
          </div>
          <span>{store.objects.length} objs</span>
          <SyncIndicator status={store.syncStatus} />
        </footer>

        {/* Left Drawer Library for Mobile */}
        <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
          <SheetContent side="left" className="w-[280px] p-0 border-r border-border bg-background">
            <SheetTitle className="sr-only">Biblioteca de Objetos</SheetTitle>
            <div className="h-full">
              <ObjectLibrary />
            </div>
          </SheetContent>
        </Sheet>

        {/* Right Drawer Properties Tab for Mobile */}
        <Sheet open={mobileRightOpen} onOpenChange={setMobileRightOpen}>
          <SheetContent side="right" className="w-[280px] p-0 border-l border-border bg-background">
            <SheetTitle className="sr-only">Propriedades e Configurações</SheetTitle>
            <div className="h-full flex flex-col">
              <div className="flex border-b border-border bg-muted/20" role="tablist">
                {rightTabItems.map(tab => (
                  <button key={tab.id} role="tab" aria-selected={rightPanelTab === tab.id}
                    onClick={() => setRightPanelTab(tab.id)}
                    className={`flex-1 px-2.5 py-3 text-[10px] font-bold uppercase tracking-wider transition-colors focus-visible:outline-none ${
                      rightPanelTab === tab.id ? 'text-primary border-b-2 border-primary bg-background' : 'text-muted-foreground'
                    }`}
                  >
                    <tab.icon className="w-4 h-4 mx-auto mb-1" aria-hidden="true" />
                    {tab.mobileLabel}
                  </button>
                ))}
              </div>
              <div className="flex-1 overflow-hidden">
                {rightPanelTab === 'properties' && <PropertiesPanel />}
                {rightPanelTab === 'layers' && <LayersPanel />}
                {rightPanelTab === 'project' && <ProjectInfo />}
              </div>
            </div>
          </SheetContent>
        </Sheet>

        {/* Shortcuts / Help popup */}
        {showShortcuts && <ShortcutsOverlay onClose={() => setShowShortcuts(false)} isMobile />}
      </div>
    );
  }

  // Full Desktop Layout
  return (
    <div className="h-screen w-screen flex flex-col overflow-hidden bg-background text-foreground animate-fade-in">
      <Toolbar onTemplateOpen={() => setTemplateOpen(true)} onHelpOpen={() => setShowShortcuts(prev => !prev)} />

      <div className="flex-1 flex overflow-hidden relative">
        {/* Collapsible Left Panel */}
        <aside 
          className={`border-r border-border bg-background transition-all duration-300 ease-in-out flex-shrink-0 relative ${
            leftPanelOpen ? 'w-60 xl:w-64' : 'w-0'
          } overflow-hidden`}
          aria-label="Biblioteca"
        >
          <div className="h-full w-60 xl:w-64">
            <ObjectLibrary />
          </div>
        </aside>

        {/* Toggle left tab button */}
        <button 
          onClick={() => setLeftPanelOpen(!leftPanelOpen)}
          className="absolute z-20 bg-background border border-border rounded-r-md p-1.5 hover:bg-accent transition-all duration-300 ease-in-out shadow-lg"
          style={{ 
            left: leftPanelOpen ? '239px' : '0px', 
            top: '50%', 
            transform: 'translateY(-50%)',
            transition: 'left 0.3s ease-in-out' 
          }}
          aria-label={leftPanelOpen ? 'Fechar biblioteca' : 'Abrir biblioteca'}
        >
          {leftPanelOpen ? <ChevronLeft size={14} /> : <ChevronRight size={14} />}
        </button>

        {/* Central Canvas workspace */}
        <main className="flex-1 relative min-h-0">
          <CineCanvas />
        </main>

        {/* Toggle right tab button */}
        <button 
          onClick={() => setRightPanelOpen(!rightPanelOpen)}
          className="absolute z-20 bg-background border border-border rounded-l-md p-1.5 hover:bg-accent transition-all duration-300 ease-in-out shadow-lg"
          style={{ 
            right: rightPanelOpen ? '255px' : '0px', 
            top: '50%', 
            transform: 'translateY(-50%)',
            transition: 'right 0.3s ease-in-out' 
          }}
          aria-label={rightPanelOpen ? 'Fechar painel' : 'Abrir painel'}
        >
          {rightPanelOpen ? <ChevronRight size={14} /> : <ChevronLeft size={14} />}
        </button>

        {/* Collapsible Right Panel with multi-tab selector */}
        <aside 
          className={`border-l border-border bg-background transition-all duration-300 ease-in-out flex-shrink-0 ${
            rightPanelOpen ? 'w-64' : 'w-0'
          } overflow-hidden`}
          aria-label="Painel de propriedades"
        >
          <div className="h-full w-64 flex flex-col bg-background">
            {/* Properties tabs selector */}
            <div className="flex border-b border-border bg-muted/20" role="tablist">
              {rightTabItems.map(tab => (
                <button 
                  key={tab.id} 
                  role="tab" 
                  aria-selected={rightPanelTab === tab.id}
                  onClick={() => setRightPanelTab(tab.id)}
                  className={`flex-1 px-2 py-3 text-[10px] font-bold uppercase tracking-wider transition-colors focus-visible:outline-none ${
                    rightPanelTab === tab.id 
                      ? 'text-primary border-b-2 border-primary bg-background' 
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  <tab.icon className="w-3.5 h-3.5 mx-auto mb-0.5" aria-hidden="true" />
                  {tab.label}
                </button>
              ))}
            </div>
            {/* Tab content viewer */}
            <div className="flex-1 overflow-hidden">
              {rightPanelTab === 'properties' && <PropertiesPanel />}
              {rightPanelTab === 'layers' && <LayersPanel />}
              {rightPanelTab === 'project' && <ProjectInfo />}
            </div>
          </div>
        </aside>
      </div>

      {/* Elegant Footer workspace info */}
      <footer className="h-6 border-t border-border bg-background flex items-center px-4 text-[10px] text-muted-foreground gap-4 select-none justify-between">
        <div className="flex items-center gap-4">
          <button onClick={() => { store.saveCurrentScene(); navigate('/'); }} className="hover:text-foreground transition-colors flex items-center gap-1">
            <ArrowLeft size={10} /> Voltar à Produção
          </button>
          <span>•</span>
          <span>{store.objects.length} objetos carregados</span>
          <span>•</span>
          <span>{store.selectedIds.length} selecionados</span>
        </div>

        <div className="flex items-center gap-4">
          <span>Zoom: {Math.round(store.viewState.zoom * 100)}%</span>
          <span>•</span>
          <SyncIndicator status={store.syncStatus} />
        </div>
      </footer>

      {/* Preset Dialog selector */}
      <TemplateSelector open={templateOpen} onClose={() => setTemplateOpen(false)} />

      {/* Floating interactive keyboard shortcuts alert helper */}
      {showShortcuts && <ShortcutsOverlay onClose={() => setShowShortcuts(false)} isMobile={false} />}

      {/* Lightweight Custom Toast Overlay */}
      {toastMessage && (
        <div className="fixed bottom-10 left-1/2 -translate-x-1/2 z-50 bg-emerald-600 text-white px-4 py-2 rounded-lg shadow-2xl border border-emerald-500 text-xs font-semibold flex items-center gap-2 animate-fade-in select-none">
          <Cloud className="w-4 h-4 animate-bounce" />
          <span>{toastMessage}</span>
        </div>
      )}
    </div>
  );
}

/* ── Interactive Keyboard Shortcuts Modal Overlay ───────────────────────────── */
function ShortcutsOverlay({ onClose, isMobile }: { onClose: () => void; isMobile: boolean }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm select-none" onClick={onClose}>
      <div
        className="bg-card border border-border/80 rounded-xl p-5 shadow-2xl flex flex-col gap-4 pointer-events-auto max-w-sm mx-4"
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <h4 className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Atalhos de Teclado & Dicas</h4>
          <button onClick={onClose} className="p-1 rounded-full hover:bg-accent text-muted-foreground hover:text-foreground">
            <X size={14} />
          </button>
        </div>
        
        <div className="grid grid-cols-2 gap-x-6 gap-y-1.5 text-xs">
          <span className="text-muted-foreground">Ferramenta Seleção</span>
          <span className="text-foreground font-mono font-bold">V</span>
          <span className="text-muted-foreground">Mover Tela (Pan)</span>
          <span className="text-foreground font-mono font-bold">H</span>
          <span className="text-muted-foreground">Trena de Medição</span>
          <span className="text-foreground font-mono font-bold">M</span>
          <span className="text-muted-foreground">Desfazer Ação</span>
          <span className="text-foreground font-mono font-bold">Ctrl + Z</span>
          <span className="text-muted-foreground">Refazer Ação</span>
          <span className="text-foreground font-mono font-bold">Ctrl + Shift + Z</span>
          <span className="text-muted-foreground">Duplicar Seleção</span>
          <span className="text-foreground font-mono font-bold">Ctrl + D</span>
          <span className="text-muted-foreground">Selecionar Tudo</span>
          <span className="text-foreground font-mono font-bold">Ctrl + A</span>
          <span className="text-muted-foreground">Ajustar Grade</span>
          <span className="text-foreground font-mono font-bold">G</span>
          <span className="text-muted-foreground">Deletar Objeto</span>
          <span className="text-foreground font-mono font-bold">Del / Backsp</span>
        </div>

        {isMobile && (
          <div className="mt-2 pt-2.5 border-t border-border/50 w-full text-[11px] text-muted-foreground text-center leading-relaxed">
            Toque nos objetos da biblioteca para inseri-los no set. Arraste-os diretamente para posicioná-los ou rotacioná-los.
          </div>
        )}

        <Button
          onClick={onClose}
          size="sm"
          className="w-full text-xs font-semibold h-8"
        >
          Entendido, Fechar!
        </Button>
      </div>
    </div>
  );
}
