import type { CatalogueObject, DesignRelationship, TableDesign, TableDesignInput } from '../types';

const API_ROOT = import.meta.env.VITE_API_URL ?? '/api';

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_ROOT}${path}`, {
    ...init,
    headers: { 'Content-Type': 'application/json', ...init?.headers },
  });
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new Error(body?.detail ?? `Request failed (${response.status})`);
  }
  return response.json() as Promise<T>;
}

export const api = {
  health: () => request<{ status: string }>('/health'),
  catalogue: () => request<CatalogueObject[]>('/catalogue'),
  designs: () => request<TableDesign[]>('/designs'),
  createDesign: (input: TableDesignInput) => request<TableDesign>('/designs', {
    method: 'POST',
    body: JSON.stringify(input),
  }),
  createRelationship: (designId: string, input: Pick<DesignRelationship, 'targetDesignId' | 'sourceStorageName' | 'targetStorageName' | 'cardinality'>) => request<TableDesign>(`/designs/${designId}/relationships`, {
    method: 'POST',
    body: JSON.stringify(input),
  }),
  deleteRelationship: (designId: string, targetDesignId: string) => request<TableDesign>(`/designs/${designId}/relationships/${targetDesignId}`, { method: 'DELETE' }),
};
