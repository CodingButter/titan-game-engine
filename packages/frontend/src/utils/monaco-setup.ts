import * as monaco from 'monaco-editor';

/**
 * Configure Monaco Environment for Web Workers
 * Documentation: https://github.com/microsoft/monaco-editor/blob/main/samples/browser-esm-vite-react/src/userWorker.ts
 * Vite Integration: https://github.com/vitejs/vite/discussions/1791
 *
 * IMPORTANT: This MUST be done before creating any Monaco editor instances
 * The ?worker syntax is Vite-specific for importing Web Workers as modules
 */
(window as any).MonacoEnvironment = {
  getWorker: function (_: any, label: string) {
    if (label === 'typescript' || label === 'javascript') {
      // TypeScript worker handles JS/TS IntelliSense, error checking, and completions
      // Documentation: https://microsoft.github.io/monaco-editor/typedoc/interfaces/languages.typescript.LanguageServiceDefaults.html
      return new Worker(
        new URL(
          'monaco-editor/esm/vs/language/typescript/ts.worker?worker',
          import.meta.url
        ),
        { type: 'module' }
      );
    }
    // Default editor worker for basic editor functionality
    return new Worker(
      new URL(
        'monaco-editor/esm/vs/editor/editor.worker?worker',
        import.meta.url
      ),
      { type: 'module' }
    );
  }
};

/**
 * Configure TypeScript language service for Monaco Editor
 * This sets up compiler options and type definitions for IntelliSense
 */
