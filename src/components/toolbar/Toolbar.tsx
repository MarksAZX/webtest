import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useCinePlanStore } from '@/store/cineplan-store';
import { Button } from '@/components/ui/button';
import { useTheme } from 'next-themes';
import { 
  ArrowLeft, Undo2, Redo2, Copy, Trash2, Grid, Sun, Moon,
  MousePointer, Hand, Ruler, Eraser, Play, Clapperboard, Layers, HelpCircle,
  Eye, EyeOff, LayoutTemplate, MonitorPlay, Download
} from 'lucide-react';

interface ToolbarProps {
  onTemplateOpen: () => void;
  onHelpOpen: () => void;
}

export default function Toolbar({ onTemplateOpen, onHelpOpen }: ToolbarProps) {
  const navigate = useNavigate();
  const { theme, setTheme } = useTheme();
  const {
    projectMeta,
    objects,
    selectedIds,
    toolMode,
    snapEnabled,
    showCones,
    showFovs,
    showMovementLines,
    showCameraTracks,
    isPresentationMode,
    undo,
    redo,
    historyIndex,
    history,
    deleteSelected,
    duplicateSelected,
    setToolMode,
    setSnapEnabled,
    setShowCones,
    setShowFovs,
    setShowMovementLines,
    setShowCameraTracks,
    setPresentationMode,
    saveCurrentScene,
  } = useCinePlanStore();

  const handleBackToProjects = () => {
    saveCurrentScene();
    navigate('/');
  };

  const handleToggleTheme = () => {
    setTheme(theme === 'dark' ? 'light' : 'dark');
  };

  return (
    <header className="h-14 border-b border-border bg-background flex items-center justify-between px-4 z-20 shrink-0 select-none">
      {/* Left side: Back & Project Metadata */}
      <div className="flex items-center gap-4">
        <Button
          variant="ghost"
          size="sm"
          onClick={handleBackToProjects}
          className="h-9 gap-1.5 text-xs text-muted-foreground hover:text-foreground hover:bg-accent"
          title="Voltar aos projetos"
        >
          <ArrowLeft className="w-4 h-4" />
          <span className="hidden md:inline">Projetos</span>
        </Button>

        <div className="h-6 w-[1px] bg-border hidden sm:block" />

        <div className="flex items-center gap-2">
          <div className="h-8 w-8 rounded-lg bg-primary/10 flex items-center justify-center">
            <Clapperboard className="w-4.5 h-4.5 text-primary" />
          </div>
          <div className="leading-none min-w-0 max-w-[180px] md:max-w-[300px]">
            <h1 className="text-xs md:text-sm font-bold tracking-tight truncate text-foreground leading-tight">
              {projectMeta.name}
            </h1>
            <p className="text-[10px] text-muted-foreground leading-tight mt-0.5 truncate">
              Cena {projectMeta.scene} • Plano {projectMeta.take} • {projectMeta.location || 'Estúdio'}
            </p>
          </div>
        </div>
      </div>

      {/* Middle side: Main Tools (Select, Pan, Measure) */}
      <div className="flex items-center bg-muted/60 p-1 rounded-lg gap-1 border border-border/60">
        <Button
          variant={toolMode === 'select' ? 'default' : 'ghost'}
          size="sm"
          onClick={() => setToolMode('select')}
          className="h-8 px-2.5 text-xs gap-1.5 font-medium"
          title="Ferramenta de Seleção (V)"
        >
          <MousePointer className="w-3.5 h-3.5" />
          <span className="hidden lg:inline">Selecionar</span>
        </Button>
        
        <Button
          variant={toolMode === 'pan' ? 'default' : 'ghost'}
          size="sm"
          onClick={() => setToolMode('pan')}
          className="h-8 px-2.5 text-xs gap-1.5 font-medium"
          title="Ferramenta de Panorâmica (H)"
        >
          <Hand className="w-3.5 h-3.5" />
          <span className="hidden lg:inline">Mover Tela</span>
        </Button>

        <Button
          variant={toolMode === 'eraser' ? 'destructive' : 'ghost'}
          size="sm"
          onClick={() => setToolMode('eraser')}
          className="h-8 px-2.5 text-xs gap-1.5 font-medium"
          title="Apagador Rápido (E)"
        >
          <Eraser className="w-3.5 h-3.5" />
          <span className="hidden lg:inline">Apagar</span>
        </Button>

        <Button
          variant={toolMode === 'measure' ? 'default' : 'ghost'}
          size="sm"
          onClick={() => setToolMode('measure')}
          className="h-8 px-2.5 text-xs gap-1.5 font-medium"
          title="Trena de Medição de Set (M)"
        >
          <Ruler className="w-3.5 h-3.5" />
          <span className="hidden lg:inline">Medir Distância</span>
        </Button>
      </div>

      {/* Right side: Helpers, Configs, Presentation */}
      <div className="flex items-center gap-1.5 md:gap-2">
        {/* Undo/Redo */}
        <div className="flex items-center gap-0.5 border-r border-border pr-2 mr-1">
          <Button
            variant="ghost"
            size="sm"
            onClick={undo}
            disabled={historyIndex <= 0}
            className="h-8 w-8 p-0"
            title="Desfazer (Ctrl+Z)"
          >
            <Undo2 className="w-3.5 h-3.5" />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={redo}
            disabled={historyIndex >= history.length - 1}
            className="h-8 w-8 p-0"
            title="Refazer (Ctrl+Shift+Z)"
          >
            <Redo2 className="w-3.5 h-3.5" />
          </Button>
        </div>

        {/* Selected element action quick access */}
        {selectedIds.length > 0 && (
          <div className="hidden sm:flex items-center gap-1 bg-accent/40 p-0.5 rounded-md border border-border/60 mr-1.5">
            <Button
              variant="ghost"
              size="sm"
              onClick={duplicateSelected}
              className="h-7 px-2 text-[10px] font-semibold text-muted-foreground hover:text-foreground"
              title="Duplicar Objeto Selecionado"
            >
              <Copy className="w-3 h-3 mr-1" /> Duplicar
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={deleteSelected}
              className="h-7 px-2 text-[10px] font-semibold text-destructive hover:bg-destructive/10"
              title="Deletar Objeto Selecionado"
            >
              <Trash2 className="w-3 h-3 mr-1" /> Excluir
            </Button>
          </div>
        )}

        {/* Visibility Overlays dropdown (Fov, Cones, Motion lines) */}
        <div className="flex items-center gap-1">
          <Button
            variant={snapEnabled ? 'default' : 'outline'}
            size="sm"
            onClick={() => setSnapEnabled(!snapEnabled)}
            className={`h-8 w-8 p-0 ${snapEnabled ? 'bg-primary/10 text-primary hover:bg-primary/20' : ''}`}
            title="Ativar Ajuste à Grade (G)"
          >
            <Grid className="w-3.5 h-3.5" />
          </Button>

          {/* Quick overlays togglers */}
          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowCones(!showCones)}
            className={`h-8 px-2 text-xs gap-1 hidden md:flex ${showCones ? 'bg-primary/10 text-primary hover:bg-primary/20 border-primary/20' : ''}`}
            title="Mostrar feixes de iluminação"
          >
            {showCones ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5 text-muted-foreground" />}
            Luzes
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowFovs(!showFovs)}
            className={`h-8 px-2 text-xs gap-1 hidden md:flex ${showFovs ? 'bg-primary/10 text-primary hover:bg-primary/20 border-primary/20' : ''}`}
            title="Mostrar campo de visão das câmeras"
          >
            {showFovs ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5 text-muted-foreground" />}
            Câmeras
          </Button>
        </div>

        {/* Templates selector button */}
        <Button
          variant="outline"
          size="sm"
          onClick={onTemplateOpen}
          className="h-8 px-2.5 text-xs gap-1.5 font-semibold text-amber-500 hover:bg-amber-500/10 hover:text-amber-500"
          title="Abrir Templates Prontos"
        >
          <LayoutTemplate className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Setups</span>
        </Button>

        {/* Presentation / Set Mode */}
        <Button
          variant={isPresentationMode ? 'default' : 'outline'}
          size="sm"
          onClick={() => setPresentationMode(!isPresentationMode)}
          className={`h-8 px-2.5 text-xs gap-1.5 font-bold ${
            isPresentationMode ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-lg' : 'text-emerald-500 hover:bg-emerald-500/10 hover:text-emerald-500'
          }`}
          title="Modo Apresentação no Set"
        >
          <MonitorPlay className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Apresentar no Set</span>
        </Button>

        {/* Export to PNG */}
        <Button
          variant="outline"
          size="sm"
          onClick={() => window.dispatchEvent(new CustomEvent('export-canvas'))}
          className="h-8 px-2.5 text-xs gap-1.5 font-semibold text-blue-500 hover:bg-blue-500/10 hover:text-blue-500"
          title="Exportar Imagem PNG"
        >
          <Download className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Exportar PNG</span>
        </Button>

        <div className="h-6 w-[1px] bg-border" />

        {/* Theme and help */}
        <Button
          variant="ghost"
          size="sm"
          onClick={handleToggleTheme}
          className="h-8 w-8 p-0"
          title={theme === 'dark' ? 'Tema Claro' : 'Tema Escuro'}
        >
          {theme === 'dark' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
        </Button>

        <Button
          variant="ghost"
          size="sm"
          onClick={onHelpOpen}
          className="h-8 w-8 p-0"
          title="Ajuda / Atalhos de Teclado (?)"
        >
          <HelpCircle className="w-3.5 h-3.5 text-muted-foreground" />
        </Button>
      </div>
    </header>
  );
}
