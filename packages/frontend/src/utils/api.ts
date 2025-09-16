import axios from 'axios';
import type { GameDocument } from '@game-engine/shared';

const API_BASE = '/api';

export interface GameMetadata {
  id: string;
  name: string;
  description?: string;
  version: string;
  createdAt: string;
  updatedAt: string;
  author?: string;
  isPublic: boolean;
}

export interface GameWithData extends GameMetadata {
  gameData: GameDocument;
}

export interface Asset {
  id: string;
  filename: string;
  originalName: string;
  mimeType: string;
  size: number;
  path: string;
  gameId?: string;
  uploadedAt: string;
  tags: string[];
  folder?: string;
  isPublic?: boolean;
  author?: string;
  downloads?: number;
}

// Game API
export const gameApi = {
  async list(): Promise<GameMetadata[]> {
    const response = await axios.get(`${API_BASE}/games`);
    return response.data;
  },

  async get(id: string): Promise<GameWithData> {
    const response = await axios.get(`${API_BASE}/games/${id}`);
    return response.data;
  },

  async create(data: {
    name: string;
    description?: string;
    gameData: GameDocument;
    author?: string;
    isPublic?: boolean;
  }): Promise<GameMetadata> {
    const response = await axios.post(`${API_BASE}/games`, data);
    return response.data;
  },

  async update(id: string, data: Partial<{
    name: string;
    description?: string;
    gameData: GameDocument;
    author?: string;
    isPublic?: boolean;
  }>): Promise<void> {
    await axios.put(`${API_BASE}/games/${id}`, data);
  },

  async delete(id: string): Promise<void> {
    await axios.delete(`${API_BASE}/games/${id}`);
  }
};

// Asset API
export const assetApi = {
  async list(filters?: {
    gameId?: string;
    mimeType?: string;
    tags?: string;
    folder?: string;
  }): Promise<Asset[]> {
    const params = new URLSearchParams();
    if (filters?.gameId) params.append('gameId', filters.gameId);
    if (filters?.mimeType) params.append('mimeType', filters.mimeType);
    if (filters?.tags) params.append('tags', filters.tags);
    if (filters?.folder) params.append('folder', filters.folder);

    const response = await axios.get(`${API_BASE}/assets?${params}`);
    return response.data;
  },

  async get(id: string): Promise<Asset> {
    const response = await axios.get(`${API_BASE}/assets/${id}`);
    return response.data;
  },

  async upload(files: File[], options?: {
    gameId?: string;
    tags?: string[];
    folder?: string;
  }): Promise<{ assets: Asset[] }> {
    const formData = new FormData();
    files.forEach(file => formData.append('files', file));

    if (options?.gameId) formData.append('gameId', options.gameId);
    if (options?.tags) formData.append('tags', JSON.stringify(options.tags));
    if (options?.folder) formData.append('folder', options.folder);

    const response = await axios.post(`${API_BASE}/assets`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });
    return response.data;
  },

  async update(id: string, data: {
    gameId?: string;
    tags?: string[];
    folder?: string;
  }): Promise<void> {
    await axios.put(`${API_BASE}/assets/${id}`, data);
  },

  async getFolders(gameId?: string): Promise<string[]> {
    const params = gameId ? `?gameId=${gameId}` : '';
    const response = await axios.get(`${API_BASE}/assets/folders${params}`);
    return response.data;
  },

  async delete(id: string): Promise<void> {
    await axios.delete(`${API_BASE}/assets/${id}`);
  },

  async clone(id: string, options?: {
    newName?: string;
    gameId?: string;
  }): Promise<Asset> {
    const response = await axios.post(`${API_BASE}/assets/${id}/clone`, options || {});
    return response.data;
  },

  async getCommunity(filters?: {
    mimeType?: string;
    tags?: string;
    search?: string;
    limit?: number;
    offset?: number;
  }): Promise<Asset[]> {
    const params = new URLSearchParams();
    if (filters?.mimeType) params.append('mimeType', filters.mimeType);
    if (filters?.tags) params.append('tags', filters.tags);
    if (filters?.search) params.append('search', filters.search);
    if (filters?.limit) params.append('limit', filters.limit.toString());
    if (filters?.offset) params.append('offset', filters.offset.toString());

    const response = await axios.get(`${API_BASE}/assets/community?${params}`);
    return response.data;
  },

  getUrl(asset: Asset): string {
    return `${window.location.origin}/uploads/${asset.filename}`;
  }
};