export function configureTypeScript(): void {
  /**
   * Configure TypeScript compiler options
   * Documentation: https://microsoft.github.io/monaco-editor/typedoc/interfaces/languages.typescript.LanguageServiceDefaults.html#setCompilerOptions
   * These options control how TypeScript interprets and validates code in the editor
   */
  monaco.languages.typescript.typescriptDefaults.setCompilerOptions({
    target: monaco.languages.typescript.ScriptTarget.ES2020,
    allowNonTsExtensions: true,
    moduleResolution: monaco.languages.typescript.ModuleResolutionKind.NodeJs,
    module: monaco.languages.typescript.ModuleKind.ESNext,
    noEmit: true,
    esModuleInterop: true,
    jsx: monaco.languages.typescript.JsxEmit.React,
    allowJs: true,
    strict: false,
    skipLibCheck: true,
    lib: ['es2020', 'dom'],
    allowSyntheticDefaultImports: true,
    resolveJsonModule: true,
    isolatedModules: false,
    noLib: false,
    noResolve: false,
  });

  /**
   * Configure TypeScript diagnostics (error checking)
   * Documentation: https://microsoft.github.io/monaco-editor/typedoc/interfaces/languages.typescript.LanguageServiceDefaults.html#setDiagnosticsOptions
   * We disable certain error codes that aren't relevant for in-browser script editing
   */
  monaco.languages.typescript.typescriptDefaults.setDiagnosticsOptions({
    noSemanticValidation: false,
    noSyntaxValidation: false,
    diagnosticCodesToIgnore: [
      2307, // Cannot find module
      2792, // Cannot find module
      1375, // Top-level await
      1378, // Top-level await related
      1259  // Module can only be default-imported
    ]
  });

  /**
   * Enable eager model sync for better performance
   * Documentation: https://microsoft.github.io/monaco-editor/typedoc/interfaces/languages.typescript.LanguageServiceDefaults.html#setEagerModelSync
   * This makes TypeScript service sync models immediately rather than lazily
   */
  monaco.languages.typescript.typescriptDefaults.setEagerModelSync(true);

  /**
   * Define TypeScript type definitions for the game-engine module
   * These will be added to Monaco's TypeScript language service to enable IntelliSense
   * The definitions must be wrapped in 'declare module' to be recognized as external module types
   */
  const gameEngineTypes = `
declare module 'game-engine' {
  // Basic types
  export interface Vector2 {
    x: number;
    y: number;
  }

  export interface Vector3 {
    x: number;
    y: number;
    z: number;
  }

  export interface Color {
    r: number;
    g: number;
    b: number;
    a: number;
  }

  export interface Size {
    width: number;
    height: number;
  }

  // Component types
  export interface TransformComponent {
    type: 'Transform';
    position: Vector2;
    rotation: number;
    scale: Vector2;
  }

  export interface SpriteComponent {
    type: 'Sprite';
    texture?: AssetReference;
    color: Color;
    size: Size;
  }

  export interface ScriptComponent {
    type: 'Script';
    scriptId: string;
    enabled: boolean;
  }

  export interface PhysicsBodyComponent {
    type: 'PhysicsBody';
    bodyType: 'static' | 'dynamic' | 'kinematic';
    mass: number;
    friction: number;
    restitution: number;
  }

  export interface ColliderComponent {
    type: 'Collider';
    shape: 'box' | 'circle' | 'polygon';
    size: Vector2;
    offset: Vector2;
    isTrigger: boolean;
  }

  export type Component =
    | TransformComponent
    | SpriteComponent
    | ScriptComponent
    | PhysicsBodyComponent
    | ColliderComponent;

  export interface AssetReference {
    id: string;
    type: 'texture' | 'audio' | 'model' | 'script' | 'data';
    uri: string;
  }

  // Entity interface
  export interface Entity {
    id: string;
    name: string;
    enabled: boolean;
    tags: string[];
    getComponent<T extends Component>(type: T['type']): T | null;
    addComponent<T extends Component>(component: T): void;
    removeComponent(type: Component['type']): void;
    hasComponent(type: Component['type']): boolean;
    getComponents(): Component[];
    destroy(): void;
  }

  // Input system
  export interface InputSystem {
    isKeyPressed(key: string): boolean;
    isKeyDown(key: string): boolean;
    isKeyUp(key: string): boolean;
    getAxis(name: 'Horizontal' | 'Vertical' | string): number;
    getMousePosition(): Vector2;
    getMouseDelta(): Vector2;
    getMouseWorldPosition(): Vector2;
    isMouseButtonPressed(button: 0 | 1 | 2): boolean;
    isMouseButtonDown(button: 0 | 1 | 2): boolean;
    isMouseButtonUp(button: 0 | 1 | 2): boolean;
    getScrollDelta(): number;
    getTouchCount(): number;
    getTouch(index: number): Touch | null;
    readonly Keys: {
      readonly SPACE: 'Space';
      readonly ENTER: 'Enter';
      readonly ESCAPE: 'Escape';
      readonly ARROW_LEFT: 'ArrowLeft';
      readonly ARROW_RIGHT: 'ArrowRight';
      readonly ARROW_UP: 'ArrowUp';
      readonly ARROW_DOWN: 'ArrowDown';
      readonly W: 'KeyW';
      readonly A: 'KeyA';
      readonly S: 'KeyS';
      readonly D: 'KeyD';
    };
  }

  export interface Touch {
    identifier: number;
    position: Vector2;
    deltaPosition: Vector2;
    phase: 'began' | 'moved' | 'stationary' | 'ended' | 'canceled';
  }

  // World system
  export interface WorldSystem {
    findEntity(name: string): Entity | null;
    findEntityById(id: string): Entity | null;
    findEntitiesByTag(tag: string): Entity[];
    findEntitiesWithComponent<T extends Component>(componentType: T['type']): Entity[];
    createEntity(name: string): Entity;
    instantiate(prefab: Entity, position?: Vector2): Entity;
    destroyEntity(entity: Entity): void;
    getAllEntities(): Entity[];
  }

  // Audio system
  export interface AudioSystem {
    playSound(assetId: string, volume?: number, pitch?: number): AudioSource;
    playMusic(assetId: string, volume?: number, loop?: boolean): AudioSource;
    play3D(assetId: string, position: Vector2, volume?: number): AudioSource;
    stopSound(assetId: string): void;
    stopMusic(): void;
    stopAll(): void;
    pauseAll(): void;
    resumeAll(): void;
    setMasterVolume(volume: number): void;
    setSoundVolume(volume: number): void;
    setMusicVolume(volume: number): void;
    getMasterVolume(): number;
    getSoundVolume(): number;
    getMusicVolume(): number;
  }

  export interface AudioSource {
    id: string;
    stop(): void;
    pause(): void;
    resume(): void;
    setVolume(volume: number): void;
    setPitch(pitch: number): void;
    setLoop(loop: boolean): void;
    isPlaying(): boolean;
  }

  // Physics system
  export interface PhysicsSystem {
    raycast(origin: Vector2, direction: Vector2, distance?: number, layerMask?: number): RaycastHit | null;
    raycastAll(origin: Vector2, direction: Vector2, distance?: number, layerMask?: number): RaycastHit[];
    circlecast(center: Vector2, radius: number, layerMask?: number): Entity[];
    boxcast(center: Vector2, size: Vector2, angle?: number, layerMask?: number): Entity[];
    overlapCircle(center: Vector2, radius: number, layerMask?: number): Entity[];
    overlapBox(center: Vector2, size: Vector2, angle?: number, layerMask?: number): Entity[];
    setGravity(gravity: Vector2): void;
    getGravity(): Vector2;
  }

  export interface RaycastHit {
    entity: Entity;
    point: Vector2;
    normal: Vector2;
    distance: number;
    collider: ColliderComponent;
  }

  // Math utilities
  export interface MathUtils {
    lerp(a: number, b: number, t: number): number;
    lerpVector(a: Vector2, b: Vector2, t: number): Vector2;
    clamp(value: number, min: number, max: number): number;
    random(): number;
    randomRange(min: number, max: number): number;
    randomInt(min: number, max: number): number;
    distance(a: Vector2, b: Vector2): number;
    angle(from: Vector2, to: Vector2): number;
    normalize(vector: Vector2): Vector2;
    magnitude(vector: Vector2): number;
    dot(a: Vector2, b: Vector2): number;
    cross(a: Vector2, b: Vector2): number;
    rotate(vector: Vector2, angle: number): Vector2;
    smoothStep(from: number, to: number, t: number): number;
    moveTowards(current: number, target: number, maxDelta: number): number;
    pingPong(t: number, length: number): number;
    repeat(t: number, length: number): number;
    deltaAngle(current: number, target: number): number;
    Vector2(x: number, y?: number): Vector2;
    Vector3(x: number, y: number, z: number): Vector3;
    Color(r: number, g: number, b: number, a?: number): Color;
    Size(width: number, height: number): Size;
  }

  // Time system
  export interface TimeSystem {
    deltaTime: number;
    fixedDeltaTime: number;
    time: number;
    fixedTime: number;
    timeScale: number;
    frameCount: number;
    fps: number;
    targetFrameRate: number;
    maximumDeltaTime: number;
  }

  // Scene system
  export interface SceneSystem {
    loadScene(sceneName: string): Promise<void>;
    loadSceneAsync(sceneName: string, onProgress?: (progress: number) => void): Promise<void>;
    unloadScene(sceneName: string): Promise<void>;
    getCurrentScene(): string;
    getLoadedScenes(): string[];
    createScene(sceneName: string): void;
    destroyScene(sceneName: string): void;
    setActiveScene(sceneName: string): void;
    mergeScene(sceneName: string): Promise<void>;
  }

  // Asset system
  export interface AssetSystem {
    loadAsset<T>(id: string): Promise<T>;
    loadAssetAsync<T>(id: string, onProgress?: (progress: number) => void): Promise<T>;
    getAsset<T>(id: string): T | null;
    isAssetLoaded(id: string): boolean;
    preloadAssets(ids: string[]): Promise<void>;
    unloadAsset(id: string): void;
    unloadAllAssets(): void;
    getLoadedAssets(): string[];
  }

  // Renderer system
  export interface RenderSystem {
    setClearColor(color: Color): void;
    getClearColor(): Color;
    setRenderResolution(width: number, height: number): void;
    getRenderResolution(): Size;
    takeScreenshot(): Promise<Blob>;
    setCamera(camera: Entity): void;
    getCamera(): Entity | null;
  }

  // Debug system
  export interface DebugSystem {
    drawLine(from: Vector2, to: Vector2, color?: Color, duration?: number): void;
    drawRay(origin: Vector2, direction: Vector2, color?: Color, duration?: number): void;
    drawCircle(center: Vector2, radius: number, color?: Color, duration?: number): void;
    drawBox(center: Vector2, size: Vector2, color?: Color, duration?: number): void;
    drawText(text: string, position: Vector2, color?: Color, duration?: number): void;
    clearDraws(): void;
    log(message: string, ...args: any[]): void;
    warn(message: string, ...args: any[]): void;
    error(message: string, ...args: any[]): void;
  }

  // Main script context
  export interface ScriptContext {
    readonly entity: Entity;
    readonly deltaTime: number;
    readonly time: number;
    readonly input: InputSystem;
    readonly world: WorldSystem;
    readonly audio: AudioSystem;
    readonly physics: PhysicsSystem;
    readonly scene: SceneSystem;
    readonly assets: AssetSystem;
    readonly renderer: RenderSystem;
    readonly debug: DebugSystem;
    readonly Time: TimeSystem;
    readonly math: MathUtils;
    readonly console: {
      log(...args: any[]): void;
      warn(...args: any[]): void;
      error(...args: any[]): void;
      info(...args: any[]): void;
      debug(...args: any[]): void;
      clear(): void;
    };
    startCoroutine(generator: Generator): void;
    stopCoroutine(generator: Generator): void;
    stopAllCoroutines(): void;
    wait(seconds: number): Promise<void>;
    waitForEndOfFrame(): Promise<void>;
    waitForFixedUpdate(): Promise<void>;
  }

  // Event system
  export interface GameEvent {
    type: string;
    data?: any;
    timestamp: number;
    source?: Entity;
  }

  export interface CollisionEvent extends GameEvent {
    type: 'collision_enter' | 'collision_exit' | 'collision_stay';
    data: {
      other: Entity;
      point: Vector2;
      normal: Vector2;
      relativeVelocity: Vector2;
      impulse: number;
    };
  }

  export interface TriggerEvent extends GameEvent {
    type: 'trigger_enter' | 'trigger_exit' | 'trigger_stay';
    data: {
      other: Entity;
    };
  }

  // Script hooks interface
  export interface ScriptHooks {
    onAwake?(ctx: ScriptContext): void | Promise<void>;
    onInit?(ctx: ScriptContext): void | Promise<void>;
    onStart?(ctx: ScriptContext): void;
    onUpdate?(ctx: ScriptContext): void;
    onFixedUpdate?(ctx: ScriptContext): void;
    onLateUpdate?(ctx: ScriptContext): void;
    onDestroy?(ctx: ScriptContext): void;
    onEnable?(ctx: ScriptContext): void;
    onDisable?(ctx: ScriptContext): void;
    onEvent?(ctx: ScriptContext, event: GameEvent): void;
    onCollisionEnter?(ctx: ScriptContext, other: Entity, event: CollisionEvent): void;
    onCollisionExit?(ctx: ScriptContext, other: Entity, event: CollisionEvent): void;
    onCollisionStay?(ctx: ScriptContext, other: Entity, event: CollisionEvent): void;
    onTriggerEnter?(ctx: ScriptContext, other: Entity): void;
    onTriggerExit?(ctx: ScriptContext, other: Entity): void;
    onTriggerStay?(ctx: ScriptContext, other: Entity): void;
    onKeyDown?(ctx: ScriptContext, key: string): void;
    onKeyUp?(ctx: ScriptContext, key: string): void;
    onMouseDown?(ctx: ScriptContext, button: number): void;
    onMouseUp?(ctx: ScriptContext, button: number): void;
    onMouseMove?(ctx: ScriptContext, position: Vector2): void;
    onPointerEnter?(ctx: ScriptContext): void;
    onPointerExit?(ctx: ScriptContext): void;
    onPointerDown?(ctx: ScriptContext): void;
    onPointerUp?(ctx: ScriptContext): void;
    onClick?(ctx: ScriptContext): void;
    [key: string]: any;
  }

  // Helper factory functions
  export function Vector2(x: number, y?: number): Vector2;
  export function Vector3(x: number, y: number, z: number): Vector3;
  export function Color(r: number, g: number, b: number, a?: number): Color;
  export function Size(width: number, height: number): Size;
}
`;

  /**
   * Add type definitions to Monaco's TypeScript language service
   * Documentation: https://microsoft.github.io/monaco-editor/typedoc/interfaces/languages.typescript.LanguageServiceDefaults.html#addExtraLib
   * GitHub Issue Reference: https://github.com/Microsoft/monaco-editor/issues/1415
   *
   * Parameters:
   * 1. content: The TypeScript declaration content (as a string, not a file path)
   * 2. filePath: Optional URI for the library (should match module resolution paths)
   *
   * The file path should use 'file:///' protocol for proper module resolution
   * This allows 'import ... from "game-engine"' statements to resolve correctly
   */
  monaco.languages.typescript.typescriptDefaults.addExtraLib(
    gameEngineTypes,
    'file:///node_modules/game-engine/index.d.ts'
  );

  console.log('Monaco TypeScript configured with game-engine types');
}

// Initialize on module load
configureTypeScript();