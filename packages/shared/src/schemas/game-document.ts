import { z } from 'zod';

// Basic ID types
export const EntityId = z.string().uuid();
export const ComponentId = z.string();
export const SystemId = z.string();
export const AssetId = z.string().uuid();
export const SceneId = z.string().uuid();
export const ScriptId = z.string().uuid();

// Asset reference schema
export const AssetReference = z.object({
  id: AssetId,
  type: z.enum(['texture', 'audio', 'model', 'script', 'data']),
  uri: z.string()
});

// Component schemas
export const TransformComponent = z.object({
  type: z.literal('Transform'),
  position: z.object({ x: z.number(), y: z.number() }),
  rotation: z.number().default(0),
  scale: z.object({ x: z.number().default(1), y: z.number().default(1) })
});

export const SpriteComponent = z.object({
  type: z.literal('Sprite'),
  texture: AssetReference.optional(),
  color: z.object({ r: z.number(), g: z.number(), b: z.number(), a: z.number() }).default({ r: 1, g: 1, b: 1, a: 1 }),
  size: z.object({ width: z.number().default(64), height: z.number().default(64) })
});

export const ScriptComponent = z.object({
  type: z.literal('Script'),
  scriptId: ScriptId,
  enabled: z.boolean().default(true)
});

export const PhysicsBodyComponent = z.object({
  type: z.literal('PhysicsBody'),
  bodyType: z.enum(['static', 'dynamic', 'kinematic']).default('dynamic'),
  mass: z.number().default(1),
  friction: z.number().default(0.5),
  restitution: z.number().default(0.3)
});

// Animation frame
export const AnimationFrame = z.object({
  x: z.number(),
  y: z.number(),
  width: z.number(),
  height: z.number(),
  duration: z.number().default(100) // milliseconds
});

// Animation sequence
export const AnimationSequence = z.object({
  name: z.string(),
  frames: z.array(AnimationFrame),
  loop: z.boolean().default(true),
  speed: z.number().default(1)
});

// Animation component
export const AnimationComponent = z.object({
  type: z.literal('Animation'),
  spriteSheet: z.string().optional(), // Asset ID for the sprite sheet
  sequences: z.record(z.string(), AnimationSequence).default({}),
  currentSequence: z.string().optional(),
  playing: z.boolean().default(false),
  frameIndex: z.number().default(0)
});

// Union of all component types
export const Component = z.discriminatedUnion('type', [
  TransformComponent,
  SpriteComponent,
  ScriptComponent,
  PhysicsBodyComponent,
  AnimationComponent
]);

// Entity schema
export const Entity = z.object({
  id: EntityId,
  name: z.string(),
  enabled: z.boolean().default(true),
  components: z.array(Component).default([]),
  children: z.array(EntityId).default([]),
  parent: EntityId.optional()
});

// Scene schema
export const Scene = z.object({
  id: SceneId,
  name: z.string(),
  entities: z.array(EntityId).default([]),
  systems: z.array(SystemId).default([])
});

// Script schema
export const Script = z.object({
  id: ScriptId,
  name: z.string(),
  source: z.string(),
  language: z.enum(['javascript', 'typescript']).default('typescript')
});

// Project settings
export const ProjectSettings = z.object({
  name: z.string(),
  description: z.string().optional(),
  author: z.string().optional(),
  version: z.string().default('1.0.0'),
  resolution: z.object({
    width: z.number().default(1920),
    height: z.number().default(1080)
  }),
  physics: z.object({
    enabled: z.boolean().default(true),
    gravity: z.object({ x: z.number().default(0), y: z.number().default(-9.81) }),
    timeStep: z.number().default(1/60)
  })
});

// Main game document schema
export const GameDocument = z.object({
  version: z.string().default('1.0.0'),
  project: ProjectSettings,
  entities: z.record(EntityId, Entity).default({}),
  scenes: z.record(SceneId, Scene).default({}),
  scripts: z.record(ScriptId, Script).default({}),
  assets: z.record(AssetId, AssetReference).default({}),
  activeScene: SceneId.optional()
});

// Type exports
export type EntityId = z.infer<typeof EntityId>;
export type ComponentId = z.infer<typeof ComponentId>;
export type SystemId = z.infer<typeof SystemId>;
export type AssetId = z.infer<typeof AssetId>;
export type SceneId = z.infer<typeof SceneId>;
export type ScriptId = z.infer<typeof ScriptId>;

export type AssetReference = z.infer<typeof AssetReference>;
export type TransformComponent = z.infer<typeof TransformComponent>;
export type SpriteComponent = z.infer<typeof SpriteComponent>;
export type ScriptComponent = z.infer<typeof ScriptComponent>;
export type PhysicsBodyComponent = z.infer<typeof PhysicsBodyComponent>;
export type AnimationComponent = z.infer<typeof AnimationComponent>;
export type AnimationFrame = z.infer<typeof AnimationFrame>;
export type AnimationSequence = z.infer<typeof AnimationSequence>;
export type Component = z.infer<typeof Component>;
export type Entity = z.infer<typeof Entity>;
export type Scene = z.infer<typeof Scene>;
export type Script = z.infer<typeof Script>;
export type ProjectSettings = z.infer<typeof ProjectSettings>;
export type GameDocument = z.infer<typeof GameDocument>;