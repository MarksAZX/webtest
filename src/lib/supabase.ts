import { createClient, SupabaseClient } from '@supabase/supabase-js';

const supabaseUrl = 
  (typeof process !== 'undefined' && process.env?.NEXT_PUBLIC_SUPABASE_URL) || 
  ((import.meta as any).env?.VITE_SUPABASE_URL) || 
  'https://povcefaywnjxguublnuk.supabase.co';

// Support both naming conventions: ANON_KEY (standard) and PUBLISHABLE_KEY (Supabase dashboard)
// Prevent using any leaked secret key in the browser environment to avoid "Forbidden use of secret API key in browser" errors
function getValidAnonKey(): string {
  const keys = [
    typeof process !== 'undefined' && process.env?.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    typeof process !== 'undefined' && process.env?.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    ((import.meta as any).env?.VITE_SUPABASE_PUBLISHABLE_KEY),
    ((import.meta as any).env?.VITE_SUPABASE_ANON_KEY),
    'sb_publishable_0hL5YFzu-Q0L7NYM5V_Cjg_mp2BIS-r'
  ];

  for (const key of keys) {
    if (key && typeof key === 'string' && !key.toLowerCase().includes('secret')) {
      return key;
    }
  }

  return 'sb_publishable_0hL5YFzu-Q0L7NYM5V_Cjg_mp2BIS-r';
}

const supabaseAnonKey = getValidAnonKey();

let supabaseInstance: SupabaseClient | null = null;

export function getSupabase(): SupabaseClient | null {
  if (!isSupabaseConfigured()) return null;
  if (!supabaseInstance) {
    supabaseInstance = createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: false, // No auth needed for now - public project storage
        autoRefreshToken: false,
      },
      db: {
        schema: 'public',
      },
      realtime: {
        params: {
          eventsPerSecond: 2,
        },
      },
    });
  }
  return supabaseInstance;
}

export function isSupabaseConfigured(): boolean {
  return !!(supabaseUrl && supabaseAnonKey);
}

/**
 * SQL SCHEMA FOR SUPABASE SQL EDITOR:
 * 
 * CREATE TABLE IF NOT EXISTS public.cineplan_projects (
 *   id TEXT PRIMARY KEY,
 *   name TEXT NOT NULL,
 *   description TEXT,
 *   metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
 *   scenes JSONB NOT NULL DEFAULT '[]'::jsonb,
 *   updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 *   created_at TIMESTAMPTZ NOT NULL DEFAULT now()
 * );
 * 
 * -- Enable Row Level Security (RLS) but allow anonymous operations for public sets
 * ALTER TABLE public.cineplan_projects ENABLE ROW LEVEL SECURITY;
 * CREATE POLICY "Allow public read access" ON public.cineplan_projects FOR SELECT USING (true);
 * CREATE POLICY "Allow public insert" ON public.cineplan_projects FOR INSERT WITH CHECK (true);
 * CREATE POLICY "Allow public update" ON public.cineplan_projects FOR UPDATE USING (true) WITH CHECK (true);
 * CREATE POLICY "Allow public delete" ON public.cineplan_projects FOR DELETE USING (true);
 */

export interface SupabaseProjectData {
  id: string;
  name: string;
  description: string;
  metadata: any;
  scenes: any;
  updated_at: string;
}

/** Fetches all projects from Supabase. Returns null if error or not configured. */
export async function fetchProjectsFromSupabase(): Promise<{ data: any[] | null; error: any }> {
  const supabase = getSupabase();
  if (!supabase) return { data: null, error: 'Supabase not configured' };

  try {
    const { data, error } = await supabase
      .from('cineplan_projects')
      .select('*')
      .order('updated_at', { ascending: false });
    
    if (error) {
      console.warn('Error fetching from Supabase (maybe table is missing?):', error.message);
      return { data: null, error };
    }
    return { data, error: null };
  } catch (err) {
    console.error('Catch fetching from Supabase:', err);
    return { data: null, error: err };
  }
}

/** Saves/Upserts a single project to Supabase. */
export async function saveProjectToSupabase(project: any): Promise<{ success: boolean; error: any }> {
  const supabase = getSupabase();
  if (!supabase) return { success: false, error: 'Supabase not configured' };

  try {
    const { error } = await supabase
      .from('cineplan_projects')
      .upsert({
        id: project.id,
        name: project.name,
        description: project.description || '',
        metadata: project.metadata,
        scenes: project.scenes,
        updated_at: project.updatedAt || new Date().toISOString()
      }, {
        onConflict: 'id'
      });

    if (error) {
      console.error('Error saving to Supabase:', error.message);
      return { success: false, error };
    }
    return { success: true, error: null };
  } catch (err) {
    console.error('Catch saving to Supabase:', err);
    return { success: false, error: err };
  }
}

/** Deletes a project from Supabase. */
export async function deleteProjectFromSupabase(id: string): Promise<{ success: boolean; error: any }> {
  const supabase = getSupabase();
  if (!supabase) return { success: false, error: 'Supabase not configured' };

  try {
    const { error } = await supabase
      .from('cineplan_projects')
      .delete()
      .eq('id', id);

    if (error) {
      console.error('Error deleting from Supabase:', error.message);
      return { success: false, error };
    }
    return { success: true, error: null };
  } catch (err) {
    console.error('Catch deleting from Supabase:', err);
    return { success: false, error: err };
  }
}

/** Reset the singleton (useful for testing or when env changes at runtime) */
export function resetSupabaseClient(): void {
  supabaseInstance = null;
}
