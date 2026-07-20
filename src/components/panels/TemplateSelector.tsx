import React from 'react';
import { useCinePlanStore } from '@/store/cineplan-store';
import { 
  Dialog, DialogContent, DialogTitle, DialogDescription 
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { X } from 'lucide-react';
import { TemplateIcon } from '@/components/icons/PhosphorIcons';

interface TemplateSelectorProps {
  open: boolean;
  onClose: () => void;
}

const TEMPLATES = [
  {
    id: 'interview' as const,
    name: 'Entrevista de Estúdio',
    description: 'Set clássico com Key, Fill e Backlight, dois atores sentados no sofá e duas câmeras (Geral e Detalhe).',
    icon: <TemplateIcon templateId="interview" className="text-amber-500" />,
    color: 'from-amber-500/10 to-amber-500/5 border-amber-500/20 hover:border-amber-500/50',
  },
  {
    id: 'dialogue' as const,
    name: 'Diálogo Clássico (Over-The-Shoulder)',
    description: 'Dois atores frente a frente, duas câmeras cruzadas e iluminação principal de contra-chave.',
    icon: <TemplateIcon templateId="dialogue" className="text-blue-500" />,
    color: 'from-blue-500/10 to-blue-500/5 border-blue-500/20 hover:border-blue-500/50',
  },
  {
    id: 'short' as const,
    name: 'Plano de Curta-Metragem',
    description: 'Configuração simples com trilho dolly para câmera em movimento, ator em pé e luz difusa.',
    icon: <TemplateIcon templateId="short-film" className="text-emerald-500" />,
    color: 'from-emerald-500/10 to-emerald-500/5 border-emerald-500/20 hover:border-emerald-500/50',
  },
  {
    id: 'music_video' as const,
    name: 'Videoclipe & Performance',
    description: 'Palco centralizado para banda ou artista, câmera em gimbal/grua, luzes coloridas e efeito de backlight.',
    icon: <TemplateIcon templateId="music-video" className="text-purple-500" />,
    color: 'from-purple-500/10 to-purple-500/5 border-purple-500/20 hover:border-purple-500/50',
  },
  {
    id: 'commercial' as const,
    name: 'Comercial de Produto (Still)',
    description: 'Mesa de still centralizada, câmera DSLR com macro, luz difusa em softbox e rebatidores de preenchimento.',
    icon: <TemplateIcon templateId="commercial" className="text-pink-500" />,
    color: 'from-pink-500/10 to-pink-500/5 border-pink-500/20 hover:border-pink-500/50',
  }
];

export default function TemplateSelector({ open, onClose }: TemplateSelectorProps) {
  const loadTemplate = useCinePlanStore(state => state.loadTemplate);

  const handleSelectTemplate = (id: typeof TEMPLATES[number]['id']) => {
    loadTemplate(id);
    onClose();
  };

  return (
    <Dialog open={open} onOpenChange={(val) => !val && onClose()}>
      <DialogContent className="sm:max-w-xl border-t-4 border-t-primary p-0 overflow-hidden bg-background">
        <div className="px-6 py-4 border-b border-border flex items-center justify-between">
          <div>
            <DialogTitle className="text-base font-bold tracking-tight">Templates de Planta de Cena</DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground mt-0.5">
              Escolha um setup profissional pré-configurado para acelerar seu planejamento de set.
            </DialogDescription>
          </div>
          <button 
            onClick={onClose}
            className="rounded-full p-1 text-muted-foreground hover:bg-accent hover:text-foreground transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-3 max-h-[70vh] overflow-y-auto cine-scrollbar-thin">
          {TEMPLATES.map(template => (
            <div
              key={template.id}
              onClick={() => handleSelectTemplate(template.id)}
              className={`group relative flex items-start gap-4 p-4 rounded-xl border bg-gradient-to-br cursor-pointer transition-all ${template.color} hover:scale-[1.01] active:scale-[0.99]`}
            >
              <div className="h-10 w-10 rounded-xl bg-card flex items-center justify-center border border-border/60 shadow-sm flex-shrink-0 group-hover:scale-105 transition-transform">
                {template.icon}
              </div>
              
              <div className="space-y-1 min-w-0 flex-1">
                <h4 className="text-sm font-semibold text-foreground tracking-tight flex items-center justify-between">
                  {template.name}
                  <span className="text-[10px] bg-primary/15 text-primary rounded-full px-2 py-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                    Carregar →
                  </span>
                </h4>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  {template.description}
                </p>
              </div>
            </div>
          ))}
        </div>

        <div className="px-6 py-3 border-t border-border bg-muted/30 flex justify-end gap-2 text-xs">
          <Button variant="ghost" size="sm" onClick={onClose} className="h-8">
            Cancelar
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
