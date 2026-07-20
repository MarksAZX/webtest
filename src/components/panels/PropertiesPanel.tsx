import React from 'react';
import { useCinePlanStore, SceneObject } from '@/store/cineplan-store';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { 
  Sliders, Lock, Unlock, Eye, EyeOff, Copy, Trash2, Compass
} from 'lucide-react';
import { ObjectIcon } from '@/components/icons/PhosphorIcons';

const PRESET_COLORS = [
  '#2563eb', // Blue
  '#dc2626', // Red
  '#16a34a', // Green
  '#fbbf24', // Yellow
  '#8b5cf6', // Purple
  '#ec4899', // Pink
  '#4b5563', // Gray
  '#111827', // Black/Dark
];

const LIGHT_ROLES = [
  { value: 'key', label: 'Key Light (Principal)' },
  { value: 'fill', label: 'Fill Light (Preenchimento)' },
  { value: 'back', label: 'Back Light (Contra-Luz)' },
  { value: 'practical', label: 'Luz Prática / Cenográfica' },
  { value: 'none', label: 'Nenhum' },
];

const CAMERA_BRANDS = ['ARRI', 'RED', 'Sony', 'Blackmagic', 'Canon', 'Panavision', 'Gopro', 'Customizado'];
const LIGHT_BRANDS = ['Aputure', 'Nanlite', 'Godox', 'ARRI', 'Astera', 'Litepanels', 'Customizado'];

interface RotationDialProps {
  value: number;
  onChange: (v: number) => void;
}

function RotationDial({ value, onChange }: RotationDialProps) {
  const dialRef = React.useRef<HTMLDivElement>(null);

  const handleAngleUpdate = (clientX: number, clientY: number) => {
    if (!dialRef.current) return;
    const rect = dialRef.current.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;
    const dx = clientX - centerX;
    const dy = clientY - centerY;
    const angleRad = Math.atan2(dy, dx);
    let angleDeg = Math.round(angleRad * (180 / Math.PI));
    // Normalize standard 0-360 degrees
    let standardAngle = (angleDeg + 360) % 360;
    onChange(standardAngle);
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    e.preventDefault();
    handleAngleUpdate(e.clientX, e.clientY);
    
    const handleMouseMove = (moveEvent: MouseEvent) => {
      handleAngleUpdate(moveEvent.clientX, moveEvent.clientY);
    };

    const handleMouseUp = () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };

    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    e.preventDefault();
    if (e.touches.length === 0) return;
    handleAngleUpdate(e.touches[0].clientX, e.touches[0].clientY);

    const handleTouchMove = (moveEvent: TouchEvent) => {
      if (moveEvent.touches.length === 0) return;
      handleAngleUpdate(moveEvent.touches[0].clientX, moveEvent.touches[0].clientY);
    };

    const handleTouchEnd = () => {
      document.removeEventListener('touchmove', handleTouchMove);
      document.removeEventListener('touchend', handleTouchEnd);
    };

    document.addEventListener('touchmove', handleTouchMove);
    document.addEventListener('touchend', handleTouchEnd);
  };

  const radius = 24;
  const angleRad = (value * Math.PI) / 180;
  const dotX = Math.cos(angleRad) * radius;
  const dotY = Math.sin(angleRad) * radius;

  return (
    <div className="flex flex-col items-center justify-center p-1 bg-zinc-950/40 rounded-xl border border-zinc-800/60 shadow-inner">
      <div
        ref={dialRef}
        onMouseDown={handleMouseDown}
        onTouchStart={handleTouchStart}
        className="w-14 h-14 rounded-full border-2 border-zinc-700 bg-zinc-900 relative cursor-crosshair flex items-center justify-center hover:border-primary/50 transition-all shadow shadow-black/80 select-none"
      >
        {/* Cardinal orientation ticks */}
        <span className="absolute top-0.5 w-1 h-1 rounded-full bg-zinc-700" />
        <span className="absolute right-0.5 w-1 h-1 rounded-full bg-zinc-700" />
        <span className="absolute bottom-0.5 w-1 h-1 rounded-full bg-zinc-700" />
        <span className="absolute left-0.5 w-1 h-1 rounded-full bg-zinc-700" />

        {/* Pivot marker */}
        <div className="w-1 h-1 rounded-full bg-zinc-600" />

        {/* Dial hand indicator line */}
        <div
          className="absolute h-0.5 bg-primary/30 origin-left"
          style={{
            width: `${radius}px`,
            left: '50%',
            top: 'calc(50% - 1px)',
            transform: `rotate(${value}deg)`,
          }}
        />

        {/* Glowing Tactile handle knob */}
        <div
          className="absolute w-3.5 h-3.5 rounded-full bg-primary border border-zinc-900 shadow-md shadow-black/90 flex items-center justify-center active:scale-110 active:bg-emerald-400 transition-all duration-75"
          style={{
            transform: `translate(${dotX}px, ${dotY}px)`,
            left: 'calc(50% - 7px)',
            top: 'calc(50% - 7px)',
          }}
        />
      </div>
    </div>
  );
}

