import React, { useState, useCallback } from 'react';
import { useParams } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Panel, PanelGroup, PanelResizeHandle } from 'react-resizable-panels';
import {
  SaveIcon,
  PlayIcon,
  PlusIcon,
  FolderIcon,
  ComponentIcon,
  CodeIcon,
  SettingsIcon,
  EyeIcon,
  ChevronDownIcon,
  ChevronRightIcon
} from 'lucide-react';
import { ScriptEditor } from '../components/ScriptEditor';
import { ScriptEditorModal } from '../components/ScriptEditorModal';
import { SpriteSheetEditor } from '../components/SpriteSheetEditor';
import { AssetPanel } from '../components/AssetPanel';
import { gameApi } from '../utils/api';
import {
  GameDocument,
  Entity,
  Component,
  Scene,
  EntityId,
  SceneId,
  TransformComponent,
  SpriteComponent,
  AnimationComponent,
  Script
} from '@game-engine/shared';
import { v4 as uuidv4 } from 'uuid';

interface EditorPanelProps {
  title: string;
  children: React.ReactNode;
  className?: string;
}

function EditorPanel({ title, children, className = '' }: EditorPanelProps): React.JSX.Element {
  return (
    <div className={`bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg ${className}`}>
      <div className="border-b border-gray-200 dark:border-gray-700 px-4 py-2">
        <h3 className="text-sm font-medium text-gray-900 dark:text-gray-100">{title}</h3>
      </div>
      <div className="p-4">
        {children}
      </div>
    </div>
  );
}

interface HierarchyPanelProps {
  gameData: GameDocument;
  selectedEntity: EntityId | null;
  onSelectEntity: (entityId: EntityId | null) => void;
  onCreateEntity: () => void;
  onDeleteEntity: (entityId: EntityId) => void;
}

function HierarchyPanel({
  gameData,
  selectedEntity,
  onSelectEntity,
  onCreateEntity,
  onDeleteEntity
}: HierarchyPanelProps): React.JSX.Element {
  const activeScene = gameData.activeScene ? gameData.scenes[gameData.activeScene] : null;
  const entities = activeScene ? activeScene.entities.map(id => gameData.entities[id]).filter(Boolean) : [];

  return (
    <EditorPanel title="Hierarchy">
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium text-gray-700">
            Scene: {activeScene?.name || 'None'}
          </span>
          <button
            onClick={onCreateEntity}
            className="p-1 text-gray-400 hover:text-gray-600"
          >
            <PlusIcon className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-1">
          {entities.map((entity) => (
            <div
              key={entity.id}
              className={`flex items-center justify-between p-2 rounded cursor-pointer ${
                selectedEntity === entity.id
                  ? 'bg-indigo-100 text-indigo-900'
                  : 'hover:bg-gray-100'
              }`}
              onClick={() => onSelectEntity(entity.id)}
            >
              <span className="text-sm">{entity.name}</span>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  if (window.confirm(`Delete entity "${entity.name}"?`)) {
                    onDeleteEntity(entity.id);
                  }
                }}
                className="p-1 text-red-400 hover:text-red-600 opacity-0 group-hover:opacity-100"
              >
                ×
              </button>
            </div>
          ))}

          {entities.length === 0 && (
            <div className="text-sm text-gray-500 text-center py-4">
              No entities in scene
            </div>
          )}
        </div>
      </div>
    </EditorPanel>
  );
}

interface InspectorPanelProps {
  entity: Entity | null;
  gameData: GameDocument | null;
  onUpdateEntity: (entity: Entity) => void;
  onAddComponent: (type: Component['type']) => void;
  onRemoveComponent: (componentIndex: number) => void;
}

