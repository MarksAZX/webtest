import React from 'react';
import { useCinePlanStore } from '@/store/cineplan-store';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { 
  FileText, Clapperboard, MapPin, Clock, CalendarDays, 
  Save, AlertCircle
} from 'lucide-react';

const TIME_PRESETS = ['Manhã', 'Dia / Tarde', 'Pôr do Sol', 'Noite', 'Estúdio / Controlado'];

export default function ProjectInfo() {
  const { projectMeta, updateMetadata, saveCurrentScene, syncStatus } = useCinePlanStore();

  const handleFieldChange = (field: string, value: string) => {
    updateMetadata({ [field]: value });
  };

  return (
    <div className="flex flex-col h-full bg-background select-none text-xs">
      <div className="px-4 py-3 border-b border-border flex items-center justify-between">
        <h3 className="text-xs font-bold tracking-wider uppercase text-muted-foreground">Informações de Produção</h3>
        {syncStatus === 'syncing' ? (
          <span className="text-[9px] text-amber-500 animate-pulse font-bold">Salvando...</span>
        ) : (
          <span className="text-[9px] text-green-500 font-bold">Salvo</span>
        )}
      </div>

      <div className="flex-1 overflow-y-auto cine-scrollbar-thin p-4 space-y-4">
        {/* Project Name */}
        <div className="space-y-1">
          <label className="text-[11px] font-semibold text-muted-foreground flex items-center gap-1.5">
            <Clapperboard className="w-3.5 h-3.5 text-primary" /> Nome da Produção
          </label>
          <Input
            value={projectMeta.name}
            onChange={(e) => handleFieldChange('name', e.target.value)}
            placeholder="Ex: Curta - O Último Plano"
            className="h-8 text-xs font-medium"
          />
        </div>

        {/* Scene and Take indicators */}
        <div className="grid grid-cols-2 gap-2">
          <div className="space-y-1">
            <label className="text-[11px] font-semibold text-muted-foreground flex items-center gap-1.5">
              <FileText className="w-3.5 h-3.5" /> Número da Cena
            </label>
            <Input
              value={projectMeta.scene}
              onChange={(e) => handleFieldChange('scene', e.target.value)}
              placeholder="Ex: 4"
              className="h-8 text-xs font-mono"
            />
          </div>
          <div className="space-y-1">
            <label className="text-[11px] font-semibold text-muted-foreground flex items-center gap-1.5">
              <CalendarDays className="w-3.5 h-3.5" /> Take / Plano
            </label>
            <Input
              value={projectMeta.take}
              onChange={(e) => handleFieldChange('take', e.target.value)}
              placeholder="Ex: 2B"
              className="h-8 text-xs font-mono"
            />
          </div>
        </div>

        {/* Location & Time of day */}
        <div className="space-y-1">
          <label className="text-[11px] font-semibold text-muted-foreground flex items-center gap-1.5">
            <MapPin className="w-3.5 h-3.5 text-red-500" /> Locação / Estúdio
          </label>
          <Input
            value={projectMeta.location}
            onChange={(e) => handleFieldChange('location', e.target.value)}
            placeholder="Ex: Estúdio Central A ou Cozinha Principal"
            className="h-8 text-xs"
          />
        </div>

        <div className="space-y-1">
          <label className="text-[11px] font-semibold text-muted-foreground flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-amber-500" /> Horário / Efeito de Luz
          </label>
          <select
            value={projectMeta.time}
            onChange={(e) => handleFieldChange('time', e.target.value)}
            className="w-full h-8 rounded-md border border-input bg-background px-3 py-1 text-xs shadow-sm focus:outline-none focus:ring-1 focus:ring-ring"
          >
            {TIME_PRESETS.map(preset => (
              <option key={preset} value={preset}>{preset}</option>
            ))}
          </select>
        </div>

        {/* Description & Script summary */}
        <div className="space-y-1">
          <label className="text-[11px] font-semibold text-muted-foreground block">Resumo do Roteiro / Ação</label>
          <textarea
            value={projectMeta.script}
            onChange={(e) => handleFieldChange('script', e.target.value)}
            placeholder="Ex: Helena entra desesperada pela porta dos fundos. Marcos a observa em silêncio perto do sofá."
            className="w-full min-h-[70px] rounded-md border border-input bg-background p-2 text-xs shadow-sm focus:outline-none focus:ring-1 focus:ring-ring resize-none leading-relaxed"
          />
        </div>

        <div className="space-y-1">
          <label className="text-[11px] font-semibold text-muted-foreground block">Observações de Produção</label>
          <textarea
            value={projectMeta.notes}
            onChange={(e) => handleFieldChange('notes', e.target.value)}
            placeholder="Ex: Lente de 50mm precisa estar o mais próximo possível da altura dos olhos da atriz. Key Light precisa de difusão de 1/2 Grid."
            className="w-full min-h-[70px] rounded-md border border-input bg-background p-2 text-xs shadow-sm focus:outline-none focus:ring-1 focus:ring-ring resize-none leading-relaxed"
          />
        </div>

        <hr className="border-border/60" />

        {/* Save button and tips */}
        <div className="space-y-3 pt-1">
          <Button
            onClick={saveCurrentScene}
            className="w-full flex items-center justify-center gap-1.5 h-9 text-xs font-semibold shadow-sm"
          >
            <Save className="w-4 h-4" /> Salvar Alterações
          </Button>

          <div className="flex items-start gap-2 bg-muted/40 p-2.5 rounded-lg border border-border/50 text-[10px] leading-relaxed text-muted-foreground">
            <AlertCircle className="w-4 h-4 text-primary flex-shrink-0 mt-0.5" />
            <p>
              As plantas de cena são sincronizadas localmente em tempo real. Pressione 
              <span className="font-mono bg-muted px-1 py-0.5 rounded mx-1 text-foreground">Ctrl + S</span> 
              para forçar o salvamento instantâneo.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