export default function PropertiesPanel() {
  const { objects, selectedIds, updateObject, deleteSelected, duplicateSelected } = useCinePlanStore();
  
  const selectedObjects = objects.filter(o => selectedIds.includes(o.id));
  
  if (selectedObjects.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-full p-6 text-center text-muted-foreground select-none">
        <Sliders className="w-10 h-10 mb-3 text-muted-foreground/40 stroke-[1.5]" />
        <p className="text-xs font-semibold uppercase tracking-wider mb-1">Nenhum Objeto</p>
        <p className="text-[11px] leading-relaxed max-w-[180px]">
          Selecione qualquer elemento no canvas para ajustar suas propriedades cinematográficas.
        </p>
      </div>
    );
  }

  if (selectedObjects.length > 1) {
    return (
      <div className="flex flex-col h-full bg-background">
        <div className="px-4 py-3 border-b border-border flex items-center justify-between">
          <h3 className="text-xs font-bold tracking-wider uppercase text-muted-foreground">Multi-Seleção</h3>
          <span className="text-[10px] bg-primary/10 text-primary px-1.5 py-0.5 rounded-full font-medium">
            {selectedObjects.length} itens
          </span>
        </div>
        
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          <p className="text-xs text-muted-foreground">Editar em massa ou realizar ações rápidas para os objetos selecionados.</p>
          
          <div className="grid grid-cols-2 gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={duplicateSelected}
              className="flex items-center justify-center gap-1.5 h-9 text-xs"
            >
              <Copy className="w-3.5 h-3.5" /> Duplicar
            </Button>
            <Button
              variant="destructive"
              size="sm"
              onClick={deleteSelected}
              className="flex items-center justify-center gap-1.5 h-9 text-xs"
            >
              <Trash2 className="w-3.5 h-3.5" /> Excluir
            </Button>
          </div>
        </div>
      </div>
    );
  }

  const obj = selectedObjects[0];

  const handleUpdate = (updates: Partial<SceneObject>) => {
    updateObject(obj.id, updates);
  };

  const handleColorPreset = (color: string) => {
    handleUpdate({ color });
  };

  return (
    <div className="flex flex-col h-full bg-background select-none">
      <div className="px-4 py-3 border-b border-border flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div style={{ color: obj.color }}>
            <ObjectIcon type={obj.subType} size={16} />
          </div>
          <h3 className="text-xs font-bold tracking-wider uppercase text-foreground truncate max-w-[120px]">Propriedades</h3>
        </div>
        <span className="text-[10px] text-muted-foreground font-medium uppercase bg-muted px-1.5 py-0.5 rounded">
          {obj.subType}
        </span>
      </div>

      <div className="flex-1 overflow-y-auto cine-scrollbar-thin p-4 space-y-4 text-xs">
        {/* Basic Properties */}
        <div className="space-y-3">
          <div>
            <label className="block text-[11px] font-semibold text-muted-foreground mb-1">Identificação / Nome</label>
            <Input
              value={obj.name}
              onChange={(e) => handleUpdate({ name: e.target.value })}
              className="h-8 text-xs font-medium"
            />
          </div>

          {/* Color coding system */}
          <div>
            <label className="block text-[11px] font-semibold text-muted-foreground mb-1.5">Cor Identificadora</label>
            <div className="flex flex-wrap gap-1 mb-2">
              {PRESET_COLORS.map(color => (
                <button
                  key={color}
                  onClick={() => handleColorPreset(color)}
                  className={`w-5 h-5 rounded-md border transition-transform ${
                    obj.color === color ? 'border-foreground scale-110 ring-1 ring-ring' : 'border-transparent hover:scale-105'
                  }`}
                  style={{ backgroundColor: color }}
                />
              ))}
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] text-muted-foreground">Hex:</span>
              <input
                type="color"
                value={obj.color}
                onChange={(e) => handleUpdate({ color: e.target.value })}
                className="w-8 h-6 rounded cursor-pointer border-0 p-0"
              />
              <span className="font-mono text-[10px] uppercase">{obj.color}</span>
            </div>
          </div>
        </div>

        <hr className="border-border/60" />

        {/* Layout Properties */}
        <div className="space-y-4">
          <p className="text-[10px] font-bold tracking-wider uppercase text-muted-foreground/80">Ajustar Dimensões</p>
          <div className="grid grid-cols-2 gap-3">
            <div className="bg-muted/30 p-2.5 rounded-lg border border-border/40">
              <span className="text-[10px] text-muted-foreground block mb-1 font-medium">Largura (cm)</span>
              <div className="flex items-center gap-1.5">
                <input
                  type="range"
                  min="10"
                  max="500"
                  value={obj.width}
                  onChange={(e) => handleUpdate({ width: Number(e.target.value) })}
                  className="w-full accent-primary h-1 bg-zinc-700 rounded-lg appearance-none cursor-pointer"
                />
                <span className="font-mono text-xs text-primary min-w-[30px] text-right font-semibold">{obj.width}</span>
              </div>
            </div>
            <div className="bg-muted/30 p-2.5 rounded-lg border border-border/40">
              <span className="text-[10px] text-muted-foreground block mb-1 font-medium">Altura (cm)</span>
              <div className="flex items-center gap-1.5">
                <input
                  type="range"
                  min="10"
                  max="500"
                  value={obj.height}
                  onChange={(e) => handleUpdate({ height: Number(e.target.value) })}
                  className="w-full accent-primary h-1 bg-zinc-700 rounded-lg appearance-none cursor-pointer"
                />
                <span className="font-mono text-xs text-primary min-w-[30px] text-right font-semibold">{obj.height}</span>
              </div>
            </div>
          </div>

          <div className="bg-muted/40 p-4 rounded-xl border border-border/60 space-y-4">
            <div className="flex justify-between items-center">
              <div className="flex items-center gap-1.5">
                <Compass className="w-4 h-4 text-primary animate-pulse" />
                <span className="text-xs font-bold text-foreground">Rotacionar Elemento</span>
              </div>
              <span className="font-mono text-xs bg-primary/10 text-primary px-2 py-0.5 rounded-md font-bold">
                {Math.round(obj.rotation)}°
              </span>
            </div>

            {/* Side-by-side Dial and Slider */}
            <div className="flex items-center gap-4">
              <RotationDial
                value={Math.round((obj.rotation % 360 + 360) % 360)}
                onChange={(newAngle) => handleUpdate({ rotation: newAngle })}
              />

              <div className="flex-1 space-y-2">
                <span className="text-[10px] text-muted-foreground font-medium block">Arrastar Ajuste:</span>
                <div className="space-y-1">
                  <input
                    type="range"
                    min="0"
                    max="360"
                    step="1"
                    value={Math.round((obj.rotation % 360 + 360) % 360)}
                    onChange={(e) => handleUpdate({ rotation: Number(e.target.value) })}
                    className="w-full accent-primary h-1.5 bg-zinc-800 rounded-lg appearance-none cursor-pointer"
                  />
                  <div className="flex justify-between text-[8px] text-muted-foreground font-mono">
                    <span>0°</span>
                    <span>180°</span>
                    <span>360°</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Presets Rápidos */}
            <div className="flex gap-1.5 pt-1">
              {[0, 90, 180, 270].map((angle) => (
                <button
                  key={angle}
                  type="button"
                  onClick={() => handleUpdate({ rotation: angle })}
                  className={`flex-1 py-1.5 text-[10px] font-bold rounded-md border transition-all ${
                    Math.round(obj.rotation) % 360 === angle
                      ? 'bg-primary border-primary text-primary-foreground shadow animate-none'
                      : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-zinc-200 hover:border-zinc-700'
                  }`}
                >
                  {angle}°
                </button>
              ))}
            </div>
          </div>
        </div>

        <hr className="border-border/60" />

        {/* Dynamic Cinematographic Properties */}
        {obj.type === 'camera' && (
          <div className="space-y-3">
            <p className="text-[10px] font-bold tracking-wider uppercase text-muted-foreground/80">Configurações de Câmera</p>
            
            <div>
              <label className="block text-[11px] font-semibold text-muted-foreground mb-1">Fabricante / Equipamento</label>
              <select
                value={obj.brand || ''}
                onChange={(e) => handleUpdate({ brand: e.target.value })}
                className="w-full h-8 rounded-md border border-input bg-background px-3 py-1 text-xs shadow-sm focus:outline-none focus:ring-1 focus:ring-ring"
              >
                {CAMERA_BRANDS.map(brand => (
                  <option key={brand} value={brand}>{brand}</option>
                ))}
              </select>
            </div>

            <div>
              <div className="flex justify-between items-center mb-1">
                <label className="text-[11px] font-semibold text-muted-foreground">Focal de Lente (mm)</label>
                <span className="font-mono text-[11px] text-primary">{obj.focalLength || 35}mm</span>
              </div>
              <input
                type="range"
                min="12"
                max="200"
                step="1"
                value={obj.focalLength || 35}
                onChange={(e) => {
                  const focal = Number(e.target.value);
                  // Approximate FOV from focal length
                  const calculatedFov = Math.round(2 * Math.atan(36 / (2 * focal)) * (180 / Math.PI));
                  handleUpdate({ focalLength: focal, fov: calculatedFov });
                }}
                className="w-full accent-primary"
              />
              <div className="flex justify-between text-[9px] text-muted-foreground">
                <span>12mm (Wide)</span>
                <span>50mm (Normal)</span>
                <span>200mm (Tele)</span>
              </div>
            </div>

            <div>
              <div className="flex justify-between items-center mb-1">
                <label className="text-[11px] font-semibold text-muted-foreground">Ângulo do Cone de Visão (FOV)</label>
                <span className="font-mono text-[11px] text-primary">{obj.fov || 45}°</span>
              </div>
              <input
                type="range"
                min="10"
                max="120"
                value={obj.fov || 45}
                onChange={(e) => handleUpdate({ fov: Number(e.target.value) })}
                className="w-full accent-primary"
              />
            </div>

            <div>
              <div className="flex justify-between items-center mb-1">
                <label className="text-[11px] font-semibold text-muted-foreground">Altura da Câmera (Z-Eixo)</label>
                <span className="font-mono text-[11px] text-primary font-bold">{obj.camHeight || 1.5}m</span>
              </div>
              <input
                type="range"
                min="0.2"
                max="6.0"
                step="0.1"
                value={obj.camHeight || 1.5}
                onChange={(e) => handleUpdate({ camHeight: Number(e.target.value) })}
                className="w-full accent-primary h-1 bg-zinc-800 rounded-lg appearance-none cursor-pointer"
              />
              <div className="flex justify-between text-[8px] text-muted-foreground font-mono">
                <span>0.2m (Baixo)</span>
                <span>3.0m</span>
                <span>6.0m (Alto)</span>
              </div>
            </div>
          </div>
        )}

        {obj.type === 'light' && (
          <div className="space-y-3">
            <p className="text-[10px] font-bold tracking-wider uppercase text-muted-foreground/80">Configurações de Iluminação</p>
            
            <div>
              <label className="block text-[11px] font-semibold text-muted-foreground mb-1">Função / Função de Luz</label>
              <select
                value={obj.role || 'none'}
                onChange={(e) => handleUpdate({ role: e.target.value as any })}
                className="w-full h-8 rounded-md border border-input bg-background px-3 py-1 text-xs shadow-sm focus:outline-none focus:ring-1 focus:ring-ring"
              >
                {LIGHT_ROLES.map(role => (
                  <option key={role.value} value={role.value}>{role.label}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-muted-foreground mb-1">Fabricante / Equipamento</label>
              <select
                value={obj.brand || ''}
                onChange={(e) => handleUpdate({ brand: e.target.value })}
                className="w-full h-8 rounded-md border border-input bg-background px-3 py-1 text-xs shadow-sm focus:outline-none focus:ring-1 focus:ring-ring"
              >
                {LIGHT_BRANDS.map(brand => (
                  <option key={brand} value={brand}>{brand}</option>
                ))}
              </select>
            </div>

            <div>
              <div className="flex justify-between items-center mb-1">
                <label className="text-[11px] font-semibold text-muted-foreground">Intensidade (%)</label>
                <span className="font-mono text-[11px] text-primary">{obj.intensity || 100}%</span>
              </div>
              <input
                type="range"
                min="0"
                max="100"
                value={obj.intensity || 100}
                onChange={(e) => handleUpdate({ intensity: Number(e.target.value) })}
                className="w-full accent-primary"
              />
            </div>

            <div>
              <div className="flex justify-between items-center mb-1">
                <label className="text-[11px] font-semibold text-muted-foreground">Temperatura de Cor (Kelvin)</label>
                <span className="font-mono text-[11px] text-primary">{obj.temperature || 5600}K</span>
              </div>
              <input
                type="range"
                min="2000"
                max="10000"
                step="100"
                value={obj.temperature || 5600}
                onChange={(e) => handleUpdate({ temperature: Number(e.target.value) })}
                className="w-full accent-primary"
              />
              <div className="flex justify-between text-[9px] text-muted-foreground">
                <span className="text-amber-600">2000K (Quente)</span>
                <span>5600K (Daylight)</span>
                <span className="text-blue-500">10000K (Fria)</span>
              </div>
            </div>

            <div>
              <div className="flex justify-between items-center mb-1">
                <label className="text-[11px] font-semibold text-muted-foreground">Ângulo do Feixe de Luz</label>
                <span className="font-mono text-[11px] text-primary">{obj.beamAngle || 60}°</span>
              </div>
              <input
                type="range"
                min="10"
                max="180"
                value={obj.beamAngle || 60}
                onChange={(e) => handleUpdate({ beamAngle: Number(e.target.value) })}
                className="w-full accent-primary"
              />
            </div>

            <div className="flex items-center gap-2 py-1">
              <input
                type="checkbox"
                id="diffusion-check"
                checked={obj.diffusion || false}
                onChange={(e) => handleUpdate({ diffusion: e.target.checked })}
                className="rounded border-gray-300 text-primary focus:ring-primary h-4 w-4"
              />
              <label htmlFor="diffusion-check" className="text-[11px] font-medium text-foreground cursor-pointer select-none">
                Filtro Difusor Ativo (Softbox/Frosted)
              </label>
            </div>

            <div>
              <div className="flex justify-between items-center mb-1">
                <label className="text-[11px] font-semibold text-muted-foreground">Altura do Iluminador (Z-Eixo)</label>
                <span className="font-mono text-[11px] text-primary font-bold">{obj.lightHeight || 2.2}m</span>
              </div>
              <input
                type="range"
                min="0.5"
                max="10.0"
                step="0.1"
                value={obj.lightHeight || 2.2}
                onChange={(e) => handleUpdate({ lightHeight: Number(e.target.value) })}
                className="w-full accent-primary h-1 bg-zinc-800 rounded-lg appearance-none cursor-pointer"
              />
              <div className="flex justify-between text-[8px] text-muted-foreground font-mono">
                <span>0.5m (Baixo)</span>
                <span>5.0m</span>
                <span>10.0m (Alto)</span>
              </div>
            </div>
          </div>
        )}

        {obj.type === 'actor' && (
          <div className="space-y-3">
            <p className="text-[10px] font-bold tracking-wider uppercase text-muted-foreground/80">Configurações do Ator</p>
            
            <div>
              <label className="block text-[11px] font-semibold text-muted-foreground mb-1">Postura / Pose</label>
              <select
                value={obj.pose || 'standing'}
                onChange={(e) => handleUpdate({ pose: e.target.value as any })}
                className="w-full h-8 rounded-md border border-input bg-background px-3 py-1 text-xs shadow-sm focus:outline-none focus:ring-1 focus:ring-ring"
              >
                <option value="standing">Em Pé (Standing)</option>
                <option value="sitting">Sentado (Sitting)</option>
                <option value="lying">Deitado (Lying)</option>
                <option value="group">Grupo (Crowd/Group)</option>
              </select>
            </div>

            <div className="flex items-center gap-2 py-1">
              <input
                type="checkbox"
                id="movement-check"
                checked={obj.showMovementLine || false}
                onChange={(e) => {
                  const checked = e.target.checked;
                  if (checked && obj.movementEndX === undefined) {
                    handleUpdate({
                      showMovementLine: true,
                      movementEndX: obj.x + 100,
                      movementEndY: obj.y,
                    });
                  } else {
                    handleUpdate({ showMovementLine: checked });
                  }
                }}
                className="rounded border-gray-300 text-primary focus:ring-primary h-4 w-4"
              />
              <label htmlFor="movement-check" className="text-[11px] font-medium text-foreground cursor-pointer select-none flex items-center gap-1.5">
                <Compass className="w-3.5 h-3.5 text-emerald-500" /> Ativar Trajetória / Movimentação
              </label>
            </div>

            {obj.showMovementLine && (
              <div className="bg-muted/40 p-2.5 rounded-lg border border-border/50 text-[10px] space-y-1 text-muted-foreground">
                <p className="font-semibold text-foreground">Aviso Cinematográfico:</p>
                <p>Arraste o círculo menor transparente no canvas para ajustar o destino do ator.</p>
              </div>
            )}
          </div>
        )}

        <hr className="border-border/60" />

        {/* Actions section */}
        <div className="space-y-2 pt-1">
          <div className="grid grid-cols-2 gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => handleUpdate({ locked: !obj.locked })}
              className="flex items-center justify-center gap-1.5 h-8 text-xs"
            >
              {obj.locked ? <Unlock className="w-3.5 h-3.5 text-amber-500" /> : <Lock className="w-3.5 h-3.5" />}
              {obj.locked ? 'Desbloquear' : 'Bloquear'}
            </Button>
            
            <Button
              variant="outline"
              size="sm"
              onClick={() => handleUpdate({ hidden: !obj.hidden })}
              className="flex items-center justify-center gap-1.5 h-8 text-xs"
            >
              {obj.hidden ? <Eye className="w-3.5 h-3.5 text-blue-500" /> : <EyeOff className="w-3.5 h-3.5" />}
              {obj.hidden ? 'Mostrar' : 'Ocultar'}
            </Button>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={duplicateSelected}
              className="flex items-center justify-center gap-1.5 h-8 text-xs"
            >
              <Copy className="w-3.5 h-3.5" /> Duplicar
            </Button>
            
            <Button
              variant="destructive"
              size="sm"
              onClick={deleteSelected}
              className="flex items-center justify-center gap-1.5 h-8 text-xs"
            >
              <Trash2 className="w-3.5 h-3.5" /> Excluir
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
