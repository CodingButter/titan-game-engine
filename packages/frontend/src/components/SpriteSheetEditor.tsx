import React, { useState, useRef, useEffect } from 'react';
import {
  XIcon,
  PlayIcon,
  PauseIcon,
  PlusIcon,
  TrashIcon,
  SaveIcon,
  GridIcon,
  MousePointerIcon
} from 'lucide-react';
import { AnimationSequence, AnimationFrame } from '@game-engine/shared';

interface SpriteSheetEditorProps {
  spriteSheetUrl: string;
  sequences: Record<string, AnimationSequence>;
  onSave: (sequences: Record<string, AnimationSequence>) => void;
  onClose: () => void;
}

export function SpriteSheetEditor({
  spriteSheetUrl,
  sequences: initialSequences,
  onSave,
  onClose
}: SpriteSheetEditorProps): React.JSX.Element {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const imageRef = useRef<HTMLImageElement | null>(null);

  const [sequences, setSequences] = useState<Record<string, AnimationSequence>>(initialSequences);
  const [selectedSequence, setSelectedSequence] = useState<string | null>(
    Object.keys(initialSequences)[0] || null
  );
  const [currentFrame, setCurrentFrame] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [gridSize, setGridSize] = useState({ width: 32, height: 32 });
  const [showGrid, setShowGrid] = useState(true);
  const [selectionMode, setSelectionMode] = useState<'grid' | 'manual'>('grid');
  const [selection, setSelection] = useState<{ x: number; y: number; width: number; height: number } | null>(null);
  const [isSelecting, setIsSelecting] = useState(false);
  const [selectionStart, setSelectionStart] = useState<{ x: number; y: number } | null>(null);
  const [scale, setScale] = useState(1);

  // Load sprite sheet image
  useEffect(() => {
    const img = new Image();
    img.src = spriteSheetUrl;
    img.onload = () => {
      imageRef.current = img;
      drawCanvas();
    };
  }, [spriteSheetUrl]);

  // Animation playback
  useEffect(() => {
    if (!isPlaying || !selectedSequence || !sequences[selectedSequence]) return;

    const sequence = sequences[selectedSequence];
    if (sequence.frames.length === 0) return;

    const frame = sequence.frames[currentFrame];
    const timeout = setTimeout(() => {
      const nextFrame = (currentFrame + 1) % sequence.frames.length;
      setCurrentFrame(sequence.loop ? nextFrame : Math.min(nextFrame, sequence.frames.length - 1));

      if (!sequence.loop && nextFrame >= sequence.frames.length - 1) {
        setIsPlaying(false);
      }
    }, frame.duration / sequence.speed);

    return () => clearTimeout(timeout);
  }, [isPlaying, currentFrame, selectedSequence, sequences]);

  const drawCanvas = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx || !imageRef.current) return;

    // Clear canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Draw sprite sheet
    ctx.save();
    ctx.scale(scale, scale);
    ctx.drawImage(imageRef.current, 0, 0);
    ctx.restore();

    // Draw grid
    if (showGrid) {
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
      ctx.lineWidth = 1;

      for (let x = 0; x <= imageRef.current.width; x += gridSize.width) {
        ctx.beginPath();
        ctx.moveTo(x * scale, 0);
        ctx.lineTo(x * scale, imageRef.current.height * scale);
        ctx.stroke();
      }

      for (let y = 0; y <= imageRef.current.height; y += gridSize.height) {
        ctx.beginPath();
        ctx.moveTo(0, y * scale);
        ctx.lineTo(imageRef.current.width * scale, y * scale);
        ctx.stroke();
      }
    }

    // Draw current frame selection
    if (selectedSequence && sequences[selectedSequence] && sequences[selectedSequence].frames[currentFrame]) {
      const frame = sequences[selectedSequence].frames[currentFrame];
      ctx.strokeStyle = 'rgba(0, 255, 0, 0.8)';
      ctx.lineWidth = 2;
      ctx.strokeRect(frame.x * scale, frame.y * scale, frame.width * scale, frame.height * scale);
    }

    // Draw selection
    if (selection) {
      ctx.strokeStyle = 'rgba(255, 255, 0, 0.8)';
      ctx.lineWidth = 2;
      ctx.strokeRect(selection.x * scale, selection.y * scale, selection.width * scale, selection.height * scale);
    }
  };

  useEffect(() => {
    drawCanvas();
  }, [scale, showGrid, gridSize, selection, currentFrame, selectedSequence, sequences]);

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (selectionMode !== 'grid' || !canvasRef.current) return;

    const rect = canvasRef.current.getBoundingClientRect();
    const x = Math.floor((e.clientX - rect.left) / scale / gridSize.width) * gridSize.width;
    const y = Math.floor((e.clientY - rect.top) / scale / gridSize.height) * gridSize.height;

    setSelection({ x, y, width: gridSize.width, height: gridSize.height });
  };

  const handleCanvasMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (selectionMode !== 'manual' || !canvasRef.current) return;

    const rect = canvasRef.current.getBoundingClientRect();
    const x = (e.clientX - rect.left) / scale;
    const y = (e.clientY - rect.top) / scale;

    setIsSelecting(true);
    setSelectionStart({ x, y });
    setSelection(null);
  };

  const handleCanvasMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isSelecting || !selectionStart || !canvasRef.current) return;

    const rect = canvasRef.current.getBoundingClientRect();
    const x = (e.clientX - rect.left) / scale;
    const y = (e.clientY - rect.top) / scale;

    setSelection({
      x: Math.min(selectionStart.x, x),
      y: Math.min(selectionStart.y, y),
      width: Math.abs(x - selectionStart.x),
      height: Math.abs(y - selectionStart.y)
    });
  };

  const handleCanvasMouseUp = () => {
    setIsSelecting(false);
    setSelectionStart(null);
  };

  const addFrameToSequence = () => {
    if (!selection || !selectedSequence) return;

    const newFrame: AnimationFrame = {
      x: selection.x,
      y: selection.y,
      width: selection.width,
      height: selection.height,
      duration: 100
    };

    setSequences(prev => ({
      ...prev,
      [selectedSequence]: {
        ...prev[selectedSequence],
        frames: [...prev[selectedSequence].frames, newFrame]
      }
    }));
  };

  const removeFrame = (index: number) => {
    if (!selectedSequence) return;

    setSequences(prev => ({
      ...prev,
      [selectedSequence]: {
        ...prev[selectedSequence],
        frames: prev[selectedSequence].frames.filter((_, i) => i !== index)
      }
    }));

    if (currentFrame >= index && currentFrame > 0) {
      setCurrentFrame(currentFrame - 1);
    }
  };

  const createNewSequence = () => {
    const name = prompt('Enter sequence name:');
    if (!name) return;

    setSequences(prev => ({
      ...prev,
      [name]: {
        name,
        frames: [],
        loop: true,
        speed: 1
      }
    }));
    setSelectedSequence(name);
  };

  const deleteSequence = () => {
    if (!selectedSequence || !confirm(`Delete sequence "${selectedSequence}"?`)) return;

    setSequences(prev => {
      const { [selectedSequence]: deleted, ...rest } = prev;
      return rest;
    });
    setSelectedSequence(Object.keys(sequences)[0] || null);
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white dark:bg-gray-800 rounded-lg w-full max-w-6xl h-5/6 flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-gray-200 dark:border-gray-700">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Sprite Sheet Editor</h2>
          <button
            onClick={onClose}
            className="p-1 hover:bg-gray-100 dark:hover:bg-gray-700 rounded"
          >
            <XIcon className="h-5 w-5 text-gray-500 dark:text-gray-400" />
          </button>
        </div>

        <div className="flex flex-1 overflow-hidden">
          {/* Left Panel - Canvas */}
          <div className="flex-1 p-4 overflow-auto bg-gray-900">
            <div className="mb-4 flex items-center space-x-4">
              <button
                onClick={() => setShowGrid(!showGrid)}
                className={`px-3 py-1 rounded text-sm ${
                  showGrid
                    ? 'bg-indigo-500 text-white'
                    : 'bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300'
                }`}
              >
                <GridIcon className="h-4 w-4 inline mr-1" />
                Grid
              </button>

              <button
                onClick={() => setSelectionMode(selectionMode === 'grid' ? 'manual' : 'grid')}
                className="px-3 py-1 rounded text-sm bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300"
              >
                <MousePointerIcon className="h-4 w-4 inline mr-1" />
                {selectionMode === 'grid' ? 'Grid Select' : 'Manual Select'}
              </button>

              {selectionMode === 'grid' && (
                <>
                  <input
                    type="number"
                    value={gridSize.width}
                    onChange={(e) => setGridSize(prev => ({ ...prev, width: parseInt(e.target.value) || 32 }))}
                    className="w-16 px-2 py-1 text-sm border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 rounded"
                    placeholder="W"
                  />
                  <span className="text-gray-500 dark:text-gray-400">×</span>
                  <input
                    type="number"
                    value={gridSize.height}
                    onChange={(e) => setGridSize(prev => ({ ...prev, height: parseInt(e.target.value) || 32 }))}
                    className="w-16 px-2 py-1 text-sm border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 rounded"
                    placeholder="H"
                  />
                </>
              )}

              <input
                type="range"
                min="0.5"
                max="3"
                step="0.1"
                value={scale}
                onChange={(e) => setScale(parseFloat(e.target.value))}
                className="w-32"
              />
              <span className="text-sm text-gray-600 dark:text-gray-400">Scale: {scale.toFixed(1)}x</span>
            </div>

            <canvas
              ref={canvasRef}
              width={imageRef.current ? imageRef.current.width * scale : 800}
              height={imageRef.current ? imageRef.current.height * scale : 600}
              className="border border-gray-300 dark:border-gray-600 cursor-crosshair"
              onClick={handleCanvasClick}
              onMouseDown={handleCanvasMouseDown}
              onMouseMove={handleCanvasMouseMove}
              onMouseUp={handleCanvasMouseUp}
              onMouseLeave={handleCanvasMouseUp}
            />

            {selection && (
              <div className="mt-4 p-3 bg-gray-100 dark:bg-gray-700 rounded">
                <p className="text-sm text-gray-700 dark:text-gray-300">
                  Selection: {selection.x}, {selection.y} - {selection.width}×{selection.height}
                </p>
                <button
                  onClick={addFrameToSequence}
                  disabled={!selectedSequence}
                  className="mt-2 px-3 py-1 bg-indigo-500 text-white rounded text-sm disabled:opacity-50"
                >
                  Add to Sequence
                </button>
              </div>
            )}
          </div>

          {/* Right Panel - Sequences */}
          <div className="w-80 border-l border-gray-200 dark:border-gray-700 p-4 overflow-y-auto">
            <div className="mb-4">
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-sm font-medium text-gray-900 dark:text-gray-100">Sequences</h3>
                <button
                  onClick={createNewSequence}
                  className="p-1 hover:bg-gray-100 dark:hover:bg-gray-700 rounded"
                >
                  <PlusIcon className="h-4 w-4 text-gray-500 dark:text-gray-400" />
                </button>
              </div>

              <select
                value={selectedSequence || ''}
                onChange={(e) => setSelectedSequence(e.target.value || null)}
                className="w-full px-2 py-1 text-sm border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 rounded"
              >
                <option value="">Select a sequence</option>
                {Object.keys(sequences).map(name => (
                  <option key={name} value={name}>{name}</option>
                ))}
              </select>

              {selectedSequence && (
                <button
                  onClick={deleteSequence}
                  className="mt-2 text-xs text-red-600 hover:text-red-800"
                >
                  Delete Sequence
                </button>
              )}
            </div>

            {selectedSequence && sequences[selectedSequence] && (
              <>
                {/* Sequence Settings */}
                <div className="mb-4 space-y-2">
                  <div className="flex items-center">
                    <input
                      type="checkbox"
                      id="loop"
                      checked={sequences[selectedSequence].loop}
                      onChange={(e) => setSequences(prev => ({
                        ...prev,
                        [selectedSequence]: {
                          ...prev[selectedSequence],
                          loop: e.target.checked
                        }
                      }))}
                      className="mr-2"
                    />
                    <label htmlFor="loop" className="text-sm text-gray-700 dark:text-gray-300">Loop</label>
                  </div>

                  <div>
                    <label className="block text-xs text-gray-600 dark:text-gray-400 mb-1">Speed</label>
                    <input
                      type="number"
                      min="0.1"
                      max="5"
                      step="0.1"
                      value={sequences[selectedSequence].speed}
                      onChange={(e) => setSequences(prev => ({
                        ...prev,
                        [selectedSequence]: {
                          ...prev[selectedSequence],
                          speed: parseFloat(e.target.value) || 1
                        }
                      }))}
                      className="w-full px-2 py-1 text-sm border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 rounded"
                    />
                  </div>
                </div>

                {/* Frames */}
                <div className="mb-4">
                  <div className="flex items-center justify-between mb-2">
                    <h4 className="text-sm font-medium text-gray-900 dark:text-gray-100">
                      Frames ({sequences[selectedSequence].frames.length})
                    </h4>
                    <button
                      onClick={() => setIsPlaying(!isPlaying)}
                      className="p-1 hover:bg-gray-100 dark:hover:bg-gray-700 rounded"
                    >
                      {isPlaying ? (
                        <PauseIcon className="h-4 w-4 text-gray-500 dark:text-gray-400" />
                      ) : (
                        <PlayIcon className="h-4 w-4 text-gray-500 dark:text-gray-400" />
                      )}
                    </button>
                  </div>

                  <div className="space-y-1">
                    {sequences[selectedSequence].frames.map((frame, index) => (
                      <div
                        key={index}
                        className={`flex items-center justify-between p-2 rounded text-xs ${
                          index === currentFrame
                            ? 'bg-indigo-100 dark:bg-indigo-900'
                            : 'bg-gray-100 dark:bg-gray-700'
                        }`}
                      >
                        <button
                          onClick={() => setCurrentFrame(index)}
                          className="flex-1 text-left"
                        >
                          Frame {index + 1}: {frame.width}×{frame.height}
                        </button>
                        <input
                          type="number"
                          value={frame.duration}
                          onChange={(e) => {
                            const newDuration = parseInt(e.target.value) || 100;
                            setSequences(prev => ({
                              ...prev,
                              [selectedSequence]: {
                                ...prev[selectedSequence],
                                frames: prev[selectedSequence].frames.map((f, i) =>
                                  i === index ? { ...f, duration: newDuration } : f
                                )
                              }
                            }));
                          }}
                          className="w-16 px-1 py-0.5 mx-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 rounded"
                          placeholder="ms"
                        />
                        <button
                          onClick={() => removeFrame(index)}
                          className="p-1 hover:bg-red-100 dark:hover:bg-red-900 rounded"
                        >
                          <TrashIcon className="h-3 w-3 text-red-500" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end p-4 border-t border-gray-200 dark:border-gray-700">
          <button
            onClick={onClose}
            className="px-4 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded mr-2"
          >
            Cancel
          </button>
          <button
            onClick={() => {
              onSave(sequences);
              onClose();
            }}
            className="px-4 py-2 text-sm bg-indigo-500 text-white rounded hover:bg-indigo-600"
          >
            <SaveIcon className="h-4 w-4 inline mr-1" />
            Save Changes
          </button>
        </div>
      </div>
    </div>
  );
}