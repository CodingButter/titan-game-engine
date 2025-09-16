import React, { useState, useCallback } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useDropzone } from 'react-dropzone';
import {
  UploadIcon,
  ImageIcon,
  Volume2Icon,
  FileIcon,
  TrashIcon,
  SearchIcon,
  TagIcon,
  FolderIcon,
  DownloadIcon
} from 'lucide-react';
import { assetApi, type Asset } from '../utils/api';

interface AssetCardProps {
  asset: Asset;
  onDelete: (asset: Asset) => void;
  onTagsUpdate: (asset: Asset, tags: string[]) => void;
}

function AssetCard({ asset, onDelete, onTagsUpdate }: AssetCardProps): React.JSX.Element {
  const [isEditing, setIsEditing] = useState(false);
  const [editTags, setEditTags] = useState(asset.tags.join(', '));

  const handleSaveTags = (): void => {
    const newTags = editTags.split(',').map(tag => tag.trim()).filter(Boolean);
    onTagsUpdate(asset, newTags);
    setIsEditing(false);
  };

  const getAssetIcon = (): React.JSX.Element => {
    if (asset.mimeType.startsWith('image/')) {
      return <ImageIcon className="h-8 w-8 text-blue-500" />;
    }
    if (asset.mimeType.startsWith('audio/')) {
      return <Volume2Icon className="h-8 w-8 text-green-500" />;
    }
    return <FileIcon className="h-8 w-8 text-gray-500" />;
  };

  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  return (
    <div className="bg-white border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center space-x-3">
          {asset.mimeType.startsWith('image/') ? (
            <img
              src={assetApi.getUrl(asset)}
              alt={asset.originalName}
              className="w-12 h-12 object-cover rounded"
            />
          ) : (
            getAssetIcon()
          )}
          <div className="flex-1 min-w-0">
            <h3 className="text-sm font-medium text-gray-900 truncate">
              {asset.originalName}
            </h3>
            <p className="text-xs text-gray-500">
              {formatFileSize(asset.size)} • {asset.mimeType}
            </p>
          </div>
        </div>
        <div className="flex space-x-1">
          <a
            href={assetApi.getUrl(asset)}
            download={asset.originalName}
            className="p-1 text-gray-400 hover:text-gray-600"
            title="Download"
          >
            <DownloadIcon className="h-4 w-4" />
          </a>
          <button
            onClick={() => onDelete(asset)}
            className="p-1 text-red-400 hover:text-red-600"
            title="Delete"
          >
            <TrashIcon className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="space-y-2">
        <div className="flex items-center space-x-2">
          <TagIcon className="h-3 w-3 text-gray-400" />
          {isEditing ? (
            <div className="flex-1 flex space-x-2">
              <input
                type="text"
                value={editTags}
                onChange={(e) => setEditTags(e.target.value)}
                className="flex-1 text-xs border border-gray-300 rounded px-2 py-1"
                placeholder="tag1, tag2, tag3"
              />
              <button
                onClick={handleSaveTags}
                className="text-xs bg-blue-500 text-white px-2 py-1 rounded hover:bg-blue-600"
              >
                Save
              </button>
              <button
                onClick={() => {
                  setIsEditing(false);
                  setEditTags(asset.tags.join(', '));
                }}
                className="text-xs bg-gray-500 text-white px-2 py-1 rounded hover:bg-gray-600"
              >
                Cancel
              </button>
            </div>
          ) : (
            <div className="flex-1 flex items-center space-x-1">
              {asset.tags.length > 0 ? (
                asset.tags.map((tag) => (
                  <span
                    key={tag}
                    className="inline-block bg-gray-100 text-xs px-2 py-1 rounded"
                  >
                    {tag}
                  </span>
                ))
              ) : (
                <span className="text-xs text-gray-400">No tags</span>
              )}
              <button
                onClick={() => setIsEditing(true)}
                className="text-xs text-blue-600 hover:text-blue-800 ml-2"
              >
                Edit
              </button>
            </div>
          )}
        </div>

        <div className="text-xs text-gray-500">
          Uploaded {new Date(asset.uploadedAt).toLocaleDateString()}
        </div>
      </div>
    </div>
  );
}

interface UploadZoneProps {
  onUpload: (files: File[]) => void;
  isUploading: boolean;
}

function UploadZone({ onUpload, isUploading }: UploadZoneProps): React.JSX.Element {
  const onDrop = useCallback((acceptedFiles: File[]) => {
    onUpload(acceptedFiles);
  }, [onUpload]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'image/*': ['.png', '.jpg', '.jpeg', '.gif', '.webp'],
      'audio/*': ['.mp3', '.wav', '.ogg', '.webm'],
      'application/json': ['.json'],
      'text/plain': ['.txt'],
      'model/gltf+json': ['.gltf'],
      'model/gltf-binary': ['.glb']
    },
    maxSize: 50 * 1024 * 1024, // 50MB
    multiple: true
  });

  return (
    <div
      {...getRootProps()}
      className={`border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-colors ${
        isDragActive
          ? 'border-blue-400 bg-blue-50'
          : 'border-gray-300 hover:border-gray-400'
      } ${isUploading ? 'opacity-50 cursor-not-allowed' : ''}`}
    >
      <input {...getInputProps()} disabled={isUploading} />
      <UploadIcon className="h-12 w-12 text-gray-400 mx-auto mb-4" />
      {isDragActive ? (
        <p className="text-lg text-blue-600">Drop files here...</p>
      ) : (
        <div>
          <p className="text-lg text-gray-600 mb-2">
            {isUploading ? 'Uploading...' : 'Drop files here or click to browse'}
          </p>
          <p className="text-sm text-gray-500">
            Supports images, audio, models, and JSON files (max 50MB each)
          </p>
        </div>
      )}
    </div>
  );
}

