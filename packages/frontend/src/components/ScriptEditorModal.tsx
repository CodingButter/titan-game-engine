import React, { useState, useEffect } from 'react';
import { XIcon, SaveIcon, CopyIcon, FileIcon } from 'lucide-react';
import { MonacoEditor } from './MonacoEditor';
import { Script } from '@game-engine/shared';

interface ScriptEditorModalProps {
  script: Script | null;
  isOpen: boolean;
  onClose: () => void;
  onSave: (script: Script) => void;
  onSaveAs?: (script: Script) => void;
  onClone?: (script: Script) => void;
}

export function ScriptEditorModal({
  script,
  isOpen,
  onClose,
  onSave,
  onSaveAs,
  onClone
}: ScriptEditorModalProps): React.JSX.Element | null {
  const [editedScript, setEditedScript] = useState<Script | null>(null);
  const [showSaveAsDialog, setShowSaveAsDialog] = useState(false);
  const [newScriptName, setNewScriptName] = useState('');

  useEffect(() => {
    if (script) {
      setEditedScript({ ...script });
      setNewScriptName(script.name + ' (Copy)');
    }
  }, [script]);

  if (!isOpen || !editedScript) return null;

  const handleSave = () => {
    if (editedScript) {
      onSave(editedScript);
      onClose();
    }
  };

  const handleSaveAs = () => {
    if (editedScript && newScriptName) {
      const newScript: Script = {
        ...editedScript,
        id: crypto.randomUUID(),
        name: newScriptName
      };
      onSaveAs?.(newScript);
      setShowSaveAsDialog(false);
      onClose();
    }
  };

  const handleClone = () => {
    if (editedScript) {
      const clonedScript: Script = {
        ...editedScript,
        id: crypto.randomUUID(),
        name: editedScript.name + ' (Clone)'
      };
      onClone?.(clonedScript);
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white dark:bg-gray-800 rounded-lg w-full max-w-6xl h-5/6 flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-gray-200 dark:border-gray-700">
          <div className="flex items-center space-x-3">
            <FileIcon className="h-5 w-5 text-purple-500" />
            <div>
              <input
                type="text"
                value={editedScript.name}
                onChange={(e) => setEditedScript({ ...editedScript, name: e.target.value })}
                className="text-lg font-semibold bg-transparent border-b border-transparent hover:border-gray-300 dark:hover:border-gray-600 focus:border-indigo-500 dark:focus:border-indigo-400 outline-none text-gray-900 dark:text-gray-100"
              />
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                Script ID: {editedScript.id}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 hover:bg-gray-100 dark:hover:bg-gray-700 rounded"
          >
            <XIcon className="h-5 w-5 text-gray-500 dark:text-gray-400" />
          </button>
        </div>

        {/* Language selector */}
        <div className="px-4 py-2 border-b border-gray-200 dark:border-gray-700">
          <select
            value={editedScript.language}
            onChange={(e) => setEditedScript({ ...editedScript, language: e.target.value as 'javascript' | 'typescript' })}
            className="text-sm border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 rounded px-2 py-1"
          >
            <option value="typescript">TypeScript</option>
            <option value="javascript">JavaScript</option>
          </select>
        </div>

        {/* Editor */}
        <div className="flex-1 overflow-hidden">
          <MonacoEditor
            value={editedScript.source}
            onChange={(value) => setEditedScript({ ...editedScript, source: value })}
            language={editedScript.language}
            height={undefined}
          />
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between p-4 border-t border-gray-200 dark:border-gray-700">
          <div className="flex space-x-2">
            <button
              onClick={handleClone}
              className="px-3 py-1.5 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded flex items-center"
            >
              <CopyIcon className="h-4 w-4 mr-1" />
              Clone
            </button>
            <button
              onClick={() => setShowSaveAsDialog(true)}
              className="px-3 py-1.5 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded"
            >
              Save As...
            </button>
          </div>
          <div className="flex space-x-2">
            <button
              onClick={onClose}
              className="px-4 py-1.5 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded"
            >
              Cancel
            </button>
            <button
              onClick={handleSave}
              className="px-4 py-1.5 text-sm bg-indigo-500 text-white rounded hover:bg-indigo-600 flex items-center"
            >
              <SaveIcon className="h-4 w-4 mr-1" />
              Save
            </button>
          </div>
        </div>
      </div>

      {/* Save As Dialog */}
      {showSaveAsDialog && (
        <div className="absolute inset-0 bg-black bg-opacity-50 flex items-center justify-center">
          <div className="bg-white dark:bg-gray-800 rounded-lg p-6 w-96">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">
              Save Script As
            </h3>
            <input
              type="text"
              value={newScriptName}
              onChange={(e) => setNewScriptName(e.target.value)}
              placeholder="Enter new script name"
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 rounded"
              autoFocus
            />
            <div className="flex justify-end space-x-2 mt-4">
              <button
                onClick={() => setShowSaveAsDialog(false)}
                className="px-4 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded"
              >
                Cancel
              </button>
              <button
                onClick={handleSaveAs}
                disabled={!newScriptName}
                className="px-4 py-2 text-sm bg-indigo-500 text-white rounded hover:bg-indigo-600 disabled:opacity-50"
              >
                Save
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}