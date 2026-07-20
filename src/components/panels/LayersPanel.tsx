import React from 'react';
import { useCinePlanStore, SceneObject } from '@/store/cineplan-store';
import { 
  Eye, EyeOff, Lock, Unlock, Video, Sun, Users, Square,
  ChevronUp, ChevronDown, Trash2
} from 'lucide-react';

export default function LayersPanel() {
  const { objects, selectedIds, setSelectedIds, updateObject, setObjects } = useCinePlanStore();

  const handleSelectLayer = (id: string, e: React.MouseEvent) => {
    if (e.ctrlKey || e.metaKey) {
      if (selectedIds.includes(id)) {
        setSelectedIds(selectedIds.filter(x => x !== id));
      } else {
        setSelectedIds([...selectedIds, id]);
      }
    } else {
      setSelectedIds([id]);
    }
  };

  const handleToggleHide = (id: string, currentHidden: boolean, e: React.MouseEvent) => {
    e.stopPropagation();
    updateObject(id, { hidden: !currentHidden });
  };

  const handleToggleLock = (id: string, currentLocked: boolean, e: React.MouseEvent) => {
    e.stopPropagation();
    updateObject(id, { locked: !currentLocked });
  };

  const handleMoveUp = (index: number, e: React.MouseEvent) => {
    e.stopPropagation();
    if (index === 0) return; // Already at the top
    const newObjects = [...objects];
    const temp = newObjects[index];
    newObjects[index] = newObjects[index - 1];
    newObjects[index - 1] = temp;
    setObjects(newObjects);
  };

  const handleMoveDown = (index: number, e: React.MouseEvent) => {
    e.stopPropagation();
    if (index === objects.length - 1) return; // Already at bottom
    const newObjects = [...objects];
    const temp = newObjects[index];
    newObjects[index] = newObjects[index + 1];
    newObjects[index + 1] = temp;
    setObjects(newObjects);
  };

  const handleDelete = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const newObjects = objects.filter(o => o.id !== id);
    setObjects(newObjects);
    if (selectedIds.includes(id)) {
      setSelectedIds(selectedIds.filter(x => x !== id));
    }
  };

  if (objects.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-full p-6 text-center text-muted-foreground select-none">
        <p className="text-xs font-semibold uppercase tracking-wider mb-1">Sem Camadas</p>
        <p className="text-[11px] leading-relaxed max-w-[180px]">
          Adicione câmeras, luzes ou estruturas à cena para listar suas camadas correspondentes.
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full bg-background select-none">
      <div className="px-4 py-3 border-b border-border flex items-center justify-between">
        <h3 className="text-xs font-bold tracking-wider uppercase text-muted-foreground">Camadas ({objects.length})</h3>
        <span className="text-[9px] text-muted-foreground bg-muted px-1.5 py-0.5 rounded">
          Z-Index (Frente → Trás)
        </span>
      </div>

      <div className="flex-1 overflow-y-auto cine-scrollbar-thin p-2 space-y-1">
        {/* Render objects backwards to match normal visual stacking: top of list is "Front" */}
        {[...objects].reverse().map((obj, revIndex) => {
          const index = objects.length - 1 - revIndex;
          const isSelected = selectedIds.includes(obj.id);
          
          return (
            <div
              key={obj.id}
              onClick={(e) => handleSelectLayer(obj.id, e)}
              className={`flex items-center justify-between p-2 rounded-lg border text-xs cursor-pointer group transition-all ${
                isSelected 
                  ? 'bg-primary/10 border-primary text-primary-foreground font-medium' 
                  : 'bg-card border-border/50 hover:bg-accent/40 hover:border-border'
              }`}
            >
              <div className="flex items-center gap-2 min-w-0 flex-1">
                <span 
                  className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                  style={{ backgroundColor: obj.color }}
                />
                
                {obj.type === 'camera' && <Video className="w-3.5 h-3.5 text-blue-500 flex-shrink-0" />}
                {obj.type === 'light' && <Sun className="w-3.5 h-3.5 text-amber-500 flex-shrink-0" />}
                {obj.type === 'actor' && <Users className="w-3.5 h-3.5 text-emerald-500 flex-shrink-0" />}
                {obj.type !== 'camera' && obj.type !== 'light' && obj.type !== 'actor' && <Square className="w-3.5 h-3.5 text-muted-foreground flex-shrink-0" />}
                
                <span className="truncate text-[11px] text-foreground font-medium">
                  {obj.name}
                </span>
              </div>

              <div className="flex items-center gap-1 opacity-60 group-hover:opacity-100 transition-opacity">
                <button
                  onClick={(e) => handleMoveUp(index, e)}
                  disabled={index === objects.length - 1}
                  className="p-1 rounded text-muted-foreground hover:bg-accent hover:text-foreground disabled:opacity-30"
                  title="Trazer para frente"
                >
                  <ChevronUp className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={(e) => handleMoveDown(index, e)}
                  disabled={index === 0}
                  className="p-1 rounded text-muted-foreground hover:bg-accent hover:text-foreground disabled:opacity-30"
                  title="Enviar para trás"
                >
                  <ChevronDown className="w-3.5 h-3.5" />
                </button>
                
                <button
                  onClick={(e) => handleToggleHide(obj.id, obj.hidden, e)}
                  className="p-1 rounded text-muted-foreground hover:bg-accent hover:text-foreground"
                  title={obj.hidden ? 'Mostrar' : 'Ocultar'}
                >
                  {obj.hidden ? <EyeOff className="w-3.5 h-3.5 text-destructive" /> : <Eye className="w-3.5 h-3.5" />}
                </button>
                
                <button
                  onClick={(e) => handleToggleLock(obj.id, obj.locked, e)}
                  className="p-1 rounded text-muted-foreground hover:bg-accent hover:text-foreground"
                  title={obj.locked ? 'Desbloquear' : 'Bloquear'}
                >
                  {obj.locked ? <Lock className="w-3.5 h-3.5 text-amber-500" /> : <Unlock className="w-3.5 h-3.5" />}
                </button>

                <button
                  onClick={(e) => handleDelete(obj.id, e)}
                  className="p-1 rounded text-muted-foreground hover:bg-destructive/10 hover:text-destructive hidden group-hover:block"
                  title="Excluir"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
