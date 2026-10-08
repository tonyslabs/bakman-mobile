/** Cliente de la API v1 de bakman (routes/api.php). */

export type RunStatus = 'success' | 'failed' | 'running' | 'pending' | 'queued';
export type JobType = 'file' | 'system' | 'database' | 'script';

export interface JobRef {
  id: number;
  name: string;
  type: JobType;
}

export interface Run {
  id: number;
  job_id: number;
  status: RunStatus;
  started_at: string | null;
  finished_at: string | null;
  duration_seconds: number | null;
  size_bytes: number | null;
  error_message: string | null;
  has_log: boolean;
  job?: JobRef | null;
}

export interface Job {
  id: number;
  name: string;
  type: JobType;
  enabled: boolean;
  schedule: string[];
  target: string | null;
  connection: string | null;
  last_run: Run | null;
  last_success: Run | null;
  next_run: string | null;
  overdue: boolean;
  stuck: boolean;
}

export interface JobDetail extends Job {
  db_name: string | null;
  command: string | null;
  timeout_seconds: number | null;
  retention_count: number | null;
  upcoming: string[];
}

export interface Attention {
  job: JobRef;
  kind: 'failed' | 'overdue' | 'stuck';
  text: string;
  run_id: number | null;
}

export interface Dashboard {
  status: 'ok' | 'attention';
  jobs: { total: number; enabled: number; by_type: Partial<Record<JobType, number>> };
  runs_24h: { success: number; failed: number };
  last_db_backup: Run | null;
  storage: {
    total: number | null;
    free: number | null;
    backups: { bytes: number; files: number };
    logs: { bytes: number; files: number };
  };
  attention: Attention[];
  upcoming: { job: JobRef; at: string }[];
  recent: Run[];
  inventory: { connections: number; targets: number };
}

export interface Paginated<T> {
  data: T[];
  meta: { current_page: number; last_page: number; total: number };
}

export interface RunLog {
  run_id: number;
  size_bytes: number;
  truncated: boolean;
  content: string;
}

export interface User {
  id: number;
  name: string;
  email: string;
}

export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message);
  }
}

const TIMEOUT_MS = 15000;

export function normalizeServer(url: string): string {
  const trimmed = url.trim().replace(/\/+$/, '');
  return /^https?:\/\//.test(trimmed) ? trimmed : `http://${trimmed}`;
}

export async function request<T>(
  server: string,
  path: string,
  options: { method?: string; token?: string | null; body?: unknown } = {},
): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);

  let response: Response;
  try {
    response = await fetch(`${server}/api/v1${path}`, {
      method: options.method ?? 'GET',
      headers: {
        Accept: 'application/json',
        ...(options.body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...(options.token ? { Authorization: `Bearer ${options.token}` } : {}),
      },
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
      signal: controller.signal,
    });
  } catch {
    // Casi siempre es Tailscale apagado en el teléfono: bakman solo se ve por la tailnet.
    throw new ApiError('No se pudo conectar con bakman. ¿Está Tailscale activo?', 0);
  } finally {
    clearTimeout(timer);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  const json = await response.json().catch(() => null);

  if (!response.ok) {
    const firstError = json?.errors ? Object.values(json.errors as Record<string, string[]>)[0]?.[0] : null;
    throw new ApiError(firstError ?? json?.message ?? `Error ${response.status}`, response.status);
  }

  return json as T;
}

// ── Tareas (notas del vault de Obsidian; ver bakman TaskRepository) ──────────

export type TaskEstado = 'inbox' | 'pendiente' | 'en-curso' | 'bloqueada' | 'hecha' | 'cancelada';
export type TaskVista = 'tablero' | 'lista' | 'agenda' | 'inbox' | 'recurrentes' | 'hechas';

export interface Subtask {
  indice: number;
  texto: string;
  hecha: boolean;
}

export interface Task {
  id: string;
  titulo: string;
  estado: TaskEstado;
  cerrada: boolean;
  prioridad: 'alta' | 'media' | 'baja' | null;
  area: string | null;
  area_label: string | null;
  seccion: string | null;
  proyecto: string | null;
  proyecto_label: string | null;
  vence: string | null;
  vencida: boolean;
  inicio: string | null;
  pospuesta: boolean;
  repite: string | null;
  repite_label: string | null;
  repite_desde: 'vence' | 'completada';
  repite_hasta: string | null;
  veces: number;
  ultima: string | null;
  etiquetas: string[];
  subtareas: Subtask[];
  progreso: [number, number] | null;
  creada: string | null;
  completada: string | null;
  orden: number | null;
  cuerpo: string;
  hash: string;
  recurrio?: string | null;
}

export interface TaskConfig {
  vistas: Record<TaskVista, string>;
  estados: Record<TaskEstado, string>;
  prioridades: Record<string, string>;
  secciones: { key: string; label: string; areas: Record<string, string> }[];
  areas: Record<string, string>;
  posponer: { label: string; preset: string }[];
  dias: Record<string, string>;
  hoy: string;
}

export interface TaskListing {
  data: Task[];
  meta: {
    vista: TaskVista;
    hoy: string;
    counts: {
      lista: number;
      inbox: number;
      agenda: number;
      recurrentes: number;
      vencidas: number;
      pospuestas: number;
      secciones: Record<string, number>;
    };
    etiquetas: string[];
    available: boolean;
    agenda: { key: string; label: string; ids: string[] }[] | null;
  };
}

/** El id es el nombre de la nota: puede traer espacios, tildes, paréntesis… */
export const taskPath = (id: string, suffix = '') => `/tasks/${encodeURIComponent(id)}${suffix}`;

// ── Grafo del vault de Obsidian (bakman GraphController) ─────────────────────

export interface GraphNode {
  id: string;
  label: string;
  type: 'note' | 'unresolved' | 'tag';
  group: string;
  degree: number;
  tags: string[];
}

export interface GraphData {
  data: { nodes: GraphNode[]; links: { source: string; target: string }[] };
  meta: { notas: number; links: number; grupos: { group: string; color: string; count: number }[] };
}

export interface VaultNote {
  id: string;
  label: string;
  group: string;
  color: string;
  frontmatter: string | null;
  content: string;
  tags: string[];
  outgoing: { label: string; name: string; target: string | null }[];
  backlinks: string[];
  obsidian_url: string;
}

export const GROUP_LABELS: Record<string, string> = { '/': 'Raíz', '~': 'No resueltas', '#': 'Etiquetas' };
