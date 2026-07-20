import React, { useState, useEffect, useCallback, useSyncExternalStore } from 'react';
import { useNavigate } from 'react-router-dom';
import { useCinePlanStore } from '@/store/cineplan-store';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { useTheme } from 'next-themes';
import {
  FilmSlate, Plus, Trash, FolderOpen, Sun, Moon,
  Clock, FilmReel, FilmScript, MagnifyingGlass, SortAscending,
  Cloud, Database, Copy, Check, WarningCircle, CloudArrowUp, CheckCircle, Terminal,
  Pencil, ImageSquare
} from '@phosphor-icons/react';
import { isSupabaseConfigured } from '@/lib/supabase';
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

const THUMBNAIL_PRESETS = [
  {
    name: 'Câmera',
    url: 'https://images.unsplash.com/photo-1515621061946-eff1c2a352bd?auto=format&fit=crop&w=400&q=80',
  },
  {
    name: 'Cadeira de Diretor',
    url: 'https://images.unsplash.com/photo-1536440136628-849c177e76a1?auto=format&fit=crop&w=400&q=80',
  },
  {
    name: 'Holofote',
    url: 'https://images.unsplash.com/photo-1518156677180-95a2893f3e9f?auto=format&fit=crop&w=400&q=80',
  },
  {
    name: 'Set de Filmagem',
    url: 'https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?auto=format&fit=crop&w=400&q=80',
  },
  {
    name: 'Projetor Vintage',
    url: 'https://images.unsplash.com/photo-1542204172-e7052809a86f?auto=format&fit=crop&w=400&q=80',
  },
  {
    name: 'Gradiente Neon',
    url: 'https://images.unsplash.com/photo-1550684848-fac1c5b4e853?auto=format&fit=crop&w=400&q=80',
  },
];

const emptySubscribe = () => () => {};
const getServerSnapshot = () => false;
const getClientSnapshot = () => true;

