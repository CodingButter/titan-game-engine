import React, { useState } from 'react';
import { PlusIcon, CodeIcon, PlayIcon, SaveIcon, TrashIcon } from 'lucide-react';
import { MonacoEditor } from './MonacoEditor';
import { GameDocument, Script, ScriptId } from '@game-engine/shared';
import { v4 as uuidv4 } from 'uuid';

interface ScriptEditorProps {
  gameData: GameDocument;
  onUpdateGameData: (gameData: GameDocument) => void;
}

export function ScriptEditor({ gameData, onUpdateGameData }: ScriptEditorProps): React.JSX.Element {
  const [selectedScriptId, setSelectedScriptId] = useState<ScriptId | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);

  const scripts = Object.values(gameData.scripts);
  const selectedScript = selectedScriptId ? gameData.scripts[selectedScriptId] : null;

  const handleCreateScript = (name: string): void => {
    const scriptId = uuidv4();
    const newScript: Script = {
      id: scriptId,
      name,
      source: `import type { ScriptHooks, ScriptContext, TransformComponent } from 'game-engine';

export const script: ScriptHooks = {
  onInit(ctx: ScriptContext): void {
    // Called once when the script is initialized
    ctx.console.log('Script initialized for', ctx.entity.name);

    // Example: Get the transform component
    const transform = ctx.entity.getComponent<TransformComponent>('Transform');
    if (transform) {
      ctx.console.log('Position:', transform.position);
    }
  },

  onUpdate(ctx: ScriptContext): void {
    // Called every frame - type 'ctx.' to see all available properties and methods!
    // Try typing: ctx.input. or ctx.entity. or ctx.world. to explore the API

    // Example: Move right continuously
    const transform = ctx.entity.getComponent<TransformComponent>('Transform');
    if (transform) {
      // transform.position.x += 100 * ctx.deltaTime;
    }

    // Example: Check for input - try typing 'ctx.input.' to see all input methods
    if (ctx.input.isKeyPressed(ctx.input.Keys.SPACE)) {
      // Handle space key press
    }
  },

  onDestroy(ctx: ScriptContext): void {
    // Called when the entity is destroyed
    ctx.console.log('Script destroyed for', ctx.entity.name);
  }
};`,
      language: 'typescript'
    };

    const updatedGameData = {
      ...gameData,
      scripts: {
        ...gameData.scripts,
        [scriptId]: newScript
      }
    };

    onUpdateGameData(updatedGameData);
    setSelectedScriptId(scriptId);
    setShowCreateModal(false);
  };

  const handleUpdateScript = (updatedScript: Script): void => {
    const updatedGameData = {
      ...gameData,
      scripts: {
        ...gameData.scripts,
        [updatedScript.id]: updatedScript
      }
    };

    onUpdateGameData(updatedGameData);
  };

  const handleDeleteScript = (scriptId: ScriptId): void => {
    if (!window.confirm('Are you sure you want to delete this script?')) return;

    const { [scriptId]: deletedScript, ...remainingScripts } = gameData.scripts;

    const updatedGameData = {
      ...gameData,
      scripts: remainingScripts
    };

    onUpdateGameData(updatedGameData);

    if (selectedScriptId === scriptId) {
      setSelectedScriptId(null);
    }
  };

  const handleTestScript = (): void => {
    if (!selectedScript) return;

    // Basic syntax validation
    try {
      // This is a simple check - in a real implementation you'd want more sophisticated validation
      new Function(selectedScript.source);
      alert('Script syntax is valid!');
    } catch (error) {
      alert(`Script has syntax errors: ${(error as Error).message}`);
    }
  };

  return (
    <div className="h-full flex min-h-0">
      {/* Script List */}
      <div className="w-64 border-r border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 flex-shrink-0">
        <div className="p-4 border-b border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-medium text-gray-900 dark:text-gray-100">Scripts</h3>
            <button
              onClick={() => setShowCreateModal(true)}
              className="p-1 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
            >
              <PlusIcon className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="p-2">
          {scripts.length === 0 ? (
            <div className="text-center py-8">
              <CodeIcon className="h-8 w-8 text-gray-400 dark:text-gray-500 mx-auto mb-2" />
              <p className="text-sm text-gray-500 dark:text-gray-400">No scripts yet</p>
              <button
                onClick={() => setShowCreateModal(true)}
                className="mt-2 text-xs text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300"
              >
                Create your first script
              </button>
            </div>
          ) : (
            <div className="space-y-1">
              {scripts.map((script) => (
                <div
                  key={script.id}
                  className={`flex items-center justify-between p-2 rounded cursor-pointer group ${
                    selectedScriptId === script.id
                      ? 'bg-blue-100 dark:bg-blue-900 text-blue-900 dark:text-blue-100'
                      : 'hover:bg-gray-100 dark:hover:bg-gray-700'
                  }`}
                  onClick={() => setSelectedScriptId(script.id)}
                >
                  <span className="text-sm truncate dark:text-gray-200">{script.name}</span>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDeleteScript(script.id);
                    }}
                    className="p-1 text-red-400 hover:text-red-600 opacity-0 group-hover:opacity-100"
                  >
                    <TrashIcon className="h-3 w-3" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Script Editor */}
      <div className="flex-1 flex flex-col min-w-0">
        {selectedScript ? (
          <>
            {/* Toolbar */}
            <div className="p-4 border-b border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 flex-shrink-0">
              <div className="flex items-center justify-between">
                <div>
                  <input
                    type="text"
                    value={selectedScript.name}
                    onChange={(e) => handleUpdateScript({ ...selectedScript, name: e.target.value })}
                    className="text-lg font-medium border-none outline-none bg-transparent dark:text-gray-100"
                  />
                  <p className="text-sm text-gray-500 dark:text-gray-400">TypeScript Script</p>
                </div>
                <div className="flex space-x-2">
                  <button
                    onClick={handleTestScript}
                    className="btn-secondary"
                  >
                    <PlayIcon className="h-4 w-4 mr-2" />
                    Test
                  </button>
                </div>
              </div>
            </div>

            {/* Code Editor - Takes full remaining space */}
            <div className="flex-1 min-h-0 w-full">
              <div className="w-full h-full p-4">
                <div className="w-full h-full">
                  <MonacoEditor
                    value={selectedScript.source}
                    onChange={(source) => handleUpdateScript({ ...selectedScript, source })}
                    language="typescript"
                    theme="vs-dark"
                    height={window.innerHeight - 250}
                  />
                </div>
              </div>
            </div>

            {/* Documentation */}
            <div className="p-4 border-t border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 flex-shrink-0">
              <h4 className="text-sm font-medium text-gray-900 dark:text-gray-100 mb-2">Available APIs</h4>
              <div className="text-xs text-gray-600 dark:text-gray-400 space-y-1">
                <div><code>ctx.entity</code> - Access to the entity this script is attached to</div>
                <div><code>ctx.deltaTime</code> - Time since last frame (seconds)</div>
                <div><code>ctx.input.isKeyPressed(key)</code> - Check if a key is pressed</div>
                <div><code>ctx.world.findEntity(name)</code> - Find entity by name</div>
                <div><code>ctx.console.log()</code> - Console logging</div>
              </div>
            </div>
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center">
            <div className="text-center">
              <CodeIcon className="h-12 w-12 text-gray-400 dark:text-gray-500 mx-auto mb-4" />
              <p className="text-lg text-gray-600 dark:text-gray-400">Select a script to edit</p>
              <p className="text-sm text-gray-500 dark:text-gray-400">or create a new one to get started</p>
            </div>
          </div>
        )}
      </div>

      {/* Create Script Modal */}
      {showCreateModal && (
        <CreateScriptModal
          onClose={() => setShowCreateModal(false)}
          onCreate={handleCreateScript}
        />
      )}
    </div>
  );
}

interface CreateScriptModalProps {
  onClose: () => void;
  onCreate: (name: string) => void;
}

function CreateScriptModal({ onClose, onCreate }: CreateScriptModalProps): React.JSX.Element {
  const [name, setName] = useState('');

  const handleSubmit = (e: React.FormEvent): void => {
    e.preventDefault();
    if (name.trim()) {
      onCreate(name.trim());
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white dark:bg-gray-800 rounded-lg p-6 w-full max-w-md">
        <h2 className="text-xl font-bold text-gray-900 dark:text-gray-100 mb-4">Create New Script</h2>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="script-name" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
              Script Name
            </label>
            <input
              type="text"
              id="script-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1 block w-full px-3 py-2 rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-colors duration-150"
              placeholder="PlayerController"
              required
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
              className="btn-primary"
            >
              Create Script
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}