import React, { useState } from 'react';
import { useCinePlanStore } from '@/store/cineplan-store';
import { ChevronDown, ChevronRight, Plus, Search, X } from 'lucide-react';
import { CategoryIcon, ObjectIcon } from '@/components/icons/PhosphorIcons';

interface LibraryItem {
  name: string;
  subType: string;
  defaultColor: string;
  width: number;
  height: number;
  tags?: string[];
  
  // Custom camera properties
  fov?: number;
  focalLength?: number;
  camHeight?: number;

  // Custom light properties
  role?: 'key' | 'fill' | 'back' | 'practical' | 'none';
  intensity?: number;
  temperature?: number;
  beamAngle?: number;
  diffusion?: boolean;

  // Custom actor properties
  pose?: 'standing' | 'sitting' | 'lying' | 'group';
}

interface Category {
  id: string;
  name: string;
  icon: React.ReactNode;
  baseType: 'camera' | 'light' | 'actor' | 'grip' | 'prop' | 'structure';
  items: LibraryItem[];
}

const CATEGORIES: Category[] = [
  {
    id: 'cameras',
    name: 'Câmeras & Suportes',
    icon: <CategoryIcon categoryId="camera" size={16} className="text-blue-500" />,
    baseType: 'camera',
    items: [
      { name: 'ARRI Alexa 35', subType: 'camera-cinema', defaultColor: '#2563eb', width: 35, height: 20, fov: 45, focalLength: 35, camHeight: 1.5, tags: ['cinema', 'arri', 'alexa', 'camera', 'lente'] },
      { name: 'RED V-Raptor', subType: 'camera-cinema', defaultColor: '#dc2626', width: 30, height: 20, fov: 40, focalLength: 50, camHeight: 1.5, tags: ['red', 'raptor', 'cinema', 'camera'] },
      { name: 'Sony FX6', subType: 'camera-cinema', defaultColor: '#059669', width: 28, height: 18, fov: 50, focalLength: 24, camHeight: 1.4, tags: ['sony', 'fx6', 'camera', 'documentario'] },
      { name: 'Panavision Millennium', subType: 'camera-cinema', defaultColor: '#1e3a8a', width: 40, height: 22, fov: 35, focalLength: 85, camHeight: 1.6, tags: ['cinema', 'panavision', 'millennium', 'camera'] },
      { name: 'Sony A7SIII', subType: 'camera-dslr', defaultColor: '#3b82f6', width: 22, height: 14, fov: 45, focalLength: 35, camHeight: 1.3, tags: ['sony', 'a7s', 'mirrorless', 'dslr'] },
      { name: 'Canon R5', subType: 'camera-dslr', defaultColor: '#ef4444', width: 22, height: 14, fov: 45, focalLength: 50, camHeight: 1.3, tags: ['canon', 'dslr', 'mirrorless'] },
      { name: 'Tripé Estático', subType: 'tripod', defaultColor: '#4b5563', width: 24, height: 24, tags: ['tripe', 'suporte', 'estatico', 'fixo'] },
      { name: 'Dolly / Trilho', subType: 'dolly', defaultColor: '#1f2937', width: 80, height: 15, tags: ['dolly', 'trilho', 'movimento', 'suporte'] },
      { name: 'Grua / Jib', subType: 'crane', defaultColor: '#111827', width: 120, height: 12, tags: ['grua', 'jib', 'suporte', 'altura'] },
      { name: 'Drone Aéreo', subType: 'drone', defaultColor: '#0ea5e9', width: 25, height: 25, tags: ['drone', 'voador', 'aereo', 'gimbal'] },
      { name: 'Steadicam / Colete', subType: 'steadicam', defaultColor: '#475569', width: 20, height: 20, tags: ['steadicam', 'colete', 'estabilizador'] },
    ]
  },
  {
    id: 'lenses',
    name: 'Lentes & Ótica',
    icon: <CategoryIcon categoryId="camera" size={16} className="text-cyan-600" />,
    baseType: 'grip',
    items: [
      { name: 'Maleta de Lentes Prime', subType: 'apple-box', defaultColor: '#1e293b', width: 35, height: 25, tags: ['lente', 'otica', 'prime', 'maleta', 'case'] },
      { name: 'Lente Zoom (Case)', subType: 'apple-box', defaultColor: '#334155', width: 40, height: 20, tags: ['lente', 'zoom', 'case'] },
      { name: 'Filtro ND 4x5 (Case)', subType: 'apple-box', defaultColor: '#0f172a', width: 20, height: 20, tags: ['filtro', 'nd', 'densidade', 'mattebox'] },
      { name: 'Filtro ProMist/Difusão', subType: 'apple-box', defaultColor: '#cbd5e1', width: 20, height: 20, tags: ['filtro', 'promist', 'difusao'] },
    ]
  },
  {
    id: 'lights',
    name: 'Iluminação Profissional',
    icon: <CategoryIcon categoryId="lighting" size={16} className="text-amber-500" />,
    baseType: 'light',
    items: [
      { name: 'Aputure 600d (COB)', subType: 'cob', defaultColor: '#fbbf24', width: 24, height: 24, role: 'key', intensity: 100, temperature: 5600, beamAngle: 55, diffusion: true, tags: ['aputure', 'cob', 'luz', 'led', 'principal', 'key'] },
      { name: 'Nanlite Forza 500', subType: 'cob', defaultColor: '#f59e0b', width: 22, height: 22, role: 'key', intensity: 90, temperature: 5600, beamAngle: 60, diffusion: false, tags: ['nanlite', 'forza', 'cob', 'luz'] },
      { name: 'ARRI SkyPanel S60', subType: 'led-panel', defaultColor: '#ef4444', width: 36, height: 18, role: 'fill', intensity: 80, temperature: 4300, beamAngle: 110, diffusion: true, tags: ['arri', 'skypanel', 'led', 'painel', 'difuso'] },
      { name: 'Nanlite Pavotube', subType: 'led-tube', defaultColor: '#10b981', width: 60, height: 6, role: 'practical', intensity: 50, temperature: 3200, beamAngle: 180, tags: ['nanlite', 'pavotube', 'tubo', 'led', 'bastao'] },
      { name: 'Softbox Difusor', subType: 'softbox', defaultColor: '#fcd34d', width: 30, height: 30, role: 'none', intensity: 70, temperature: 5600, beamAngle: 90, diffusion: true, tags: ['softbox', 'difusor', 'luz', 'suave'] },
      { name: 'Fresnel Tungstênio', subType: 'fresnel', defaultColor: '#ea580c', width: 20, height: 20, role: 'back', intensity: 75, temperature: 3200, beamAngle: 45, tags: ['fresnel', 'quente', 'halogena', 'foco'] },
      { name: 'Luz Prática (Abajur)', subType: 'practical', defaultColor: '#d97706', width: 16, height: 16, role: 'practical', intensity: 30, temperature: 2700, beamAngle: 120, tags: ['abajur', 'pratica', 'cenario', 'lampada'] },
    ]
  },
  {
    id: 'actors',
    name: 'Atores & Figuração',
    icon: <CategoryIcon categoryId="actor" size={16} className="text-emerald-500" />,
    baseType: 'actor',
    items: [
      { name: 'Ator 1 (Principal)', subType: 'person-standing', defaultColor: '#10b981', width: 40, height: 40, pose: 'standing', tags: ['ator', 'principal', 'pe'] },
      { name: 'Ator 2 (Coajuvante)', subType: 'person-standing', defaultColor: '#059669', width: 40, height: 40, pose: 'standing', tags: ['ator', 'secundario', 'pe'] },
      { name: 'Ator 3 (Apoio)', subType: 'person-standing', defaultColor: '#047857', width: 40, height: 40, pose: 'standing', tags: ['ator', 'apoio', 'pe'] },
      { name: 'Atriz 1 (Principal)', subType: 'person-standing', defaultColor: '#10b981', width: 38, height: 38, pose: 'standing', tags: ['atriz', 'principal', 'pe'] },
      { name: 'Atriz 2 (Coajuvante)', subType: 'person-standing', defaultColor: '#059669', width: 38, height: 38, pose: 'standing', tags: ['atriz', 'secundario', 'pe'] },
      { name: 'Figurante', subType: 'person-standing', defaultColor: '#6ee7b7', width: 36, height: 36, pose: 'standing', tags: ['ator', 'figurante', 'fundo'] },
      { name: 'Ator Sentado', subType: 'person-sitting', defaultColor: '#059669', width: 36, height: 36, pose: 'sitting', tags: ['ator', 'sentado', 'personagem', 'sitting'] },
      { name: 'Ator Deitado', subType: 'person-lying', defaultColor: '#047857', width: 64, height: 32, pose: 'lying', tags: ['ator', 'deitado', 'horizontal', 'lying'] },
      { name: 'Grupo de Atores', subType: 'person-group', defaultColor: '#065f46', width: 80, height: 80, pose: 'group', tags: ['grupo', 'atores', 'multidao', 'figuracao', 'elenco'] },
    ]
  },
  {
    id: 'grip',
    name: 'Grip & Difusores',
    icon: <CategoryIcon categoryId="grip" size={16} className="text-purple-500" />,
    baseType: 'grip',
    items: [
      { name: 'C-Stand 40"', subType: 'c-stand', defaultColor: '#9ca3af', width: 24, height: 24, tags: ['cstand', 'tripe', 'grip', 'suporte', 'metal'] },
      { name: 'Bandeira 4x4 (Flag)', subType: 'flag', defaultColor: '#1f2937', width: 48, height: 4, tags: ['bandeira', 'flag', 'bloqueador', 'sombra'] },
      { name: 'Rebatidor Refletor', subType: 'reflector', defaultColor: '#e5e7eb', width: 36, height: 36, tags: ['rebatidor', 'refletor', 'rebater', 'luz'] },
      { name: 'Espelho / Mirror', subType: 'flag', defaultColor: '#93c5fd', width: 48, height: 4, tags: ['espelho', 'mirror', 'reflexo', 'luz'] },
      { name: 'Bounce Board (Isopor)', subType: 'flag', defaultColor: '#ffffff', width: 48, height: 8, tags: ['bounce', 'isopor', 'rebatedor', 'luz'] },
      { name: 'Apple Box (Full)', subType: 'apple-box', defaultColor: '#d1d5db', width: 24, height: 16, tags: ['apple', 'box', 'caixote', 'suporte', 'madeira'] },
      { name: 'Saco de Areia', subType: 'sandbag', defaultColor: '#78350f', width: 14, height: 14, tags: ['sandbag', 'areia', 'peso', 'seguranca'] },
      { name: 'Borboleta Difusora', subType: 'diffuser', defaultColor: '#cbd5e1', width: 60, height: 60, tags: ['borboleta', 'difusor', 'tecido', 'quadro'] },
    ]
  },
  {
    id: 'props_furniture',
    name: 'Móveis & Assentos',
    icon: <CategoryIcon categoryId="set" size={16} className="text-violet-500" />,
    baseType: 'prop',
    items: [
      { name: 'Sofá Estúdio (3 Lug.)', subType: 'sofa', defaultColor: '#8b5cf6', width: 120, height: 55, tags: ['sofa', 'sala', 'assento', 'moveis', 'estudio'] },
      { name: 'Sofá de Canto (L)', subType: 'sofa', defaultColor: '#6d28d9', width: 140, height: 140, tags: ['sofa', 'canto', 'moveis', 'sala'] },
      { name: 'Poltrona Vintage', subType: 'sofa', defaultColor: '#7c3aed', width: 50, height: 50, tags: ['poltrona', 'cadeira', 'poltrona', 'vintage', 'assento'] },
      { name: 'Cadeira de Escritório', subType: 'chair', defaultColor: '#4b5563', width: 42, height: 42, tags: ['cadeira', 'escritorio', 'giratoria', 'trabalho', 'assento'] },
      { name: 'Cadeira de Jantar', subType: 'chair', defaultColor: '#6b7280', width: 38, height: 38, tags: ['cadeira', 'jantar', 'cozinha', 'madeira', 'assento'] },
      { name: 'Puff Redondo', subType: 'chair', defaultColor: '#a78bfa', width: 40, height: 40, tags: ['puff', 'banqueta', 'redondo', 'macio'] },
      { name: 'Banqueta Alta de Bar', subType: 'chair', defaultColor: '#374151', width: 35, height: 35, tags: ['banqueta', 'bar', 'balcao', 'alta'] },
      { name: 'Cama Casal King', subType: 'bed', defaultColor: '#4f46e5', width: 130, height: 140, tags: ['cama', 'quarto', 'casal', 'king', 'colchao'] },
      { name: 'Cama Solteiro', subType: 'bed', defaultColor: '#6366f1', width: 80, height: 140, tags: ['cama', 'solteiro', 'quarto', 'colchao'] },
    ]
  },
  {
    id: 'props_tables',
    name: 'Mesas & Superfícies',
    icon: <CategoryIcon categoryId="set" size={16} className="text-amber-600" />,
    baseType: 'prop',
    items: [
      { name: 'Mesa de Jantar Retan.', subType: 'table', defaultColor: '#b45309', width: 130, height: 70, tags: ['mesa', 'jantar', 'sala', 'cozinha', 'comida'] },
      { name: 'Mesa Redonda Cozinha', subType: 'table', defaultColor: '#d97706', width: 75, height: 75, tags: ['mesa', 'redonda', 'cozinha', 'cafe'] },
      { name: 'Mesa de Escritório', subType: 'table', defaultColor: '#78350f', width: 100, height: 55, tags: ['mesa', 'escritorio', 'work', 'computador'] },
      { name: 'Mesa de Centro Sala', subType: 'table', defaultColor: '#92400e', width: 70, height: 40, tags: ['mesa', 'centro', 'sala', 'cafe'] },
      { name: 'Criado-Mudo Quarto', subType: 'table', defaultColor: '#a16207', width: 35, height: 35, tags: ['criado', 'mudo', 'cabeceira', 'quarto'] },
      { name: 'Balcão de Atendimento', subType: 'table', defaultColor: '#5c2d18', width: 140, height: 45, tags: ['balcao', 'recepcao', 'bar', 'atendimento'] },
    ]
  },
  {
    id: 'props_tech',
    name: 'Eletro & Tecnologia',
    icon: <CategoryIcon categoryId="set" size={16} className="text-cyan-500" />,
    baseType: 'prop',
    items: [
      { name: 'TV & Rack Completo', subType: 'tv', defaultColor: '#1e293b', width: 110, height: 35, tags: ['tv', 'televisao', 'rack', 'tela', 'sala'] },
      { name: 'Monitor Ultrawide', subType: 'tv', defaultColor: '#0f172a', width: 55, height: 18, tags: ['monitor', 'computador', 'tela', 'ultrawide'] },
      { name: 'Geladeira Duplex', subType: 'misc', defaultColor: '#94a3b8', width: 60, height: 60, tags: ['geladeira', 'eletro', 'cozinha', 'refrigerador'] },
      { name: 'Fogão 4 Bocas', subType: 'misc', defaultColor: '#475569', width: 50, height: 50, tags: ['fogao', 'cozinha', 'eletro', 'comida'] },
      { name: 'Computador & PC Gamer', subType: 'tv', defaultColor: '#0ea5e9', width: 45, height: 35, tags: ['pc', 'computador', 'tecnologia', 'escritorio'] },
      { name: 'Caixas de Som de Palco', subType: 'misc', defaultColor: '#1e293b', width: 40, height: 30, tags: ['caixa', 'som', 'palco', 'audio', 'altofalante'] },
    ]
  },
  {
    id: 'props_decor',
    name: 'Decoração & Plantas',
    icon: <CategoryIcon categoryId="set" size={16} className="text-emerald-600" />,
    baseType: 'prop',
    items: [
      { name: 'Vaso de Planta Alto', subType: 'plant', defaultColor: '#10b981', width: 32, height: 32, tags: ['planta', 'vaso', 'verde', 'folha', 'decoracao'] },
      { name: 'Vaso de Flores', subType: 'plant', defaultColor: '#34d399', width: 22, height: 22, tags: ['flores', 'planta', 'vaso', 'mesa'] },
      { name: 'Estante de Livros', subType: 'wardrobe', defaultColor: '#78350f', width: 90, height: 28, tags: ['estante', 'livros', 'biblioteca', 'madeira'] },
      { name: 'Luminária de Chão', subType: 'misc', defaultColor: '#eab308', width: 20, height: 20, tags: ['luminaria', 'chao', 'luz', 'decoracao'] },
      { name: 'Guarda-Roupa Grande', subType: 'wardrobe', defaultColor: '#1e3a8a', width: 120, height: 45, tags: ['guarda', 'roupa', 'armario', 'quarto'] },
      { name: 'Tapete Retangular', subType: 'misc', defaultColor: '#cbd5e1', width: 150, height: 100, tags: ['tapete', 'chao', 'tecido', 'decoracao'] },
      { name: 'Piano de Armário', subType: 'table', defaultColor: '#111827', width: 110, height: 45, tags: ['piano', 'instrumento', 'musica', 'teclado'] },
    ]
  },
  {
    id: 'props_ext',
    name: 'Veículos & Exteriores',
    icon: <CategoryIcon categoryId="set" size={16} className="text-rose-500" />,
    baseType: 'prop',
    items: [
      { name: 'Carro Sedan Comum', subType: 'car', defaultColor: '#dc2626', width: 160, height: 320, tags: ['carro', 'sedan', 'veiculo', 'transporte', 'rua'] },
      { name: 'Motocicleta Esportiva', subType: 'car', defaultColor: '#ef4444', width: 50, height: 140, tags: ['moto', 'motocicleta', 'veiculo', 'rua'] },
      { name: 'Bicicleta Urbana', subType: 'car', defaultColor: '#64748b', width: 25, height: 110, tags: ['bicicleta', 'bike', 'transporte', 'rua'] },
      { name: 'Lixeira Pública', subType: 'misc', defaultColor: '#334155', width: 30, height: 30, tags: ['lixeira', 'lixo', 'rua', 'exteriores'] },
      { name: 'Cone de Trânsito', subType: 'misc', defaultColor: '#f97316', width: 20, height: 20, tags: ['cone', 'sinalizacao', 'rua', 'transito'] },
    ]
  },
  {
    id: 'structures',
    name: 'Estruturas de Cenário',
    icon: <CategoryIcon categoryId="structure" size={16} className="text-slate-500" />,
    baseType: 'structure',
    items: [
      { name: 'Parede (Segmento)', subType: 'wall', defaultColor: '#4b5563', width: 150, height: 10, tags: ['parede', 'muro', 'divisoria', 'estrutura'] },
      { name: 'Porta', subType: 'door', defaultColor: '#d1d5db', width: 60, height: 12, tags: ['porta', 'entrada', 'estrutura'] },
      { name: 'Janela', subType: 'window', defaultColor: '#93c5fd', width: 80, height: 8, tags: ['janela', 'vidro', 'estrutura', 'luz'] },
      { name: 'Coluna de Canto', subType: 'column', defaultColor: '#374151', width: 30, height: 30, tags: ['coluna', 'pilar', 'canto', 'estrutura'] },
      { name: 'Escada (Rampa)', subType: 'stairs', defaultColor: '#9ca3af', width: 120, height: 45, tags: ['escada', 'degraus', 'rampa', 'estrutura'] },
    ]
  }
];

