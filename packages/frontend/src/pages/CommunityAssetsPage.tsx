import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  SearchIcon,
  DownloadIcon,
  HeartIcon,
  CopyIcon,
  ImageIcon,
  Volume2Icon,
  CodeIcon,
  FileIcon,
  FilterIcon,
  TrendingUpIcon,
  UserIcon
} from 'lucide-react';
import { assetApi, type Asset } from '../utils/api';

export function CommunityAssetsPage(): React.JSX.Element {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedType, setSelectedType] = useState<string>('');
  const [selectedAsset, setSelectedAsset] = useState<Asset | null>(null);
  const queryClient = useQueryClient();

  const { data: assets = [], isLoading } = useQuery({
    queryKey: ['community-assets', { search: searchTerm, mimeType: selectedType }],
    queryFn: () => assetApi.getCommunity({
      search: searchTerm || undefined,
      mimeType: selectedType || undefined,
      limit: 100
    })
  });

  const cloneMutation = useMutation({
    mutationFn: async (asset: Asset) => {
      return assetApi.clone(asset.id, {
        newName: asset.originalName,
        gameId: undefined // Clone to user's library, not a specific game
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['assets'] });
      alert('Asset imported to your library!');
    }
  });

  const getAssetIcon = (asset: Asset): React.JSX.Element => {
    if (asset.mimeType.startsWith('image/')) {
      return <ImageIcon className="h-6 w-6 text-blue-500" />;
    }
    if (asset.mimeType.startsWith('audio/')) {
      return <Volume2Icon className="h-6 w-6 text-green-500" />;
    }
    if (asset.mimeType === 'application/javascript' || asset.mimeType === 'application/typescript') {
      return <CodeIcon className="h-6 w-6 text-purple-500" />;
    }
    return <FileIcon className="h-6 w-6 text-gray-500" />;
  };

  const assetTypes = [
    { value: '', label: 'All Types' },
    { value: 'image', label: 'Images' },
    { value: 'audio', label: 'Audio' },
    { value: 'video', label: 'Videos' },
    { value: 'application', label: 'Scripts' }
  ];

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      {/* Hero Section */}
      <div className="bg-gradient-to-r from-indigo-600 to-purple-600 text-white py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h1 className="text-4xl font-bold mb-4">Community Assets</h1>
          <p className="text-xl opacity-90">
            Discover and import free assets shared by the community
          </p>
        </div>
      </div>

      {/* Search and Filters */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
          <div className="flex flex-col md:flex-row gap-4">
            {/* Search */}
            <div className="flex-1">
              <div className="relative">
                <SearchIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search assets..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-gray-200 rounded-lg"
                />
              </div>
            </div>

            {/* Type Filter */}
            <select
              value={selectedType}
              onChange={(e) => setSelectedType(e.target.value)}
              className="px-4 py-2 border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-gray-200 rounded-lg"
            >
              {assetTypes.map(type => (
                <option key={type.value} value={type.value}>
                  {type.label}
                </option>
              ))}
            </select>

            {/* Sort */}
            <select className="px-4 py-2 border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-gray-200 rounded-lg">
              <option value="popular">Most Popular</option>
              <option value="recent">Recently Added</option>
              <option value="name">Name (A-Z)</option>
            </select>
          </div>

          {/* Stats */}
          <div className="flex items-center gap-6 mt-4 text-sm text-gray-600 dark:text-gray-400">
            <span>{assets.length} assets found</span>
            <span className="flex items-center">
              <TrendingUpIcon className="h-4 w-4 mr-1" />
              {assets.reduce((sum, a) => sum + (a.downloads || 0), 0)} total downloads
            </span>
          </div>
        </div>
      </div>

      {/* Assets Grid */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-12">
        {isLoading ? (
          <div className="flex items-center justify-center h-64">
            <span className="text-lg text-gray-500 dark:text-gray-400">Loading community assets...</span>
          </div>
        ) : assets.length === 0 ? (
          <div className="text-center py-12">
            <FileIcon className="h-12 w-12 mx-auto text-gray-400 mb-4" />
            <p className="text-lg text-gray-600 dark:text-gray-400">No assets found</p>
            <p className="text-sm text-gray-500 dark:text-gray-500 mt-2">
              Try adjusting your search or filters
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {assets.map(asset => (
              <div
                key={asset.id}
                className="bg-white dark:bg-gray-800 rounded-lg shadow hover:shadow-lg transition-shadow cursor-pointer"
                onClick={() => setSelectedAsset(asset)}
              >
                {/* Preview */}
                <div className="h-48 bg-gray-100 dark:bg-gray-700 rounded-t-lg flex items-center justify-center">
                  {asset.mimeType.startsWith('image/') ? (
                    <img
                      src={assetApi.getUrl(asset)}
                      alt={asset.originalName}
                      className="max-w-full max-h-full object-contain"
                    />
                  ) : (
                    getAssetIcon(asset)
                  )}
                </div>

                {/* Content */}
                <div className="p-4">
                  <h3 className="font-semibold text-gray-900 dark:text-gray-100 truncate">
                    {asset.originalName}
                  </h3>

                  {/* Author */}
                  {asset.author && (
                    <p className="text-sm text-gray-600 dark:text-gray-400 mt-1 flex items-center">
                      <UserIcon className="h-3 w-3 mr-1" />
                      {asset.author}
                    </p>
                  )}

                  {/* Tags */}
                  {asset.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1 mt-2">
                      {asset.tags.slice(0, 3).map(tag => (
                        <span
                          key={tag}
                          className="bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 text-xs px-2 py-1 rounded"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  )}

                  {/* Stats */}
                  <div className="flex items-center justify-between mt-3 text-sm">
                    <span className="text-gray-500 dark:text-gray-400">
                      {asset.downloads || 0} downloads
                    </span>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        cloneMutation.mutate(asset);
                      }}
                      className="text-indigo-600 hover:text-indigo-800 dark:text-indigo-400 dark:hover:text-indigo-300 flex items-center"
                    >
                      <DownloadIcon className="h-4 w-4 mr-1" />
                      Import
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Asset Detail Modal */}
      {selectedAsset && (
        <div
          className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50"
          onClick={() => setSelectedAsset(null)}
        >
          <div
            className="bg-white dark:bg-gray-800 rounded-lg max-w-4xl w-full m-4 max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="p-6 border-b border-gray-200 dark:border-gray-700">
              <div className="flex items-start justify-between">
                <div>
                  <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                    {selectedAsset.originalName}
                  </h2>
                  {selectedAsset.author && (
                    <p className="text-gray-600 dark:text-gray-400 mt-1">
                      by {selectedAsset.author}
                    </p>
                  )}
                </div>
                <button
                  onClick={() => setSelectedAsset(null)}
                  className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
                >
                  ×
                </button>
              </div>
            </div>

            {/* Modal Content */}
            <div className="p-6">
              {/* Preview */}
              <div className="mb-6">
                <div className="h-64 bg-gray-100 dark:bg-gray-700 rounded-lg flex items-center justify-center">
                  {selectedAsset.mimeType.startsWith('image/') ? (
                    <img
                      src={assetApi.getUrl(selectedAsset)}
                      alt={selectedAsset.originalName}
                      className="max-w-full max-h-full object-contain"
                    />
                  ) : (
                    getAssetIcon(selectedAsset)
                  )}
                </div>
              </div>

              {/* Details */}
              <div className="grid grid-cols-2 gap-4 mb-6">
                <div>
                  <h4 className="font-semibold text-gray-900 dark:text-gray-100 mb-2">Details</h4>
                  <dl className="space-y-1 text-sm">
                    <div className="flex justify-between">
                      <dt className="text-gray-600 dark:text-gray-400">Type:</dt>
                      <dd className="text-gray-900 dark:text-gray-100">{selectedAsset.mimeType}</dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-gray-600 dark:text-gray-400">Size:</dt>
                      <dd className="text-gray-900 dark:text-gray-100">
                        {(selectedAsset.size / 1024).toFixed(2)} KB
                      </dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-gray-600 dark:text-gray-400">Downloads:</dt>
                      <dd className="text-gray-900 dark:text-gray-100">{selectedAsset.downloads || 0}</dd>
                    </div>
                  </dl>
                </div>

                {/* Tags */}
                {selectedAsset.tags.length > 0 && (
                  <div>
                    <h4 className="font-semibold text-gray-900 dark:text-gray-100 mb-2">Tags</h4>
                    <div className="flex flex-wrap gap-2">
                      {selectedAsset.tags.map(tag => (
                        <span
                          key={tag}
                          className="bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 text-sm px-3 py-1 rounded-full"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Actions */}
              <div className="flex gap-3">
                <button
                  onClick={() => {
                    cloneMutation.mutate(selectedAsset);
                    setSelectedAsset(null);
                  }}
                  className="flex-1 bg-indigo-600 text-white py-2 px-4 rounded-lg hover:bg-indigo-700 flex items-center justify-center"
                >
                  <DownloadIcon className="h-5 w-5 mr-2" />
                  Import to My Assets
                </button>
                <button
                  onClick={() => {
                    navigator.clipboard.writeText(window.location.origin + '/assets/' + selectedAsset.id);
                    alert('Link copied to clipboard!');
                  }}
                  className="px-4 py-2 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700"
                >
                  <CopyIcon className="h-5 w-5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}