import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { PlusIcon, EditIcon, TrashIcon, PlayIcon } from 'lucide-react';
import { gameApi } from '../utils/api';
import { GameDocument, ProjectSettings } from '@game-engine/shared';
import { v4 as uuidv4 } from 'uuid';

interface CreateGameModalProps {
  isOpen: boolean;
  onClose: () => void;
}

function CreateGameModal({ isOpen, onClose }: CreateGameModalProps): React.JSX.Element | null {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [author, setAuthor] = useState('');
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  const createMutation = useMutation({
    mutationFn: async (data: { name: string; description: string; author: string }) => {
      const defaultScene = uuidv4();
      const gameDocument: GameDocument = {
        version: '1.0.0',
        project: {
          name: data.name,
          description: data.description,
          author: data.author,
          version: '1.0.0',
          resolution: { width: 1920, height: 1080 },
          physics: {
            enabled: true,
            gravity: { x: 0, y: -9.81 },
            timeStep: 1/60
          }
        },
        entities: {},
        scenes: {
          [defaultScene]: {
            id: defaultScene,
            name: 'Main Scene',
            entities: [],
            systems: []
          }
        },
        scripts: {},
        assets: {},
        activeScene: defaultScene
      };

      return gameApi.create({
        name: data.name,
        description: data.description,
        author: data.author,
        gameData: gameDocument,
        isPublic: false
      });
    },
    onSuccess: (game) => {
      queryClient.invalidateQueries({ queryKey: ['games'] });
      onClose();
      navigate(`/games/${game.id}/edit`);
    }
  });

  const handleSubmit = (e: React.FormEvent): void => {
    e.preventDefault();
    if (name.trim()) {
      createMutation.mutate({ name: name.trim(), description, author });
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white dark:bg-gray-800 rounded-lg p-6 w-full max-w-md">
        <h2 className="text-xl font-bold text-gray-900 dark:text-gray-100 mb-4">Create New Game</h2>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="name" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
              Game Name *
            </label>
            <input
              type="text"
              id="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1 block w-full px-3 py-2 rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-colors duration-150"
              required
            />
          </div>
          <div>
            <label htmlFor="description" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
              Description
            </label>
            <textarea
              id="description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              className="mt-1 block w-full px-3 py-2 rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-colors duration-150"
            />
          </div>
          <div>
            <label htmlFor="author" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
              Author
            </label>
            <input
              type="text"
              id="author"
              value={author}
              onChange={(e) => setAuthor(e.target.value)}
              className="mt-1 block w-full px-3 py-2 rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-colors duration-150"
            />
          </div>
          <div className="flex justify-end space-x-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="btn-secondary"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={createMutation.isPending}
              className="btn-primary"
            >
              {createMutation.isPending ? 'Creating...' : 'Create Game'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function GameListPage(): React.JSX.Element {
  const [searchParams] = useSearchParams();
  const [showCreateModal, setShowCreateModal] = useState(searchParams.get('new') === 'true');
  const queryClient = useQueryClient();

  const { data: games = [], isLoading, error } = useQuery({
    queryKey: ['games'],
    queryFn: gameApi.list
  });

  const deleteMutation = useMutation({
    mutationFn: gameApi.delete,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['games'] });
    }
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-lg text-gray-600">Loading games...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center text-red-600">
        Error loading games. Please try again.
      </div>
    );
  }

  return (
    <div className="px-4 py-6 sm:px-0">
      <div className="sm:flex sm:items-center">
        <div className="sm:flex-auto">
          <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">Games</h1>
          <p className="mt-2 text-sm text-gray-700 dark:text-gray-300">
            Manage your game projects. Each game is stored as a single JSON document.
          </p>
        </div>
        <div className="mt-4 sm:mt-0 sm:ml-16 sm:flex-none">
          <button
            onClick={() => setShowCreateModal(true)}
            className="btn-primary"
          >
            <PlusIcon className="h-4 w-4 mr-2" />
            New Game
          </button>
        </div>
      </div>

      {games.length === 0 ? (
        <div className="text-center py-12">
          <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-2">No games yet</h3>
          <p className="text-gray-500 dark:text-gray-400 mb-4">Get started by creating your first game project.</p>
          <button
            onClick={() => setShowCreateModal(true)}
            className="btn-primary"
          >
            <PlusIcon className="h-4 w-4 mr-2" />
            Create Your First Game
          </button>
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {games.map((game) => (
            <div key={game.id} className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
              <div className="flex items-start justify-between">
                <div className="flex-1 min-w-0">
                  <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 truncate">
                    {game.name}
                  </h3>
                  {game.description && (
                    <p className="mt-1 text-sm text-gray-500 dark:text-gray-400 line-clamp-2">
                      {game.description}
                    </p>
                  )}
                  <div className="mt-2 flex items-center text-xs text-gray-500 dark:text-gray-400 space-x-4">
                    <span>v{game.version}</span>
                    {game.author && <span>by {game.author}</span>}
                    <span>{new Date(game.updatedAt).toLocaleDateString()}</span>
                  </div>
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between">
                <div className="flex space-x-2">
                  <Link
                    to={`/games/${game.id}/edit`}
                    className="inline-flex items-center px-3 py-1.5 border border-gray-300 dark:border-gray-600 text-xs font-medium rounded text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-700 hover:bg-gray-50 dark:hover:bg-gray-600"
                  >
                    <EditIcon className="h-3 w-3 mr-1" />
                    Edit
                  </Link>
                  <button
                    onClick={() => {
                      // TODO: Implement play mode
                      console.log('Play game:', game.id);
                    }}
                    className="inline-flex items-center px-3 py-1.5 border border-transparent text-xs font-medium rounded text-white bg-green-600 hover:bg-green-700"
                  >
                    <PlayIcon className="h-3 w-3 mr-1" />
                    Play
                  </button>
                </div>
                <button
                  onClick={() => {
                    if (window.confirm(`Are you sure you want to delete "${game.name}"?`)) {
                      deleteMutation.mutate(game.id);
                    }
                  }}
                  className="inline-flex items-center px-2 py-1 text-xs text-red-600 hover:text-red-900"
                >
                  <TrashIcon className="h-3 w-3" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <CreateGameModal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
      />
    </div>
  );
}