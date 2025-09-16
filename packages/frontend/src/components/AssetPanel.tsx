import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  ImageIcon,
  Volume2Icon,
  FileIcon,
  SearchIcon,
  UploadIcon,
  PlusIcon,
  CodeIcon
} from 'lucide-react';
import { assetApi, type Asset } from '../utils/api';
import { GameDocument, Script } from '@game-engine/shared';

interface AssetPanelProps {
  gameId?: string;
  gameData?: GameDocument;
  onAssetSelect?: (asset: Asset) => void;
  onScriptSelect?: (script: Script) => void;
}

interface AssetItemProps {
  asset: Asset;
  onSelect?: (asset: Asset) => void;
}

interface ScriptItemProps {
  script: Script;
  onSelect?: (script: Script) => void;
}

function AssetItem({ asset, onSelect }: AssetItemProps): React.JSX.Element {
  const getAssetIcon = (): React.JSX.Element => {
    if (asset.mimeType.startsWith('image/')) {
      return <ImageIcon className="h-4 w-4 text-blue-500" />;
    }
    if (asset.mimeType.startsWith('audio/')) {
      return <Volume2Icon className="h-4 w-4 text-green-500" />;
    }
    return <FileIcon className="h-4 w-4 text-gray-500" />;
  };

  const handleClick = (): void => {
    if (onSelect) {
      onSelect(asset);
    }
  };

  const handleDragStart = (e: React.DragEvent): void => {
    e.dataTransfer.setData('application/json', JSON.stringify(asset));
    e.dataTransfer.effectAllowed = 'copy';
  };

  return (
    <div
      className="flex flex-col items-center p-2 border border-gray-200 dark:border-gray-600 rounded cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700 group"
      onClick={handleClick}
      draggable
      onDragStart={handleDragStart}
      title={asset.originalName}
    >
      {/* Preview */}
      <div className="w-16 h-16 mb-2 flex items-center justify-center bg-gray-100 dark:bg-gray-600 rounded">
        {asset.mimeType.startsWith('image/') ? (
          <img
            src={assetApi.getUrl(asset)}
            alt={asset.originalName}
            className="max-w-full max-h-full object-contain rounded"
          />
        ) : (
          getAssetIcon()
        )}
      </div>

      {/* Name */}
      <span className="text-xs text-center text-gray-700 dark:text-gray-300 truncate w-full">
        {asset.originalName}
      </span>

      {/* Tags */}
      {asset.tags.length > 0 && (
        <div className="flex flex-wrap gap-1 mt-1">
          {asset.tags.slice(0, 2).map((tag) => (
            <span
              key={tag}
              className="bg-blue-100 text-blue-800 text-xs px-1 rounded"
            >
              {tag}
            </span>
          ))}
          {asset.tags.length > 2 && (
            <span className="text-xs text-gray-500 dark:text-gray-400">+{asset.tags.length - 2}</span>
          )}
        </div>
      )}
    </div>
  );
}

function ScriptItem({ script, onSelect }: ScriptItemProps): React.JSX.Element {
  const handleClick = (): void => {
    if (onSelect) {
      onSelect(script);
    }
  };

  const handleDragStart = (e: React.DragEvent): void => {
    e.dataTransfer.setData('application/json', JSON.stringify({
      type: 'script',
      id: script.id,
      name: script.name
    }));
    e.dataTransfer.effectAllowed = 'copy';
  };

  return (
    <div
      className="flex flex-col items-center p-2 border border-gray-200 dark:border-gray-600 rounded cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700 group"
      onClick={handleClick}
      draggable
      onDragStart={handleDragStart}
      title={script.name}
    >
      {/* Preview */}
      <div className="w-16 h-16 mb-2 flex items-center justify-center bg-gray-100 dark:bg-gray-600 rounded">
        <CodeIcon className="h-4 w-4 text-purple-500" />
      </div>

      {/* Name */}
      <span className="text-xs text-center text-gray-800 dark:text-gray-200 truncate w-full">
        {script.name}
      </span>

      {/* Type badge */}
      <span className="bg-purple-100 dark:bg-purple-900 text-purple-800 dark:text-purple-200 text-xs px-1 rounded mt-1">
        Script
      </span>
    </div>
  );
}