export function AssetManagerPage(): React.JSX.Element {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedMimeType, setSelectedMimeType] = useState('');
  const [selectedTags, setSelectedTags] = useState('');
  const queryClient = useQueryClient();

  const { data: assets = [], isLoading, error } = useQuery({
    queryKey: ['assets', { mimeType: selectedMimeType, tags: selectedTags }],
    queryFn: () => assetApi.list({
      mimeType: selectedMimeType || undefined,
      tags: selectedTags || undefined
    })
  });

  const uploadMutation = useMutation({
    mutationFn: (files: File[]) => assetApi.upload(files),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['assets'] });
    }
  });

  const deleteMutation = useMutation({
    mutationFn: (assetId: string) => assetApi.delete(assetId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['assets'] });
    }
  });

  const updateTagsMutation = useMutation({
    mutationFn: ({ assetId, tags }: { assetId: string; tags: string[] }) =>
      assetApi.update(assetId, { tags }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['assets'] });
    }
  });

  const handleUpload = (files: File[]): void => {
    uploadMutation.mutate(files);
  };

  const handleDelete = (asset: Asset): void => {
    if (window.confirm(`Are you sure you want to delete "${asset.originalName}"?`)) {
      deleteMutation.mutate(asset.id);
    }
  };

  const handleTagsUpdate = (asset: Asset, tags: string[]): void => {
    updateTagsMutation.mutate({ assetId: asset.id, tags });
  };

  // Filter assets based on search term
  const filteredAssets = assets.filter(asset =>
    asset.originalName.toLowerCase().includes(searchTerm.toLowerCase()) ||
    asset.tags.some(tag => tag.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  // Get unique file types and tags for filtering
  const uniqueMimeTypes = Array.from(new Set(assets.map(asset => asset.mimeType.split('/')[0])));
  const uniqueTags = Array.from(new Set(assets.flatMap(asset => asset.tags)));

  return (
    <div className="px-4 py-6 sm:px-0">
      <div className="sm:flex sm:items-center mb-6">
        <div className="sm:flex-auto">
          <h1 className="text-2xl font-bold text-gray-900">Asset Manager</h1>
          <p className="mt-2 text-sm text-gray-700">
            Upload and organize your game assets including sprites, audio, models, and other files.
          </p>
        </div>
      </div>

      {/* Upload Zone */}
      <div className="mb-8">
        <UploadZone
          onUpload={handleUpload}
          isUploading={uploadMutation.isPending}
        />
        {uploadMutation.error && (
          <p className="mt-2 text-sm text-red-600">
            Upload failed. Please try again.
          </p>
        )}
      </div>

      {/* Filters */}
      <div className="bg-white rounded-lg border border-gray-200 p-4 mb-6">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Search
            </label>
            <div className="relative">
              <SearchIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search assets..."
                className="pl-10 w-full border border-gray-300 rounded-md px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              File Type
            </label>
            <select
              value={selectedMimeType}
              onChange={(e) => setSelectedMimeType(e.target.value)}
              className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm"
            >
              <option value="">All Types</option>
              {uniqueMimeTypes.map(type => (
                <option key={type} value={type}>
                  {type.charAt(0).toUpperCase() + type.slice(1)}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Tags
            </label>
            <select
              value={selectedTags}
              onChange={(e) => setSelectedTags(e.target.value)}
              className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm"
            >
              <option value="">All Tags</option>
              {uniqueTags.map(tag => (
                <option key={tag} value={tag}>
                  {tag}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-end">
            <button
              onClick={() => {
                setSearchTerm('');
                setSelectedMimeType('');
                setSelectedTags('');
              }}
              className="btn-secondary w-full"
            >
              Clear Filters
            </button>
          </div>
        </div>
      </div>

      {/* Assets Grid */}
      {isLoading ? (
        <div className="flex items-center justify-center h-64">
          <div className="text-lg text-gray-600">Loading assets...</div>
        </div>
      ) : error ? (
        <div className="text-center text-red-600">
          Error loading assets. Please try again.
        </div>
      ) : filteredAssets.length === 0 ? (
        <div className="text-center py-12">
          <FolderIcon className="h-12 w-12 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">
            {assets.length === 0 ? 'No assets yet' : 'No assets match your filters'}
          </h3>
          <p className="text-gray-500 mb-4">
            {assets.length === 0
              ? 'Upload your first asset to get started.'
              : 'Try adjusting your search criteria.'}
          </p>
        </div>
      ) : (
        <div>
          <div className="flex items-center justify-between mb-4">
            <span className="text-sm text-gray-700">
              {filteredAssets.length} of {assets.length} assets
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {filteredAssets.map((asset) => (
              <AssetCard
                key={asset.id}
                asset={asset}
                onDelete={handleDelete}
                onTagsUpdate={handleTagsUpdate}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}