export default function HomePage() {
  const navigate = useNavigate();
  const { theme, setTheme } = useTheme();
  const store = useCinePlanStore();
  const [newProjectName, setNewProjectName] = useState('');
  const [newProjectDesc, setNewProjectDesc] = useState('');
  const [selectedThumbnailUrl, setSelectedThumbnailUrl] = useState('');
  const [showNewDialog, setShowNewDialog] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortMode, setSortMode] = useState<'recent' | 'name' | 'oldest'>('recent');
  const [showSqlGuide, setShowSqlGuide] = useState(false);
  const [copied, setCopied] = useState(false);

  // Edit project states
  const [editingProjectId, setEditingProjectId] = useState<string | null>(null);
  const [editProjectName, setEditProjectName] = useState('');
  const [editProjectDesc, setEditProjectDesc] = useState('');
  const [editProjectThumbnail, setEditProjectThumbnail] = useState('');
  const [showEditDialog, setShowEditDialog] = useState(false);

  const sqlScript = `CREATE TABLE IF NOT EXISTS public.cineplan_projects (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  scenes JSONB NOT NULL DEFAULT '[]'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.cineplan_projects ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow public read access" ON public.cineplan_projects FOR SELECT USING (true);
CREATE POLICY "Allow public insert" ON public.cineplan_projects FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public update" ON public.cineplan_projects FOR UPDATE USING (true) WITH CHECK (true);
CREATE POLICY "Allow public delete" ON public.cineplan_projects FOR DELETE USING (true);`;

  const handleCopySql = () => {
    navigator.clipboard.writeText(sqlScript);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const mounted = useSyncExternalStore(emptySubscribe, getClientSnapshot, getServerSnapshot);

  useEffect(() => {
    useCinePlanStore.getState().loadProjects();
  }, []);

  const handleCreateProject = useCallback(() => {
    const name = newProjectName.trim() || 'Projeto sem título';
    const project = store.createProject(name, newProjectDesc.trim());
    
    // Save selected thumbnail
    if (selectedThumbnailUrl) {
      store.updateProjectMetadata(project.id, { thumbnailUrl: selectedThumbnailUrl });
    }
    
    setShowNewDialog(false);
    setNewProjectName('');
    setNewProjectDesc('');
    setSelectedThumbnailUrl('');
    navigate(`/project/${project.id}`);
  }, [newProjectName, newProjectDesc, selectedThumbnailUrl, store, navigate]);

  const handleOpenEditDialog = useCallback((project: any) => {
    setEditingProjectId(project.id);
    setEditProjectName(project.name);
    setEditProjectDesc(project.description || '');
    setEditProjectThumbnail(project.metadata?.thumbnailUrl || '');
    setShowEditDialog(true);
  }, []);

  const handleUpdateProject = useCallback(() => {
    if (!editingProjectId) return;
    store.updateProjectMetadata(editingProjectId, {
      name: editProjectName.trim() || 'Projeto sem título',
      description: editProjectDesc.trim(),
      thumbnailUrl: editProjectThumbnail,
    });
    setShowEditDialog(false);
    setEditingProjectId(null);
  }, [editingProjectId, editProjectName, editProjectDesc, editProjectThumbnail, store]);

  const handleDeleteProject = useCallback((id: string) => {
    store.deleteProject(id);
    setDeleteConfirm(null);
  }, [store]);

  const formatDate = (dateStr: string) => {
    try {
      return new Date(dateStr).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' });
    } catch { return ''; }
  };

  const filteredProjects = store.projects
    .filter(p => {
      if (!searchQuery) return true;
      const q = searchQuery.toLowerCase();
      return p.name.toLowerCase().includes(q) || p.description.toLowerCase().includes(q);
    })
    .sort((a, b) => {
      if (sortMode === 'recent') return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
      if (sortMode === 'oldest') return new Date(a.updatedAt).getTime() - new Date(b.updatedAt).getTime();
      if (sortMode === 'name') return a.name.localeCompare(b.name, 'pt-BR');
      return 0;
    });

  if (!mounted) return null;

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <header className="sticky top-0 z-50 border-b border-border bg-background/80 backdrop-blur-xl">
        <div className="max-w-6xl mx-auto px-3 sm:px-6 h-12 sm:h-14 flex items-center justify-between">
          <div className="flex items-center gap-2 sm:gap-2.5">
            <div className="h-7 w-7 sm:h-8 sm:w-8 rounded-lg bg-primary/15 flex items-center justify-center">
              <FilmSlate size={18} weight="fill" className="text-primary sm:text-[20px]" />
            </div>
            <div>
              <h1 className="text-base sm:text-lg font-bold tracking-tight leading-none">CinePlan</h1>
              <p className="text-[9px] sm:text-[10px] text-muted-foreground leading-none mt-0.5">Planta de Cena</p>
            </div>
          </div>
          <div className="flex items-center gap-1.5 sm:gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => navigate('/director')}
              className="h-8 gap-1.5 text-xs font-semibold border-border bg-background hover:bg-accent hover:text-accent-foreground"
            >
              <FilmSlate size={16} weight="fill" className="text-primary animate-pulse" />
              <span className="hidden sm:inline">Modo Diretor</span>
              <span className="sm:hidden">Diretor</span>
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="h-8 w-8 p-0"
              onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
              aria-label={theme === 'dark' ? 'Modo Claro' : 'Modo Escuro'}
            >
              {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
            </Button>
            <Button
              onClick={() => {
                setSelectedThumbnailUrl('');
                setShowNewDialog(true);
              }}
              className="h-8 gap-1.5 text-xs font-medium"
            >
              <Plus size={16} weight="bold" />
              <span className="hidden sm:inline">Novo Projeto</span>
              <span className="sm:hidden">Novo</span>
            </Button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-6xl mx-auto w-full px-3 sm:px-6 py-4 sm:py-10">
        {/* Supabase Database Integration Sync Status Banners */}
        {!isSupabaseConfigured() && (
          <div className="mb-6 p-4 rounded-xl border border-border bg-muted/20 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 shadow-sm">
            <div className="flex items-start gap-2.5">
              <Cloud className="w-5 h-5 text-muted-foreground mt-0.5 flex-shrink-0" />
              <div>
                <p className="font-bold text-foreground">Sincronização na Nuvem Offline</p>
                <p className="text-muted-foreground mt-0.5 leading-relaxed">Você está usando o armazenamento local do navegador. Para habilitar o salvamento em tempo real do Supabase e acessar seus projetos em qualquer dispositivo, configure <code className="bg-muted px-1.5 py-0.5 rounded font-mono text-[10px] text-foreground font-semibold">VITE_SUPABASE_URL</code> e <code className="bg-muted px-1.5 py-0.5 rounded font-mono text-[10px] text-foreground font-semibold">VITE_SUPABASE_ANON_KEY</code> nas chaves de Segredos.</p>
              </div>
            </div>
          </div>
        )}

        {isSupabaseConfigured() && store.supabaseError === 'TABLE_MISSING' && (
          <div className="mb-6 p-4 rounded-xl border border-amber-500/30 bg-amber-500/5 text-xs flex flex-col gap-3 shadow-sm">
            <div className="flex items-start gap-2.5 justify-between">
              <div className="flex items-start gap-2.5">
                <WarningCircle className="w-5 h-5 text-amber-500 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold text-amber-500 text-sm">Supabase Conectado, mas Tabela Ausente!</p>
                  <p className="text-muted-foreground mt-1 leading-relaxed">As chaves foram encontradas, mas a tabela <code className="bg-muted px-1.5 py-0.5 rounded font-mono text-[10px] font-bold text-foreground">cineplan_projects</code> não foi criada no seu banco de dados Postgres do Supabase ainda.</p>
                </div>
              </div>
              <Button 
                variant="outline" 
                size="sm" 
                className="h-8 text-[11px] font-semibold border-amber-500/20 text-amber-600 hover:bg-amber-500/10 flex-shrink-0"
                onClick={() => setShowSqlGuide(!showSqlGuide)}
              >
                {showSqlGuide ? 'Ocultar Comando SQL' : 'Ver Comando SQL'}
              </Button>
            </div>

            {showSqlGuide && (
              <div className="mt-2 border border-border bg-[#0d0e12] rounded-lg p-3 text-[11px] font-mono leading-relaxed relative text-slate-300">
                <div className="flex justify-between items-center pb-2 mb-2 border-b border-white/5">
                  <span className="text-muted-foreground font-semibold flex items-center gap-1"><Terminal size={12} /> Executar no SQL Editor do Supabase:</span>
                  <button onClick={handleCopySql} className="flex items-center gap-1 px-2.5 py-1 rounded bg-white/10 hover:bg-white/20 text-white font-bold text-[10px] transition-all">
                    {copied ? <Check size={12} className="text-emerald-400" /> : <Copy size={12} />}
                    {copied ? 'Copiado!' : 'Copiar código'}
                  </button>
                </div>
                <pre className="overflow-x-auto select-all p-1 max-h-[160px] cine-scrollbar-thin text-slate-300 leading-normal">{sqlScript}</pre>
              </div>
            )}
          </div>
        )}

        {isSupabaseConfigured() && !store.supabaseError && (
          <div className="mb-6 p-4 rounded-xl border border-emerald-500/20 bg-emerald-500/5 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-sm">
            <div className="flex items-start gap-2.5">
              <CloudArrowUp className="w-5 h-5 text-emerald-500 mt-0.5 flex-shrink-0" />
              <div>
                <p className="font-bold text-foreground">Sincronização Ativa com Supabase</p>
                <p className="text-muted-foreground mt-0.5">Seus projetos e plantas de cena estão sincronizados em tempo real com seu banco de dados Postgres na nuvem.</p>
              </div>
            </div>
            <span className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-600 font-bold text-[10px] self-start sm:self-center flex-shrink-0">
              <CheckCircle size={12} /> Sincronizado
            </span>
          </div>
        )}

        {store.projects.length === 0 ? (
          <div className="relative flex flex-col items-center justify-center py-16 sm:py-32 text-center">
            <div className="absolute inset-0 -mx-3 sm:-mx-6 -mt-4 sm:-mt-10 bg-[radial-gradient(ellipse_at_center,hsl(var(--primary)/0.05)_0%,transparent_70%)] pointer-events-none" />

            <div className="absolute inset-0 -mx-3 sm:-mx-6 -mt-4 sm:-mt-10 pointer-events-none opacity-[0.04] dark:opacity-[0.06]"
              style={{
                backgroundImage: 'radial-gradient(circle, hsl(var(--foreground)) 1px, transparent 1px)',
                backgroundSize: '20px 20px',
              }}
            />

            <div className="relative z-10">
              <div className="h-16 w-16 sm:h-20 sm:w-20 rounded-2xl bg-primary/10 flex items-center justify-center mb-5 sm:mb-6 mx-auto ring-4 ring-primary/5">
                <FilmSlate size={32} weight="fill" className="text-primary sm:text-[36px]" />
              </div>
              <h2 className="text-xl sm:text-3xl font-bold mb-2 sm:mb-3 tracking-tight">Bem-vindo ao CinePlan</h2>
              <p className="text-muted-foreground text-sm sm:text-base max-w-md mb-6 sm:mb-8 leading-relaxed px-4">
                Crie seu primeiro projeto para começar a planejar suas plantas de cena com blocking, câmeras, iluminação e movimentação de atores.
              </p>
              <Button onClick={() => setShowNewDialog(true)} className="gap-2 h-10 sm:h-11 px-6 text-sm font-medium shadow-lg shadow-primary/20">
                <Plus size={18} weight="bold" />
                Criar Primeiro Projeto
              </Button>
            </div>
          </div>
        ) : (
          <>
            <div className="flex items-center justify-between mb-4 sm:mb-6 gap-3">
              <div>
                <h2 className="text-base sm:text-lg font-semibold tracking-tight">Meus Projetos</h2>
                <p className="text-[11px] sm:text-xs text-muted-foreground">{store.projects.length} projeto{store.projects.length !== 1 ? 's' : ''}</p>
              </div>
              <div className="flex items-center gap-2">
                {store.projects.length > 3 && (
                  <div className="relative">
                    <MagnifyingGlass className="absolute left-2 top-1/2 -translate-y-1/2 text-muted-foreground" size={14} />
                    <Input
                      placeholder="Buscar projetos..."
                      value={searchQuery}
                      onChange={e => setSearchQuery(e.target.value)}
                      className="pl-7 h-8 w-44 text-xs"
                      aria-label="Buscar projetos"
                    />
                  </div>
                )}
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="sm" className="h-8 w-8 p-0" aria-label="Ordenar projetos">
                      <SortAscending size={16} />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem onClick={() => setSortMode('recent')} className={sortMode === 'recent' ? 'bg-accent' : ''}>
                      Mais recente {sortMode === 'recent' ? '✓' : ''}
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => setSortMode('name')} className={sortMode === 'name' ? 'bg-accent' : ''}>
                      Nome A-Z {sortMode === 'name' ? '✓' : ''}
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => setSortMode('oldest')} className={sortMode === 'oldest' ? 'bg-accent' : ''}>
                      Mais antigo {sortMode === 'oldest' ? '✓' : ''}
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </div>

            {searchQuery && filteredProjects.length === 0 && (
              <div className="text-center py-8">
                <p className="text-sm text-muted-foreground">Nenhum projeto encontrado para "{searchQuery}"</p>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
              {filteredProjects.map(project => (
                <Card
                  key={project.id}
                  className="group relative hover:shadow-xl hover:scale-[1.02] active:scale-[0.98] transition-all duration-300 cursor-pointer border border-border/60 hover:border-primary/40 overflow-hidden bg-card"
                  onClick={() => navigate(`/project/${project.id}`)}
                >
                  <CardContent className="p-0 flex flex-col h-full">
                    {/* Thumbnail / Header image */}
                    <div className="h-32 sm:h-36 w-full bg-muted/30 relative flex items-center justify-center overflow-hidden">
                      {project.metadata?.thumbnailUrl ? (
                        <img 
                          src={project.metadata.thumbnailUrl} 
                          alt={project.name} 
                          className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                          referrerPolicy="no-referrer"
                        />
                      ) : (
                        <div className="absolute inset-0 bg-gradient-to-br from-zinc-800 to-zinc-950 flex items-center justify-center" />
                      )}
                      
                      {/* Dark gradient overlay for typography readability */}
                      <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent pointer-events-none" />

                      {/* Scene Count & Clapperboard Overlays */}
                      <div className="absolute top-2.5 right-2.5 flex items-center gap-1.5 z-10">
                        {project.scenes.length > 0 && (
                          <div className="flex items-center gap-1 px-2 py-0.5 rounded bg-black/75 backdrop-blur-md text-white text-[10px] font-semibold border border-white/10">
                            <FilmReel size={12} weight="fill" className="text-primary" />
                            {project.scenes.length} {project.scenes.length === 1 ? 'Cena' : 'Cenas'}
                          </div>
                        )}
                      </div>

                      {/* Floating hover button: Quick Director Mode */}
                      <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300 bg-black/50 backdrop-blur-sm z-20">
                        <Button
                          variant="secondary"
                          size="sm"
                          className="h-8 text-xs font-bold gap-1 shadow-md hover:bg-primary hover:text-primary-foreground transition-all active:scale-95"
                          onClick={(e) => {
                            e.stopPropagation();
                            navigate(`/director/${project.id}`);
                          }}
                        >
                          <FilmSlate size={12} weight="fill" className="text-rose-500" />
                          Claquete Diretor
                        </Button>
                      </div>

                      {/* Action buttons (Edit & Delete) top-left */}
                      <div className="absolute top-2 left-2 flex items-center gap-1.5 z-30 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                        <Button
                          variant="secondary"
                          size="sm"
                          className="h-7 w-7 p-0 bg-black/60 text-zinc-300 hover:text-white border border-white/10 hover:bg-black/80"
                          onClick={(e) => { e.stopPropagation(); handleOpenEditDialog(project); }}
                          title="Editar Projeto"
                        >
                          <Pencil size={12} />
                        </Button>
                        <Button
                          variant="secondary"
                          size="sm"
                          className="h-7 w-7 p-0 bg-black/60 text-zinc-400 hover:text-rose-400 border border-white/10 hover:bg-black/80"
                          onClick={(e) => { e.stopPropagation(); setDeleteConfirm(project.id); }}
                          title="Excluir Projeto"
                        >
                          <Trash size={12} />
                        </Button>
                      </div>
                    </div>

                    {/* Metadata Content */}
                    <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between">
                      <div>
                        <h3 className="font-bold text-sm sm:text-base text-card-foreground group-hover:text-primary transition-colors truncate mb-1">{project.name}</h3>
                        {project.description ? (
                          <p className="text-xs text-muted-foreground line-clamp-2 min-h-[32px] leading-relaxed mb-3">{project.description}</p>
                        ) : (
                          <p className="text-xs text-muted-foreground/50 italic line-clamp-2 min-h-[32px] leading-relaxed mb-3">Sem descrição disponível.</p>
                        )}
                      </div>

                      <div className="flex items-center justify-between border-t border-border/40 pt-3 mt-1 text-[10px] sm:text-[11px] text-muted-foreground">
                        <div className="flex items-center gap-1">
                          <Clock size={12} />
                          <span>{formatDate(project.updatedAt)}</span>
                        </div>
                        {project.metadata?.scene && (
                          <span className="font-mono bg-muted px-1.5 py-0.5 rounded font-semibold text-[9px]">
                            CENA {project.metadata.scene} • TK {project.metadata.take || '1'}
                          </span>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}

              <div
                className="relative cursor-pointer group"
                onClick={() => setShowNewDialog(true)}
              >
                <div className="absolute inset-0 rounded-xl border-2 border-dashed border-primary/30 group-hover:border-primary/50 transition-colors" />
                <div className="relative rounded-xl p-3.5 sm:p-5 flex flex-col items-center justify-center min-h-[180px] sm:min-h-[220px] bg-card group-hover:bg-accent/30 transition-colors">
                  <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center mb-3 group-hover:bg-primary/15 transition-colors">
                    <Plus size={20} className="text-primary" />
                  </div>
                  <span className="text-sm font-medium text-muted-foreground">Novo Projeto</span>
                  <span className="text-[10px] text-muted-foreground/60 mt-0.5">Clique para criar</span>
                </div>
              </div>
            </div>
          </>
        )}
      </main>

      <footer className="border-t border-border/50 py-4 sm:py-6 mt-auto">
        <div className="max-w-6xl mx-auto px-3 sm:px-6 flex items-center justify-between text-[11px] sm:text-xs text-muted-foreground">
          <div className="flex items-center gap-1.5">
            <FilmSlate size={12} weight="fill" className="text-primary/50" />
            <span className="font-medium">CinePlan</span>
          </div>
          <span className="text-muted-foreground/50">Plataforma de Planta de Cena</span>
        </div>
      </footer>

      <Dialog open={showNewDialog} onOpenChange={setShowNewDialog}>
        <DialogContent className="sm:max-w-md max-h-[90vh] overflow-y-auto">
          <DialogTitle className="sr-only">Novo Projeto</DialogTitle>
          <DialogDescription className="sr-only">Crie um novo projeto para organizar suas cenas</DialogDescription>
          <div className="space-y-5">
            <div className="flex flex-col items-center text-center pt-2">
              <div className="h-12 w-12 rounded-2xl bg-primary/10 flex items-center justify-center mb-3 ring-4 ring-primary/5">
                <FilmScript size={24} weight="fill" className="text-primary" />
              </div>
              <h3 className="text-lg font-semibold tracking-tight">Novo Projeto</h3>
              <p className="text-sm text-muted-foreground mt-0.5">Crie um novo projeto para organizar suas cenas</p>
            </div>

            <div className="space-y-4">
              <div className="space-y-2">
                <label className="text-xs font-semibold text-foreground">Nome do Projeto</label>
                <Input
                  placeholder="Ex: Curta-Metragem - O Último Plano"
                  value={newProjectName}
                  onChange={e => setNewProjectName(e.target.value)}
                  onKeyDown={e => { if (e.key === 'Enter') handleCreateProject(); }}
                  autoFocus
                  className="h-10 text-sm"
                />
              </div>
              
              <div className="space-y-2">
                <label className="text-xs font-semibold text-foreground">
                  Descrição
                  <span className="font-normal text-muted-foreground ml-1">(opcional)</span>
                </label>
                <Input
                  placeholder="Ex: Roteiro de 15 min, 5 cenas"
                  value={newProjectDesc}
                  onChange={e => setNewProjectDesc(e.target.value)}
                  className="h-10 text-sm"
                />
              </div>

              {/* Thumbnail selector preset grid */}
              <div className="space-y-2.5">
                <label className="text-xs font-semibold text-foreground flex items-center gap-1">
                  <ImageSquare size={14} weight="bold" className="text-primary" />
                  Thumbnail do Projeto
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {THUMBNAIL_PRESETS.map((preset) => (
                    <div
                      key={preset.name}
                      onClick={() => setSelectedThumbnailUrl(preset.url)}
                      className={`group/preset cursor-pointer relative h-16 rounded-lg overflow-hidden border-2 transition-all ${
                        selectedThumbnailUrl === preset.url 
                          ? 'border-primary shadow-sm shadow-primary/25' 
                          : 'border-border/60 hover:border-border'
                      }`}
                    >
                      <img 
                        src={preset.url} 
                        alt={preset.name} 
                        className="w-full h-full object-cover group-hover/preset:scale-105 transition-transform"
                        referrerPolicy="no-referrer"
                      />
                      <div className="absolute inset-0 bg-black/40 flex items-end justify-center p-1">
                        <span className="text-[8px] font-bold text-white text-center leading-tight truncate w-full">{preset.name}</span>
                      </div>
                      {selectedThumbnailUrl === preset.url && (
                        <div className="absolute top-1 right-1 bg-primary text-primary-foreground rounded-full p-0.5 z-10">
                          <Check size={8} weight="bold" />
                        </div>
                      )}
                    </div>
                  ))}
                </div>
                
                {/* Custom URL Field */}
                <div className="space-y-1 mt-1.5">
                  <span className="text-[10px] text-muted-foreground font-medium">Ou insira uma URL de imagem personalizada:</span>
                  <Input
                    placeholder="https://exemplo.com/imagem.jpg"
                    value={selectedThumbnailUrl}
                    onChange={(e) => setSelectedThumbnailUrl(e.target.value)}
                    className="h-8 text-xs font-mono"
                  />
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-1 border-t border-border/30">
              <Button variant="ghost" onClick={() => setShowNewDialog(false)} className="text-sm">Cancelar</Button>
              <Button onClick={handleCreateProject} className="gap-1.5 text-sm font-medium shadow-sm shadow-primary/20">
                <Plus size={16} weight="bold" />
                Criar Projeto
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* EDIT PROJECT DIALOG */}
      <Dialog open={showEditDialog} onOpenChange={setShowEditDialog}>
        <DialogContent className="sm:max-w-md max-h-[90vh] overflow-y-auto">
          <DialogTitle className="sr-only">Editar Projeto</DialogTitle>
          <DialogDescription className="sr-only">Altere o nome, descrição ou capa do seu projeto</DialogDescription>
          <div className="space-y-5">
            <div className="flex flex-col items-center text-center pt-2">
              <div className="h-12 w-12 rounded-2xl bg-primary/10 flex items-center justify-center mb-3 ring-4 ring-primary/5">
                <Pencil size={24} className="text-primary" />
              </div>
              <h3 className="text-lg font-semibold tracking-tight">Editar Projeto</h3>
              <p className="text-sm text-muted-foreground mt-0.5">Altere as informações e a capa do seu projeto</p>
            </div>

            <div className="space-y-4">
              <div className="space-y-2">
                <label className="text-xs font-semibold text-foreground">Nome do Projeto</label>
                <Input
                  placeholder="Ex: Curta-Metragem - O Último Plano"
                  value={editProjectName}
                  onChange={e => setEditProjectName(e.target.value)}
                  onKeyDown={e => { if (e.key === 'Enter') handleUpdateProject(); }}
                  autoFocus
                  className="h-10 text-sm"
                />
              </div>
              
              <div className="space-y-2">
                <label className="text-xs font-semibold text-foreground">Descrição</label>
                <Input
                  placeholder="Ex: Roteiro de 15 min, 5 cenas"
                  value={editProjectDesc}
                  onChange={e => setEditProjectDesc(e.target.value)}
                  className="h-10 text-sm"
                />
              </div>

              {/* Thumbnail selector preset grid for editing */}
              <div className="space-y-2.5">
                <label className="text-xs font-semibold text-foreground flex items-center gap-1">
                  <ImageSquare size={14} weight="bold" className="text-primary" />
                  Thumbnail do Projeto
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {THUMBNAIL_PRESETS.map((preset) => (
                    <div
                      key={preset.name}
                      onClick={() => setEditProjectThumbnail(preset.url)}
                      className={`group/preset cursor-pointer relative h-16 rounded-lg overflow-hidden border-2 transition-all ${
                        editProjectThumbnail === preset.url 
                          ? 'border-primary shadow-sm shadow-primary/25' 
                          : 'border-border/60 hover:border-border'
                      }`}
                    >
                      <img 
                        src={preset.url} 
                        alt={preset.name} 
                        className="w-full h-full object-cover group-hover/preset:scale-105 transition-transform"
                        referrerPolicy="no-referrer"
                      />
                      <div className="absolute inset-0 bg-black/40 flex items-end justify-center p-1">
                        <span className="text-[8px] font-bold text-white text-center leading-tight truncate w-full">{preset.name}</span>
                      </div>
                      {editProjectThumbnail === preset.url && (
                        <div className="absolute top-1 right-1 bg-primary text-primary-foreground rounded-full p-0.5 z-10">
                          <Check size={8} weight="bold" />
                        </div>
                      )}
                    </div>
                  ))}
                </div>
                
                {/* Custom URL Field */}
                <div className="space-y-1 mt-1.5">
                  <span className="text-[10px] text-muted-foreground font-medium">Ou insira uma URL de imagem personalizada:</span>
                  <Input
                    placeholder="https://exemplo.com/imagem.jpg"
                    value={editProjectThumbnail}
                    onChange={(e) => setEditProjectThumbnail(e.target.value)}
                    className="h-8 text-xs font-mono"
                  />
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-1 border-t border-border/30">
              <Button variant="ghost" onClick={() => setShowEditDialog(false)} className="text-sm">Cancelar</Button>
              <Button onClick={handleUpdateProject} className="gap-1.5 text-sm font-medium shadow-sm shadow-primary/20">
                <Check size={16} weight="bold" />
                Salvar Alterações
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={!!deleteConfirm} onOpenChange={() => setDeleteConfirm(null)}>
        <DialogContent className="sm:max-w-sm">
          <DialogTitle className="sr-only">Excluir Projeto</DialogTitle>
          <DialogDescription className="sr-only">Tem certeza que deseja excluir este projeto? Esta ação não pode ser desfeita.</DialogDescription>
          <div className="space-y-4">
            <div className="flex flex-col items-center text-center pt-2">
              <div className="h-12 w-12 rounded-2xl bg-destructive/10 flex items-center justify-center mb-3 ring-4 ring-destructive/5">
                <Trash size={24} weight="fill" className="text-destructive" />
              </div>
              <h3 className="text-lg font-semibold tracking-tight">Excluir Projeto</h3>
              <p className="text-sm text-muted-foreground mt-0.5">Tem certeza que deseja excluir este projeto? Esta ação não pode ser desfeita.</p>
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="ghost" onClick={() => setDeleteConfirm(null)} className="text-sm">Cancelar</Button>
              <Button variant="destructive" onClick={() => deleteConfirm && handleDeleteProject(deleteConfirm)} className="gap-1.5 text-sm font-medium">
                <Trash size={16} />
                Excluir
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