export function AssetPanel({ gameId, gameData, onAssetSelect, onScriptSelect }: AssetPanelProps): React.JSX.Element {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedType, setSelectedType] = useState<string>('');

  const { data: assets = [], isLoading } = useQuery({
    queryKey: ['assets', { gameId }],
    queryFn: () => assetApi.list({ gameId })
  });

  // Get scripts from game data
  const scripts = gameData ? Object.values(gameData.scripts || {}) : [];

  // Filter assets
  const filteredAssets = assets.filter(asset => {
    const matchesSearch = asset.originalName.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         asset.tags.some(tag => tag.toLowerCase().includes(searchTerm.toLowerCase()));
    const matchesType = !selectedType || (selectedType === 'script' ? false : asset.mimeType.startsWith(selectedType));
    return matchesSearch && matchesType;
  });

  // Filter scripts
  const filteredScripts = scripts.filter(script => {
    const matchesSearch = script.name.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesType = !selectedType || selectedType === 'script';
    return matchesSearch && matchesType;
  });

  // Get available types (including scripts)
  const assetTypes = Array.from(new Set(assets.map(asset => asset.mimeType.split('/')[0])));
  const availableTypes = scripts.length > 0 ? ['script', ...assetTypes] : assetTypes;

  return (
    <div className="h-full border-t border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between p-3 border-b border-gray-200 dark:border-gray-700">
        <h3 className="text-sm font-medium text-gray-900 dark:text-gray-100">Assets</h3>
        <div className="flex items-center space-x-2">
          {/* Search */}
          <div className="relative">
            <SearchIcon className="absolute left-2 top-1/2 transform -translate-y-1/2 h-3 w-3 text-gray-400 dark:text-gray-500" />
            <input
              type="text"
              placeholder="Search..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-7 pr-2 py-1 text-xs border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-gray-200 rounded w-32"
            />
          </div>

          {/* Type filter */}
          <select
            value={selectedType}
            onChange={(e) => setSelectedType(e.target.value)}
            className="text-xs border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-gray-200 rounded px-2 py-1"
          >
            <option value="">All</option>
            {availableTypes.map(type => (
              <option key={type} value={type}>
                {type === 'script' ? 'Scripts' : type.charAt(0).toUpperCase() + type.slice(1)}
              </option>
            ))}
          </select>

          {/* Add Asset Button */}
          <button
            onClick={() => window.open('/assets', '_blank')}
            className="p-1 text-gray-400 hover:text-gray-600 dark:text-gray-500 dark:hover:text-gray-300"
            title="Open Asset Manager"
          >
            <PlusIcon className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-auto p-2">
        {isLoading ? (
          <div className="flex items-center justify-center h-full">
            <span className="text-sm text-gray-500 dark:text-gray-400">Loading assets...</span>
          </div>
        ) : (filteredAssets.length === 0 && filteredScripts.length === 0) ? (
          <div className="flex flex-col items-center justify-center h-full text-center">
            {(assets.length === 0 && scripts.length === 0) ? (
              <>
                <UploadIcon className="h-8 w-8 text-gray-400 mb-2" />
                <span className="text-sm text-gray-500 dark:text-gray-400 mb-1">No assets uploaded</span>
                <button
                  onClick={() => window.open('/assets', '_blank')}
                  className="text-xs text-blue-600 hover:text-blue-800"
                >
                  Upload your first asset
                </button>
              </>
            ) : (
              <>
                <SearchIcon className="h-8 w-8 text-gray-400 mb-2" />
                <span className="text-sm text-gray-500 dark:text-gray-400">No assets match your search</span>
              </>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-6 gap-2">
            {filteredScripts.map((script) => (
              <ScriptItem
                key={script.id}
                script={script}
                onSelect={onScriptSelect}
              />
            ))}
            {filteredAssets.map((asset) => (
              <AssetItem
                key={asset.id}
                asset={asset}
                onSelect={onAssetSelect}
              />
            ))}
          </div>
        )}
      </div>

      {/* Footer with instructions */}
      <div className="p-2 border-t border-gray-100 dark:border-gray-700 bg-gray-50 dark:bg-gray-700">
        <p className="text-xs text-gray-500 dark:text-gray-400 text-center">
          Drag assets or scripts to components or click to select •
          <button
            onClick={() => window.open('/assets', '_blank')}
            className="text-blue-600 hover:text-blue-800 ml-1"
          >
            Manage Assets
          </button>
        </p>
      </div>
    </div>
  );
}