import React from 'react';
import { Link } from 'react-router-dom';
import { PlusIcon, GamepadIcon, ImageIcon } from 'lucide-react';

export function HomePage(): React.JSX.Element {
  return (
    <div className="px-4 py-6 sm:px-0">
      <div className="text-center">
        <h1 className="text-4xl font-bold text-gray-900 mb-4">
          Game Engine Studio
        </h1>
        <p className="text-xl text-gray-600 mb-8">
          Create, edit, and manage your games with our powerful data-driven engine
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mt-8">
        <Link
          to="/games"
          className="group relative bg-white p-6 rounded-lg shadow-sm border border-gray-200 hover:shadow-md transition-shadow"
        >
          <div className="flex items-center justify-center h-12 w-12 rounded-md bg-indigo-500 text-white mb-4">
            <GamepadIcon className="h-6 w-6" />
          </div>
          <h3 className="text-lg font-medium text-gray-900 mb-2">
            Manage Games
          </h3>
          <p className="text-gray-500">
            View, create, and edit your game projects. Each game is stored as a single JSON document.
          </p>
        </Link>

        <Link
          to="/assets"
          className="group relative bg-white p-6 rounded-lg shadow-sm border border-gray-200 hover:shadow-md transition-shadow"
        >
          <div className="flex items-center justify-center h-12 w-12 rounded-md bg-green-500 text-white mb-4">
            <ImageIcon className="h-6 w-6" />
          </div>
          <h3 className="text-lg font-medium text-gray-900 mb-2">
            Asset Library
          </h3>
          <p className="text-gray-500">
            Upload and manage sprites, audio, models, and other game assets.
          </p>
        </Link>

        <div className="group relative bg-white p-6 rounded-lg shadow-sm border border-gray-200 hover:shadow-md transition-shadow">
          <div className="flex items-center justify-center h-12 w-12 rounded-md bg-purple-500 text-white mb-4">
            <PlusIcon className="h-6 w-6" />
          </div>
          <h3 className="text-lg font-medium text-gray-900 mb-2">
            Create New Game
          </h3>
          <p className="text-gray-500">
            Start a new game project with our ECS-based engine and IMGUI editor.
          </p>
          <Link
            to="/games?new=true"
            className="absolute inset-0 rounded-lg"
            aria-label="Create new game"
          />
        </div>
      </div>

      <div className="mt-12 bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <h2 className="text-2xl font-bold text-gray-900 mb-4">
          Features
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              Data-Driven Design
            </h3>
            <p className="text-gray-600">
              Everything is configuration data. Games, entities, components, and systems
              are all defined through JSON schemas and validated with Zod.
            </p>
          </div>
          <div>
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              Custom ECS Architecture
            </h3>
            <p className="text-gray-600">
              High-performance Entity-Component-System with archetype storage,
              optimized for cache locality and predictable iteration.
            </p>
          </div>
          <div>
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              In-Editor Scripting
            </h3>
            <p className="text-gray-600">
              Write TypeScript/JavaScript directly in the browser with Monaco editor.
              Scripts run in sandboxed environments with capability-based security.
            </p>
          </div>
          <div>
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              Single JSON Save
            </h3>
            <p className="text-gray-600">
              Complete project state persists to and from one canonical JSON file,
              making version control and sharing simple.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}