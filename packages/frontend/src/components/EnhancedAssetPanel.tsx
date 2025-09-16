import React, { useState, useRef, useCallback } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  FolderIcon,
  FolderOpenIcon,
  ImageIcon,
  Volume2Icon,
  FileIcon,
  SearchIcon,
  UploadIcon,
  PlusIcon,
  CodeIcon,
  ChevronRightIcon,
  HomeIcon,
  XIcon
} from 'lucide-react';
import { assetApi, type Asset } from '../utils/api';
import { GameDocument, Script } from '@game-engine/shared';

interface EnhancedAssetPanelProps {
  gameId?: string;
  gameData?: GameDocument;
  onAssetSelect?: (asset: Asset) => void;
  onScriptSelect?: (script: Script) => void;
}

export function EnhancedAssetPanel({
  gameId,
  gameData,
  onAssetSelect,
  onScriptSelect
}: EnhancedAssetPanelProps): React.JSX.Element {
  const [searchTerm, setSearchTerm] = useState('');
  const [currentFolder, setCurrentFolder] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const queryClient = useQueryClient();

  // Fetch assets
  const { data: assets = [], isLoading: assetsLoading } = useQuery({
    queryKey: ['assets', { gameId, folder: currentFolder }],
    queryFn: () => assetApi.list({ gameId, folder: currentFolder || undefined })
  });

  // Fetch folders
  const { data: folders = [] } = useQuery({
    queryKey: ['folders', gameId],
    queryFn: () => assetApi.getFolders(gameId)
  });

  // Upload mutation
  const uploadMutation = useMutation({
    mutationFn: async (files: File[]) => {
      setUploadProgress(0);
      const result = await assetApi.upload(files, {
        gameId,
        folder: currentFolder || undefined
      });
      setUploadProgress(null);
      return result;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['assets'] });
    },
    onError: (error) => {
      console.error('Upload failed:', error);
      setUploadProgress(null);
    }
  });

  // Get scripts from game data
  const scripts = gameData ? Object.values(gameData.scripts || {}) : [];

  // Filter assets and scripts
  const filteredAssets = assets.filter(asset =>
    asset.originalName.toLowerCase().includes(searchTerm.toLowerCase()) ||
    asset.tags.some(tag => tag.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  const filteredScripts = scripts.filter(script =>
    script.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Get folders for current path
  const currentFolders = folders.filter(folder => {
    if (!currentFolder) {
      // Show root folders
      return !folder.includes('/') || folder.split('/').length === 1;
    }
    // Show subfolders of current folder
    return folder.startsWith(currentFolder + '/') &&
           folder.slice(currentFolder.length + 1).split('/').length === 1;
  });

  // Build breadcrumb path
  const breadcrumbs = currentFolder ? currentFolder.split('/') : [];

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.currentTarget === e.target) {
      setIsDragging(false);
    }
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);

    const files = Array.from(e.dataTransfer.files);
    if (files.length > 0) {
      uploadMutation.mutate(files);
    }
  }, [uploadMutation]);

  const handleFileSelect = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files ? Array.from(e.target.files) : [];
    if (files.length > 0) {
      uploadMutation.mutate(files);
    }
  }, [uploadMutation]);

  const getAssetIcon = (asset: Asset): React.JSX.Element => {
    if (asset.mimeType.startsWith('image/')) {
      return <ImageIcon className="h-4 w-4 text-blue-500" />;
    }
    if (asset.mimeType.startsWith('audio/')) {
      return <Volume2Icon className="h-4 w-4 text-green-500" />;
    }
    return <FileIcon className="h-4 w-4 text-gray-500" />;
  };

  return (
    <div
      className="h-full border-t border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 flex flex-col"
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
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

          {/* Upload Button */}
          <button
            onClick={() => fileInputRef.current?.click()}
            className="p-1 text-gray-400 hover:text-gray-600 dark:text-gray-500 dark:hover:text-gray-300"
            title="Upload Files"
          >
            <UploadIcon className="h-4 w-4" />
          </button>
          <input
            ref={fileInputRef}
            type="file"
            multiple
            onChange={handleFileSelect}
            className="hidden"
            accept="image/*,audio/*,video/*,.json,.txt,.js,.ts"
          />
        </div>
      </div>

      {/* Breadcrumb Navigation */}
      {(breadcrumbs.length > 0 || currentFolder !== null) && (
        <div className="flex items-center px-3 py-2 border-b border-gray-100 dark:border-gray-700 text-xs">
          <button
            onClick={() => setCurrentFolder(null)}
            className="flex items-center text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200"
          >
            <HomeIcon className="h-3 w-3 mr-1" />
            Root
          </button>
          {breadcrumbs.map((part, index) => (
            <React.Fragment key={index}>
              <ChevronRightIcon className="h-3 w-3 mx-1 text-gray-400" />
              <button
                onClick={() => setCurrentFolder(breadcrumbs.slice(0, index + 1).join('/'))}
                className="text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200"
              >
                {part}
              </button>
            </React.Fragment>
          ))}
        </div>
      )}

      {/* Content */}
      <div className="flex-1 overflow-auto p-2">
        {isDragging ? (
          <div className="h-full flex items-center justify-center border-2 border-dashed border-indigo-500 rounded-lg bg-indigo-50 dark:bg-indigo-900/20">
            <div className="text-center">
              <UploadIcon className="h-12 w-12 mx-auto text-indigo-500 mb-2" />
              <p className="text-sm text-indigo-600 dark:text-indigo-400">Drop files here to upload</p>
            </div>
          </div>
        ) : uploadProgress !== null ? (
          <div className="h-full flex items-center justify-center">
            <div className="text-center">
              <div className="w-48 h-2 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
                <div
                  className="h-full bg-indigo-500 transition-all duration-300"
                  style={{ width: `${uploadProgress}%` }}
                />
              </div>
              <p className="text-sm text-gray-600 dark:text-gray-400 mt-2">Uploading...</p>
            </div>
          </div>
        ) : assetsLoading ? (
          <div className="flex items-center justify-center h-full">
            <span className="text-sm text-gray-500 dark:text-gray-400">Loading assets...</span>
          </div>
        ) : (
          <div className="grid grid-cols-6 gap-2">
            {/* Folders */}
            {currentFolders.map(folder => {
              const folderName = currentFolder
                ? folder.slice(currentFolder.length + 1)
                : folder.split('/')[0];

              return (
                <button
                  key={folder}
                  onClick={() => setCurrentFolder(folder)}
                  className="flex flex-col items-center p-2 border border-gray-200 dark:border-gray-600 rounded hover:bg-gray-50 dark:hover:bg-gray-700"
                >
                  <FolderIcon className="h-8 w-8 text-yellow-600 dark:text-yellow-500 mb-1" />
                  <span className="text-xs text-center text-gray-700 dark:text-gray-300 truncate w-full">
                    {folderName}
                  </span>
                </button>
              );
            })}

            {/* Scripts */}
            {filteredScripts.map(script => (
              <div
                key={script.id}
                className="flex flex-col items-center p-2 border border-gray-200 dark:border-gray-600 rounded cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700"
                onClick={() => onScriptSelect?.(script)}
                draggable
                onDragStart={(e) => {
                  e.dataTransfer.setData('application/json', JSON.stringify({
                    type: 'script',
                    id: script.id,
                    name: script.name
                  }));
                  e.dataTransfer.effectAllowed = 'copy';
                }}
              >
                <div className="w-16 h-16 mb-2 flex items-center justify-center bg-gray-100 dark:bg-gray-600 rounded">
                  <CodeIcon className="h-4 w-4 text-purple-500" />
                </div>
                <span className="text-xs text-center text-gray-800 dark:text-gray-200 truncate w-full">
                  {script.name}
                </span>
                <span className="bg-purple-100 dark:bg-purple-900 text-purple-800 dark:text-purple-200 text-xs px-1 rounded mt-1">
                  Script
                </span>
              </div>
            ))}

            {/* Assets */}
            {filteredAssets.map(asset => (
              <div
                key={asset.id}
                className="flex flex-col items-center p-2 border border-gray-200 dark:border-gray-600 rounded cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700"
                onClick={() => onAssetSelect?.(asset)}
                draggable
                onDragStart={(e) => {
                  e.dataTransfer.setData('application/json', JSON.stringify(asset));
                  e.dataTransfer.effectAllowed = 'copy';
                }}
              >
                <div className="w-16 h-16 mb-2 flex items-center justify-center bg-gray-100 dark:bg-gray-600 rounded">
                  {asset.mimeType.startsWith('image/') ? (
                    <img
                      src={assetApi.getUrl(asset)}
                      alt={asset.originalName}
                      className="max-w-full max-h-full object-contain rounded"
                    />
                  ) : (
                    getAssetIcon(asset)
                  )}
                </div>
                <span className="text-xs text-center text-gray-700 dark:text-gray-300 truncate w-full">
                  {asset.originalName}
                </span>
                {asset.tags.length > 0 && (
                  <div className="flex flex-wrap gap-1 mt-1">
                    {asset.tags.slice(0, 2).map(tag => (
                      <span
                        key={tag}
                        className="bg-blue-100 text-blue-800 text-xs px-1 rounded"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="p-2 border-t border-gray-100 dark:border-gray-700 bg-gray-50 dark:bg-gray-700">
        <p className="text-xs text-gray-500 dark:text-gray-400 text-center">
          Drag files here to upload • Drag assets to components •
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