export default function ObjectLibrary() {
  const addObject = useCinePlanStore(state => state.addObject);
  const [searchQuery, setSearchQuery] = useState('');
  const [expanded, setExpanded] = useState<Record<string, boolean>>({
    cameras: true,
    lights: true,
    actors: true,
    grip: false,
    props_furniture: false,
    props_tables: false,
    props_tech: false,
    props_decor: false,
    props_ext: false,
    structures: false,
  });

  const toggleCategory = (id: string) => {
    setExpanded(prev => ({ ...prev, [id]: !prev[id] }));
  };

  const handleDragStart = (e: React.DragEvent, item: LibraryItem, baseType: string) => {
    const data = {
      ...item,
      type: baseType,
    };
    e.dataTransfer.setData('application/json', JSON.stringify(data));
  };

  const handleItemClick = (item: LibraryItem, baseType: any) => {
    addObject({
      type: baseType,
      subType: item.subType,
      x: 350 + (Math.random() - 0.5) * 60,
      y: 250 + (Math.random() - 0.5) * 60,
      rotation: 0,
      width: item.width,
      height: item.height,
      name: item.name,
      color: item.defaultColor,
      locked: false,
      hidden: false,
      fov: item.fov,
      focalLength: item.focalLength,
      camHeight: item.camHeight,
      role: item.role,
      intensity: item.intensity,
      temperature: item.temperature,
      beamAngle: item.beamAngle,
      diffusion: item.diffusion,
      pose: item.pose,
    });
  };

  // Advanced search algorithm: checks name, subtype and tags array
  const hasSearch = searchQuery.trim().length > 0;
  const searchResults: { item: LibraryItem; baseType: any; catId: string; catName: string }[] = [];

  if (hasSearch) {
    const q = searchQuery.toLowerCase().trim();
    CATEGORIES.forEach(cat => {
      cat.items.forEach(item => {
        const matchesName = item.name.toLowerCase().includes(q);
        const matchesType = item.subType.toLowerCase().includes(q);
        const matchesTags = item.tags && item.tags.some(tag => tag.toLowerCase().includes(q));
        
        if (matchesName || matchesType || matchesTags) {
          searchResults.push({
            item,
            baseType: cat.baseType,
            catId: cat.id,
            catName: cat.name,
          });
        }
      });
    });
  }

  return (
    <div className="flex flex-col h-full bg-background border-r border-border select-none">
      <div className="px-4 py-3 border-b border-border flex flex-col gap-2.5">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-bold tracking-wider uppercase text-muted-foreground">Biblioteca de Cena</h3>
        </div>
        
        {/* Dynamic Search Bar */}
        <div className="relative">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <input
            type="text"
            placeholder="Pesquisar objetos..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-8 pr-7 py-1.5 bg-muted/60 hover:bg-muted focus:bg-background border border-border rounded-lg text-xs transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary/40 placeholder:text-muted-foreground/80"
          />
          {hasSearch && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-2 top-1/2 -translate-y-1/2 p-0.5 rounded-full hover:bg-muted text-muted-foreground hover:text-foreground"
              title="Limpar pesquisa"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto cine-scrollbar-thin p-2 space-y-1.5">
        {hasSearch ? (
          /* Search Results View */
          <div className="space-y-2">
            <div className="px-2 py-1 flex items-center justify-between text-[11px] text-muted-foreground font-medium">
              <span>Resultados encontrados</span>
              <span className="bg-muted px-1.5 py-0.5 rounded font-bold text-foreground">{searchResults.length}</span>
            </div>
            
            {searchResults.length === 0 ? (
              <div className="text-center py-10 px-4">
                <p className="text-xs text-muted-foreground font-medium">Nenhum objeto encontrado para "{searchQuery}"</p>
                <p className="text-[10px] text-muted-foreground/60 mt-1">Experimente buscar por tags como 'mesa', 'ator' ou 'led'</p>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-1.5 p-0.5">
                {searchResults.map(({ item, baseType, catName }) => (
                  <div
                    key={`${catName}-${item.name}`}
                    draggable
                    onDragStart={(e) => handleDragStart(e, item, baseType)}
                    onClick={() => handleItemClick(item, baseType)}
                    className="group flex flex-col items-center justify-center p-2 rounded-md border border-border bg-card text-center cursor-grab hover:bg-accent hover:border-primary/40 active:scale-95 transition-all relative"
                    title={`Grupo: ${catName}. Clique para adicionar.`}
                  >
                    <div 
                      className="w-8 h-8 rounded-md mb-1.5 flex items-center justify-center text-white shadow-sm relative overflow-hidden transition-transform group-hover:scale-105"
                      style={{ backgroundColor: item.defaultColor }}
                    >
                      <ObjectIcon type={item.subType} size={18} className="text-white" />
                    </div>
                    <span className="text-[10px] text-muted-foreground leading-snug font-medium line-clamp-2 w-full">
                      {item.name}
                    </span>
                    <span className="text-[8px] text-muted-foreground/50 scale-90 mt-0.5">
                      {catName.split(' ')[0]}
                    </span>
                    
                    <button 
                      onClick={(e) => {
                        e.stopPropagation();
                        handleItemClick(item, baseType);
                      }}
                      className="absolute right-1 top-1 bg-primary text-white rounded-full p-0.5 opacity-0 group-hover:opacity-100 transition-opacity hover:scale-110"
                    >
                      <Plus className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : (
          /* Standard Categorized View */
          CATEGORIES.map(category => {
            const isOpen = expanded[category.id];
            return (
              <div key={category.id} className="border border-border/40 rounded-lg overflow-hidden bg-card/25 shadow-sm">
                <button
                  onClick={() => toggleCategory(category.id)}
                  className="w-full flex items-center justify-between p-2.5 text-left hover:bg-accent/45 transition-colors focus-visible:outline-none"
                >
                  <div className="flex items-center gap-2">
                    {category.icon}
                    <span className="text-xs font-bold text-foreground leading-none">{category.name}</span>
                    <span className="text-[9px] text-muted-foreground/70 bg-muted/50 px-1 py-0.2 rounded-full font-medium">{category.items.length}</span>
                  </div>
                  {isOpen ? <ChevronDown className="w-3.5 h-3.5 text-muted-foreground/80" /> : <ChevronRight className="w-3.5 h-3.5 text-muted-foreground/80" />}
                </button>
                
                {isOpen && (
                  <div className="p-1.5 grid grid-cols-2 gap-1.5 border-t border-border/30 bg-background/40">
                    {category.items.map(item => (
                      <div
                        key={item.name}
                        draggable
                        onDragStart={(e) => handleDragStart(e, item, category.baseType)}
                        onClick={() => handleItemClick(item, category.baseType)}
                        className="group flex flex-col items-center justify-center p-2 rounded-md border border-border bg-card text-center cursor-grab hover:bg-accent hover:border-primary/40 active:scale-95 hover:scale-[1.01] transition-all relative"
                        title="Clique para adicionar ou Arraste para o canvas"
                      >
                        <div 
                          className="w-8 h-8 rounded-md mb-1.5 flex items-center justify-center text-white shadow-sm relative overflow-hidden transition-transform group-hover:scale-105"
                          style={{ backgroundColor: item.defaultColor }}
                        >
                          <ObjectIcon type={item.subType} size={18} className="text-white" />
                        </div>
                        <span className="text-[10px] text-muted-foreground leading-snug font-semibold line-clamp-2 w-full">
                          {item.name}
                        </span>
                        
                        <button 
                          onClick={(e) => {
                            e.stopPropagation();
                            handleItemClick(item, category.baseType);
                          }}
                          className="absolute right-1 top-1 bg-primary text-white rounded-full p-0.5 opacity-0 group-hover:opacity-100 transition-opacity hover:scale-110"
                          title="Adicionar"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