function InspectorPanel({
  entity,
  gameData,
  onUpdateEntity,
  onAddComponent,
  onRemoveComponent
}: InspectorPanelProps): React.JSX.Element {
  const [collapsedComponents, setCollapsedComponents] = useState<Set<number>>(new Set());

  if (!entity) {
    return (
      <EditorPanel title="Inspector">
        <div className="text-sm text-gray-500 text-center py-8">
          Select an entity to edit its properties
        </div>
      </EditorPanel>
    );
  }

  const toggleComponentCollapse = (index: number) => {
    const newCollapsed = new Set(collapsedComponents);
    if (newCollapsed.has(index)) {
      newCollapsed.delete(index);
    } else {
      newCollapsed.add(index);
    }
    setCollapsedComponents(newCollapsed);
  };

  const updateComponentProperty = (componentIndex: number, property: string, value: any) => {
    const updatedEntity = { ...entity };
    updatedEntity.components = [...entity.components];
    updatedEntity.components[componentIndex] = {
      ...updatedEntity.components[componentIndex],
      [property]: value
    };
    onUpdateEntity(updatedEntity);
  };

  return (
    <EditorPanel title="Inspector">
      <div className="space-y-4">
        {/* Entity Properties */}
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
            Entity Name
          </label>
          <input
            type="text"
            value={entity.name}
            onChange={(e) => onUpdateEntity({ ...entity, name: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 rounded-md text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-colors duration-150"
          />
        </div>

        <div className="flex items-center">
          <input
            type="checkbox"
            id="entity-enabled"
            checked={entity.enabled}
            onChange={(e) => onUpdateEntity({ ...entity, enabled: e.target.checked })}
            className="mr-2"
          />
          <label htmlFor="entity-enabled" className="text-sm text-gray-700 dark:text-gray-300">
            Enabled
          </label>
        </div>

        {/* Components */}
        <div>
          <div className="mb-2">
            <h4 className="text-sm font-medium text-gray-900 dark:text-gray-100 mb-2">Components</h4>
            <select
              onChange={(e) => {
                if (e.target.value) {
                  onAddComponent(e.target.value as Component['type']);
                  e.target.value = '';
                }
              }}
              className="w-full text-xs border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 rounded px-2 py-1"
            >
              <option value="">Add Component</option>
              <option value="Transform">Transform</option>
              <option value="Sprite">Sprite</option>
              <option value="Script">Script</option>
              <option value="Animation">Animation</option>
              <option value="PhysicsBody">Physics Body</option>
            </select>
          </div>

          <div className="space-y-3">
            {entity.components.map((component, index) => {
              const isCollapsed = collapsedComponents.has(index);

              return (
                <div key={index} className="border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-700 rounded overflow-hidden">
                  <div
                    className="flex items-center justify-between p-3 cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-600"
                    onClick={() => toggleComponentCollapse(index)}
                  >
                    <div className="flex items-center space-x-2">
                      {isCollapsed ? (
                        <ChevronRightIcon className="h-4 w-4 text-gray-500 dark:text-gray-400" />
                      ) : (
                        <ChevronDownIcon className="h-4 w-4 text-gray-500 dark:text-gray-400" />
                      )}
                      <span className="text-sm font-medium text-gray-900 dark:text-gray-100">{component.type}</span>
                    </div>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onRemoveComponent(index);
                      }}
                      className="text-xs text-red-600 hover:text-red-800 dark:text-red-400 dark:hover:text-red-300"
                    >
                      Remove
                    </button>
                  </div>

                  {/* Component-specific properties */}
                  {!isCollapsed && (
                    <div className="px-3 pb-3 border-t border-gray-200 dark:border-gray-600 mt-2">
                      {component.type === 'Transform' && (
                        <div className="space-y-2">
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-xs text-gray-600 dark:text-gray-300">Position X</label>
                        <input
                          type="number"
                          value={(component as TransformComponent).position.x}
                          onChange={(e) => updateComponentProperty(index, 'position', {
                            ...(component as TransformComponent).position,
                            x: parseFloat(e.target.value) || 0
                          })}
                          className="w-full px-2.5 py-1.5 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 rounded-md text-xs shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-colors duration-150"
                        />
                      </div>
                      <div>
                        <label className="block text-xs text-gray-600 dark:text-gray-300">Position Y</label>
                        <input
                          type="number"
                          value={(component as TransformComponent).position.y}
                          onChange={(e) => updateComponentProperty(index, 'position', {
                            ...(component as TransformComponent).position,
                            y: parseFloat(e.target.value) || 0
                          })}
                          className="w-full px-2.5 py-1.5 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 rounded-md text-xs shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-colors duration-150"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs text-gray-600 dark:text-gray-300">Rotation</label>
                      <input
                        type="number"
                        value={(component as TransformComponent).rotation}
                        onChange={(e) => updateComponentProperty(index, 'rotation', parseFloat(e.target.value) || 0)}
                        className="w-full px-2.5 py-1.5 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 rounded-md text-xs shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-colors duration-150"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-xs text-gray-600 dark:text-gray-300">Scale X</label>
                        <input
                          type="number"
                          value={(component as TransformComponent).scale.x}
                          onChange={(e) => updateComponentProperty(index, 'scale', {
                            ...(component as TransformComponent).scale,
                            x: parseFloat(e.target.value) || 1
                          })}
                          className="w-full px-2.5 py-1.5 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 rounded-md text-xs shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-colors duration-150"
                        />
                      </div>
                      <div>
                        <label className="block text-xs text-gray-600 dark:text-gray-300">Scale Y</label>
                        <input
                          type="number"
                          value={(component as TransformComponent).scale.y}
                          onChange={(e) => updateComponentProperty(index, 'scale', {
                            ...(component as TransformComponent).scale,
                            y: parseFloat(e.target.value) || 1
                          })}
                          className="w-full px-2.5 py-1.5 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 rounded-md text-xs shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-colors duration-150"
                        />
                      </div>
                    </div>
                        </div>
                      )}

                      {component.type === 'Sprite' && (
                        <div className="space-y-2">
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-xs text-gray-600 dark:text-gray-300">Width</label>
                        <input
                          type="number"
                          value={(component as SpriteComponent).size.width}
                          onChange={(e) => updateComponentProperty(index, 'size', {
                            ...(component as SpriteComponent).size,
                            width: parseFloat(e.target.value) || 64
                          })}
                          className="w-full px-2.5 py-1.5 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 rounded-md text-xs shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-colors duration-150"
                        />
                      </div>
                      <div>
                        <label className="block text-xs text-gray-600 dark:text-gray-300">Height</label>
                        <input
                          type="number"
                          value={(component as SpriteComponent).size.height}
                          onChange={(e) => updateComponentProperty(index, 'size', {
                            ...(component as SpriteComponent).size,
                            height: parseFloat(e.target.value) || 64
                          })}
                          className="w-full px-2.5 py-1.5 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 rounded-md text-xs shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-colors duration-150"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs text-gray-600 dark:text-gray-300">Color</label>
                      <div className="grid grid-cols-4 gap-1">
                        {['r', 'g', 'b', 'a'].map((channel) => (
                          <input
                            key={channel}
                            type="number"
                            min="0"
                            max="1"
                            step="0.1"
                            value={(component as SpriteComponent).color[channel as keyof typeof component.color]}
                            onChange={(e) => updateComponentProperty(index, 'color', {
                              ...(component as SpriteComponent).color,
                              [channel]: parseFloat(e.target.value) || 0
                            })}
                            className="w-full px-2 py-1.5 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 rounded-md text-xs shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-colors duration-150"
                            placeholder={channel.toUpperCase()}
                          />
                        ))}
                      </div>
                    </div>
                        </div>
                      )}

                      {component.type === 'Script' && (
                        <div className="space-y-2">
                    <div>
                      <label className="block text-xs text-gray-600 dark:text-gray-300 mb-1">Script</label>
                      <div
                        className="w-full px-2 py-2 border-2 border-dashed border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-700 rounded text-xs"
                        onDragOver={(e) => {
                          e.preventDefault();
                          e.currentTarget.classList.add('border-indigo-500', 'bg-indigo-50', 'dark:bg-indigo-900');
                        }}
                        onDragLeave={(e) => {
                          e.currentTarget.classList.remove('border-indigo-500', 'bg-indigo-50', 'dark:bg-indigo-900');
                        }}
                        onDrop={(e) => {
                          e.preventDefault();
                          e.currentTarget.classList.remove('border-indigo-500', 'bg-indigo-50', 'dark:bg-indigo-900');

                          const data = e.dataTransfer.getData('application/json');
                          if (data) {
                            const dropped = JSON.parse(data);
                            if (dropped.type === 'script') {
                              updateComponentProperty(index, 'scriptId', dropped.id);
                            }
                          }
                        }}
                      >
                        {(component as any).scriptId ? (
                          <div className="flex items-center justify-between">
                            <span className="text-gray-700 dark:text-gray-200">
                              {entity && gameData && gameData.scripts[(component as any).scriptId]?.name || (component as any).scriptId}
                            </span>
                            <div className="flex space-x-2">
                              <button
                                onClick={() => {
                                  const scriptId = (component as any).scriptId;
                                  if (scriptId && gameData.scripts[scriptId]) {
                                    setEditingScript(gameData.scripts[scriptId]);
                                    setIsScriptEditorOpen(true);
                                  }
                                }}
                                className="text-blue-500 hover:text-blue-700 text-xs"
                              >
                                Edit
                              </button>
                              <button
                                onClick={() => updateComponentProperty(index, 'scriptId', '')}
                                className="text-red-500 hover:text-red-700 text-xs"
                              >
                                Clear
                              </button>
                            </div>
                          </div>
                        ) : (
                          <div className="text-gray-500 dark:text-gray-400 text-center py-1">
                            Drag a script here or click to select
                          </div>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center">
                      <input
                        type="checkbox"
                        id={`script-enabled-${index}`}
                        checked={(component as any).enabled}
                        onChange={(e) => updateComponentProperty(index, 'enabled', e.target.checked)}
                        className="mr-2"
                      />
                      <label htmlFor={`script-enabled-${index}`} className="text-xs text-gray-700 dark:text-gray-300">
                        Enabled
                      </label>
                    </div>
                        </div>
                      )}

                      {component.type === 'Animation' && (
                        <div className="space-y-2">
                    <div>
                      <label className="block text-xs text-gray-600 dark:text-gray-300 mb-1">Sprite Sheet</label>
                      <div
                        className="w-full px-2 py-2 border-2 border-dashed border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-700 rounded text-xs"
                        onDragOver={(e) => {
                          e.preventDefault();
                          e.currentTarget.classList.add('border-indigo-500', 'bg-indigo-50', 'dark:bg-indigo-900');
                        }}
                        onDragLeave={(e) => {
                          e.currentTarget.classList.remove('border-indigo-500', 'bg-indigo-50', 'dark:bg-indigo-900');
                        }}
                        onDrop={(e) => {
                          e.preventDefault();
                          e.currentTarget.classList.remove('border-indigo-500', 'bg-indigo-50', 'dark:bg-indigo-900');

                          const data = e.dataTransfer.getData('application/json');
                          if (data) {
                            const dropped = JSON.parse(data);
                            // Accept image assets as sprite sheets
                            if (dropped.mimeType && dropped.mimeType.startsWith('image/')) {
                              updateComponentProperty(index, 'spriteSheet', dropped.id);
                            }
                          }
                        }}
                      >
                        {(component as AnimationComponent).spriteSheet ? (
                          <div className="flex items-center justify-between">
                            <span className="text-gray-700 dark:text-gray-200">
                              Sprite Sheet: {(component as AnimationComponent).spriteSheet}
                            </span>
                            <button
                              onClick={() => updateComponentProperty(index, 'spriteSheet', undefined)}
                              className="text-red-500 hover:text-red-700 text-xs"
                            >
                              Clear
                            </button>
                          </div>
                        ) : (
                          <div className="text-gray-500 dark:text-gray-400 text-center py-1">
                            Drag an image asset here for sprite sheet
                          </div>
                        )}
                      </div>
                    </div>

                    {(component as AnimationComponent).spriteSheet && (
                      <>
                        <div>
                          <label className="block text-xs text-gray-600 dark:text-gray-300 mb-1">Sequences</label>
                          <div className="space-y-1">
                            {Object.keys((component as AnimationComponent).sequences).length === 0 ? (
                              <div className="text-xs text-gray-500 dark:text-gray-400">No animation sequences defined</div>
                            ) : (
                              Object.entries((component as AnimationComponent).sequences).map(([seqName, seq]) => (
                                <div key={seqName} className="flex items-center justify-between text-xs bg-gray-100 dark:bg-gray-600 rounded px-2 py-1">
                                  <span className="text-gray-700 dark:text-gray-200">{seqName} ({seq.frames.length} frames)</span>
                                  <button
                                    onClick={() => updateComponentProperty(index, 'currentSequence', seqName)}
                                    className={`px-2 py-0.5 rounded ${
                                      (component as AnimationComponent).currentSequence === seqName
                                        ? 'bg-indigo-500 text-white'
                                        : 'bg-gray-300 dark:bg-gray-500 text-gray-700 dark:text-gray-200'
                                    }`}
                                  >
                                    Select
                                  </button>
                                </div>
                              ))
                            )}
                          </div>
                          <button
                            onClick={() => {
                              const spriteSheet = (component as any).spriteSheet;
                              if (spriteSheet) {
                                setEditingAnimationAsset(spriteSheet);
                                setEditingComponentIndex(index);
                                setIsAnimationEditorOpen(true);
                              }
                            }}
                            className="mt-2 w-full px-2 py-1 bg-indigo-500 text-white rounded text-xs hover:bg-indigo-600"
                          >
                            Edit Sprite Sheet
                          </button>
                        </div>

                        <div className="flex items-center justify-between">
                          <div className="flex items-center">
                            <input
                              type="checkbox"
                              id={`animation-playing-${index}`}
                              checked={(component as AnimationComponent).playing}
                              onChange={(e) => updateComponentProperty(index, 'playing', e.target.checked)}
                              className="mr-2"
                            />
                            <label htmlFor={`animation-playing-${index}`} className="text-xs text-gray-700 dark:text-gray-300">
                              Playing
                            </label>
                          </div>
                          <div className="text-xs text-gray-600 dark:text-gray-400">
                            Frame: {(component as AnimationComponent).frameIndex + 1}
                          </div>
                        </div>
                      </>
                    )}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </EditorPanel>
  );
}

export function GameEditorPage(): React.JSX.Element {
  const { id } = useParams<{ id: string }>();
  const [selectedEntity, setSelectedEntity] = useState<EntityId | null>(null);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [activeTab, setActiveTab] = useState<'scene' | 'scripts'>('scene');
  const [isScriptEditorOpen, setIsScriptEditorOpen] = useState(false);
  const [editingScript, setEditingScript] = useState<Script | null>(null);
  const [isAnimationEditorOpen, setIsAnimationEditorOpen] = useState(false);
  const [editingAnimationAsset, setEditingAnimationAsset] = useState<string | null>(null);
  const [editingComponentIndex, setEditingComponentIndex] = useState<number | null>(null);
  const queryClient = useQueryClient();

  const { data: gameWithData, isLoading, error } = useQuery({
    queryKey: ['games', id],
    queryFn: () => gameApi.get(id!),
    enabled: !!id
  });

  const [gameData, setGameData] = useState<GameDocument | null>(null);

  React.useEffect(() => {
    if (gameWithData) {
      setGameData(gameWithData.gameData);
    }
  }, [gameWithData]);

  const saveMutation = useMutation({
    mutationFn: async () => {
      if (!gameData || !id) throw new Error('No game data to save');
      await gameApi.update(id, { gameData });
    },
    onSuccess: () => {
      setHasUnsavedChanges(false);
      queryClient.invalidateQueries({ queryKey: ['games', id] });
    }
  });

  const updateGameData = useCallback((newGameData: GameDocument) => {
    setGameData(newGameData);
    setHasUnsavedChanges(true);
  }, []);

  const handleCreateEntity = useCallback(() => {
    if (!gameData || !gameData.activeScene) return;

    const entityId = uuidv4();
    const newEntity: Entity = {
      id: entityId,
      name: `Entity ${Object.keys(gameData.entities).length + 1}`,
      enabled: true,
      components: [
        {
          type: 'Transform',
          position: { x: 0, y: 0 },
          rotation: 0,
          scale: { x: 1, y: 1 }
        }
      ],
      children: [],
      parent: undefined
    };

    const updatedGameData = {
      ...gameData,
      entities: {
        ...gameData.entities,
        [entityId]: newEntity
      },
      scenes: {
        ...gameData.scenes,
        [gameData.activeScene]: {
          ...gameData.scenes[gameData.activeScene],
          entities: [...gameData.scenes[gameData.activeScene].entities, entityId]
        }
      }
    };

    updateGameData(updatedGameData);
    setSelectedEntity(entityId);
  }, [gameData, updateGameData]);

  const handleDeleteEntity = useCallback((entityId: EntityId) => {
    if (!gameData || !gameData.activeScene) return;

    const { [entityId]: deletedEntity, ...remainingEntities } = gameData.entities;

    const updatedGameData = {
      ...gameData,
      entities: remainingEntities,
      scenes: {
        ...gameData.scenes,
        [gameData.activeScene]: {
          ...gameData.scenes[gameData.activeScene],
          entities: gameData.scenes[gameData.activeScene].entities.filter(id => id !== entityId)
        }
      }
    };

    updateGameData(updatedGameData);
    if (selectedEntity === entityId) {
      setSelectedEntity(null);
    }
  }, [gameData, selectedEntity, updateGameData]);

  const handleUpdateEntity = useCallback((updatedEntity: Entity) => {
    if (!gameData) return;

    const updatedGameData = {
      ...gameData,
      entities: {
        ...gameData.entities,
        [updatedEntity.id]: updatedEntity
      }
    };

    updateGameData(updatedGameData);
  }, [gameData, updateGameData]);

  const handleAddComponent = useCallback((type: Component['type']) => {
    if (!selectedEntity || !gameData) return;

    const entity = gameData.entities[selectedEntity];
    if (!entity) return;

    let newComponent: Component;
    switch (type) {
      case 'Transform':
        newComponent = { type: 'Transform', position: { x: 0, y: 0 }, rotation: 0, scale: { x: 1, y: 1 } };
        break;
      case 'Sprite':
        newComponent = { type: 'Sprite', color: { r: 1, g: 1, b: 1, a: 1 }, size: { width: 64, height: 64 } };
        break;
      case 'Script':
        newComponent = { type: 'Script', scriptId: '', enabled: true };
        break;
      case 'Animation':
        newComponent = { type: 'Animation', spriteSheet: undefined, sequences: {}, currentSequence: undefined, playing: false, frameIndex: 0 };
        break;
      case 'PhysicsBody':
        newComponent = { type: 'PhysicsBody', bodyType: 'dynamic', mass: 1, friction: 0.5, restitution: 0.3 };
        break;
      default:
        return;
    }

    const updatedEntity = {
      ...entity,
      components: [...entity.components, newComponent]
    };

    handleUpdateEntity(updatedEntity);
  }, [selectedEntity, gameData, handleUpdateEntity]);

  const handleRemoveComponent = useCallback((componentIndex: number) => {
    if (!selectedEntity || !gameData) return;

    const entity = gameData.entities[selectedEntity];
    if (!entity) return;

    const updatedEntity = {
      ...entity,
      components: entity.components.filter((_, index) => index !== componentIndex)
    };

    handleUpdateEntity(updatedEntity);
  }, [selectedEntity, gameData, handleUpdateEntity]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="text-lg text-gray-600">Loading game editor...</div>
      </div>
    );
  }

  if (error || !gameWithData || !gameData) {
    return (
      <div className="text-center text-red-600 p-8">
        Error loading game. Please try again.
      </div>
    );
  }

  const selectedEntityData = selectedEntity ? gameData.entities[selectedEntity] : null;

  return (
    <div className="h-screen flex flex-col bg-gray-100 dark:bg-gray-900">
      {/* Toolbar */}
      <div className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 px-4 py-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <h1 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
              {gameWithData.name}
            </h1>
            {hasUnsavedChanges && (
              <span className="text-sm text-orange-600 dark:text-orange-400">• Unsaved changes</span>
            )}
          </div>
          <div className="flex items-center space-x-2">
            <button
              onClick={() => saveMutation.mutate()}
              disabled={!hasUnsavedChanges || saveMutation.isPending}
              className="btn-primary disabled:opacity-50"
            >
              <SaveIcon className="h-4 w-4 mr-2" />
              {saveMutation.isPending ? 'Saving...' : 'Save'}
            </button>
            <button className="btn-secondary">
              <PlayIcon className="h-4 w-4 mr-2" />
              Play
            </button>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700">
        <div className="flex space-x-8 px-4">
          <button
            onClick={() => setActiveTab('scene')}
            className={`py-3 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'scene'
                ? 'border-indigo-500 text-indigo-600 dark:text-indigo-400'
                : 'border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300 hover:border-gray-300 dark:hover:border-gray-600'
            }`}
          >
            <FolderIcon className="h-4 w-4 inline mr-2" />
            Scene
          </button>
          <button
            onClick={() => setActiveTab('scripts')}
            className={`py-3 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'scripts'
                ? 'border-indigo-500 text-indigo-600 dark:text-indigo-400'
                : 'border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300 hover:border-gray-300 dark:hover:border-gray-600'
            }`}
          >
            <CodeIcon className="h-4 w-4 inline mr-2" />
            Scripts
          </button>
        </div>
      </div>

      {/* Editor Content */}
      <div className="flex-1 overflow-hidden">
        {activeTab === 'scene' ? (
          <PanelGroup direction="horizontal">
            {/* Left Sidebar */}
            <Panel defaultSize={20} minSize={15} maxSize={40}>
              <div className="h-full bg-gray-50 dark:bg-gray-800 border-r border-gray-200 dark:border-gray-700 flex flex-col">
                <div className="flex-1 p-4 space-y-4 overflow-y-auto">
                  <HierarchyPanel
                    gameData={gameData}
                    selectedEntity={selectedEntity}
                    onSelectEntity={setSelectedEntity}
                    onCreateEntity={handleCreateEntity}
                    onDeleteEntity={handleDeleteEntity}
                  />
                </div>
              </div>
            </Panel>

            <PanelResizeHandle className="w-2 bg-gray-200 dark:bg-gray-700 hover:bg-gray-300 dark:hover:bg-gray-600 transition-colors" />

            {/* Main Content Area */}
            <Panel defaultSize={60} minSize={30}>
              <PanelGroup direction="vertical">
                {/* Main Viewport */}
                <Panel defaultSize={70} minSize={40}>
                  <div className="h-full bg-gray-800 relative">
                    <div className="absolute inset-0 flex items-center justify-center text-white">
                      <div className="text-center">
                        <EyeIcon className="h-12 w-12 mx-auto mb-4 opacity-50" />
                        <p className="text-lg">Game Viewport</p>
                        <p className="text-sm opacity-75">Visual editor will be rendered here</p>
                      </div>
                    </div>
                  </div>
                </Panel>

                <PanelResizeHandle className="h-2 bg-gray-200 dark:bg-gray-700 hover:bg-gray-300 dark:hover:bg-gray-600 transition-colors" />

                {/* Assets Panel */}
                <Panel defaultSize={30} minSize={20} maxSize={50}>
                  <AssetPanel
                    gameId={id}
                    gameData={gameData}
                    onAssetSelect={(asset) => {
                      console.log('Asset selected:', asset);
                      // TODO: Handle asset selection (e.g., add to selected entity)
                    }}
                    onScriptSelect={(script) => {
                      console.log('Script selected:', script);
                      // TODO: Handle script selection (e.g., add to script component)
                    }}
                  />
                </Panel>
              </PanelGroup>
            </Panel>

            <PanelResizeHandle className="w-2 bg-gray-200 dark:bg-gray-700 hover:bg-gray-300 dark:hover:bg-gray-600 transition-colors" />

            {/* Right Sidebar */}
            <Panel defaultSize={20} minSize={15} maxSize={40}>
              <div className="h-full bg-gray-50 dark:bg-gray-800 border-l border-gray-200 dark:border-gray-700 flex flex-col">
                <div className="flex-1 p-4 overflow-y-auto">
                  <InspectorPanel
                    entity={selectedEntityData}
                    gameData={gameData}
                    onUpdateEntity={handleUpdateEntity}
                    onAddComponent={handleAddComponent}
                    onRemoveComponent={handleRemoveComponent}
                  />
                </div>
              </div>
            </Panel>
          </PanelGroup>
        ) : (
          <div className="w-full h-full">
            <ScriptEditor
              gameData={gameData}
              onUpdateGameData={updateGameData}
            />
          </div>
        )}
      </div>

      {/* Script Editor Modal */}
      <ScriptEditorModal
        script={editingScript}
        isOpen={isScriptEditorOpen}
        onClose={() => {
          setIsScriptEditorOpen(false);
          setEditingScript(null);
        }}
        onSave={(updatedScript) => {
          const updatedGameData = {
            ...gameData!,
            scripts: {
              ...gameData!.scripts,
              [updatedScript.id]: updatedScript
            }
          };
          updateGameData(updatedGameData);
          setIsScriptEditorOpen(false);
          setEditingScript(null);
        }}
        onSaveAs={(newScript) => {
          const updatedGameData = {
            ...gameData!,
            scripts: {
              ...gameData!.scripts,
              [newScript.id]: newScript
            }
          };
          updateGameData(updatedGameData);
          setIsScriptEditorOpen(false);
          setEditingScript(null);
        }}
        onClone={(clonedScript) => {
          const updatedGameData = {
            ...gameData!,
            scripts: {
              ...gameData!.scripts,
              [clonedScript.id]: clonedScript
            }
          };
          updateGameData(updatedGameData);
          alert(`Script cloned as "${clonedScript.name}"`);
        }}
      />

      {/* Sprite Sheet Editor Modal */}
      {isAnimationEditorOpen && editingAnimationAsset && (
        <SpriteSheetEditor
          asset={null}
          onClose={() => {
            setIsAnimationEditorOpen(false);
            setEditingAnimationAsset(null);
            setEditingComponentIndex(null);
          }}
          onSave={(sequences) => {
            if (selectedEntity && editingComponentIndex !== null && gameData) {
              const components = [...gameData.entities[selectedEntity].components];
              const animComponent = components[editingComponentIndex] as any;
              animComponent.sequences = sequences;

              updateGameData({
                ...gameData,
                entities: {
                  ...gameData.entities,
                  [selectedEntity]: {
                    ...gameData.entities[selectedEntity],
                    components
                  }
                }
              });
            }
            setIsAnimationEditorOpen(false);
            setEditingAnimationAsset(null);
            setEditingComponentIndex(null);
          }}
        />
      )}
    </div>
  );
}