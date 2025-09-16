# Getting Started - Building Your Dream Game! 🎮

Welcome to your new TypeScript Game Engine! This guide will help you start developing your first game in just a few minutes.

## Quick Start

### 1. Start the Development Environment

```bash
# Install dependencies (if not already done)
pnpm install

# Start both backend and frontend together
pnpm start
```

This will start:
- **Backend API** at http://localhost:3001
- **Frontend App** at http://localhost:5173

### 2. Create Your First Game

1. Open http://localhost:5173 in your browser
2. Click **"New Game"** on the homepage
3. Enter your game details:
   - **Name**: "My First Game"
   - **Description**: "Learning the engine"
   - **Author**: Your name
4. Click **"Create Game"**

🎉 **Congratulations!** You now have a new game project and are in the editor!

## Understanding the Game Editor

### Scene Tab
This is where you design your game world:

#### **Hierarchy Panel (Left)**
- Shows all entities in your current scene
- Click **+** to create new entities
- Select entities to edit them in the Inspector

#### **Viewport (Center)**
- Visual representation of your game (coming soon!)
- This is where you'll see your game world in real-time

#### **Inspector Panel (Right)**
- Edit the selected entity's properties
- Add/remove components
- Modify component values

### Scripts Tab
Write TypeScript code to bring your game to life:

- Create new scripts with **+**
- Edit script logic in the Monaco editor
- Use auto-complete for game engine APIs

## Your First Game Entity

Let's create a simple player character:

### 1. Create a Player Entity
1. In the **Scene** tab, click **+** in the Hierarchy panel
2. Select the new entity and rename it to "Player" in the Inspector
3. The entity automatically has a **Transform** component

### 2. Add a Sprite Component
1. With the Player selected, click **"Add Component"** in the Inspector
2. Choose **"Sprite"**
3. Set the size to width: 32, height: 32
4. Adjust the color if desired (values 0-1)

### 3. Make it Move with a Script
1. Switch to the **Scripts** tab
2. Click **+** to create a new script
3. Name it "PlayerController"
4. Replace the default code with:

```typescript
import { ScriptHooks, ScriptContext } from 'game-engine';

export const script: ScriptHooks = {
  onUpdate(ctx: ScriptContext) {
    const transform = ctx.entity.getComponent('Transform');
    if (!transform) return;

    const speed = 100; // pixels per second

    // Move with arrow keys
    if (ctx.input.isKeyPressed('ArrowLeft')) {
      transform.position.x -= speed * ctx.deltaTime;
    }
    if (ctx.input.isKeyPressed('ArrowRight')) {
      transform.position.x += speed * ctx.deltaTime;
    }
    if (ctx.input.isKeyPressed('ArrowUp')) {
      transform.position.y -= speed * ctx.deltaTime;
    }
    if (ctx.input.isKeyPressed('ArrowDown')) {
      transform.position.y += speed * ctx.deltaTime;
    }
  }
};
```

### 4. Attach the Script to Your Player
1. Go back to the **Scene** tab
2. Select your Player entity
3. Click **"Add Component"** → **"Script"**
4. Set the scriptId to your PlayerController script's ID

### 5. Save Your Game
Click the **"Save"** button in the toolbar

## Game Engine Concepts

### Data-Driven Design
Everything in your game is defined as data, not hardcoded:
- **Entities** are containers for components
- **Components** hold data (Transform, Sprite, Script, etc.)
- **Systems** process entities with specific components
- **Scripts** contain your custom game logic

### Entity-Component-System (ECS)
- **Entity**: A unique ID representing a game object
- **Component**: Data attached to entities (position, sprite, physics, etc.)
- **System**: Logic that operates on entities with specific components

### Available Components

#### Transform
- **position**: x, y coordinates in the world
- **rotation**: rotation in degrees
- **scale**: x, y scaling factors

#### Sprite
- **texture**: Reference to an uploaded image asset
- **color**: RGBA color values (0-1)
- **size**: width and height in pixels

#### Script
- **scriptId**: Reference to a TypeScript script
- **enabled**: Whether the script is active

#### PhysicsBody (Coming Soon)
- **bodyType**: static, dynamic, or kinematic
- **mass**, **friction**, **restitution**: Physics properties

## Working with Assets

### Upload Assets
1. Go to the **Assets** page in the navigation
2. Drag and drop files or click to browse
3. Supported formats:
   - **Images**: PNG, JPG, GIF, WebP
   - **Audio**: MP3, WAV, OGG
   - **Models**: GLTF, GLB (coming soon)
   - **Data**: JSON, TXT

### Organize with Tags
- Add tags to assets for easy filtering
- Use tags like "player", "enemy", "background", etc.

### Use Assets in Your Game
- Reference assets in Sprite components
- Assets are automatically content-addressed for efficient storage

## Scripting Guide

### Script Lifecycle Hooks

```typescript
export const script: ScriptHooks = {
  onInit(ctx: ScriptContext) {
    // Called once when entity is created
  },

  onUpdate(ctx: ScriptContext) {
    // Called every frame
  },

  onFixedUpdate(ctx: ScriptContext) {
    // Called at fixed intervals (good for physics)
  },

  onDestroy(ctx: ScriptContext) {
    // Called when entity is destroyed
  }
};
```

### Available APIs

#### Entity Management
```typescript
// Get a component
const transform = ctx.entity.getComponent('Transform');

// Add a component
ctx.entity.addComponent({
  type: 'Sprite',
  color: { r: 1, g: 0, b: 0, a: 1 },
  size: { width: 64, height: 64 }
});

// Remove a component
ctx.entity.removeComponent('Script');
```

#### Input Handling
```typescript
// Keyboard
if (ctx.input.isKeyPressed('Space')) {
  // Space key is pressed
}

// Mouse
const mousePos = ctx.input.getMousePosition();
if (ctx.input.isMouseButtonPressed(0)) {
  // Left mouse button pressed
}
```

#### World Interaction
```typescript
// Find entities
const player = ctx.world.findEntity('Player');

// Create entities
const bullet = ctx.world.createEntity('Bullet');

// Destroy entities
ctx.world.destroyEntity(someEntity);
```

#### Console Output
```typescript
ctx.console.log('Debug message');
ctx.console.warn('Warning message');
ctx.console.error('Error message');
```

## Development Workflow

### 1. Design Phase
- Plan your game mechanics
- Sketch out your entities and components
- Think about the player experience

### 2. Asset Creation
- Create or find sprites, sounds, and other assets
- Upload them to the Asset Manager
- Organize with descriptive tags

### 3. Entity Setup
- Create entities for players, enemies, platforms, etc.
- Add appropriate components
- Set initial positions and properties

### 4. Script Implementation
- Write movement scripts
- Add game logic (scoring, collision, etc.)
- Implement UI interactions

### 5. Testing & Iteration
- Test your scripts with the Test button
- Save frequently with Ctrl+S
- Iterate based on gameplay feel

## What's Coming Next

The engine is actively being developed! Upcoming features:

### 🎯 In Progress
- **Visual Viewport**: See your game world in real-time
- **Physics Integration**: Collision detection and physics simulation
- **Play Mode**: Test your game directly in the editor

### 🚀 Planned
- **Audio System**: Sound effects and music
- **Animation System**: Sprite animations and tweening
- **UI System**: Game menus and HUD elements
- **Level Editor**: Visual level design tools
- **Export Builds**: Standalone game distribution

## Tips for Success

### 1. Start Small
- Begin with simple mechanics
- Add complexity gradually
- Focus on one feature at a time

### 2. Save Often
- Use the Save button frequently
- The editor auto-saves but manual saves are safer

### 3. Use the Console
- Add ctx.console.log() statements to debug
- Check the browser's Developer Tools for output

### 4. Learn by Experimenting
- Try different component combinations
- Modify the sample scripts
- See what happens when you change values

### 5. Think in Components
- Break complex objects into simple components
- Reuse components across different entities
- Keep scripts focused on single responsibilities

## Need Help?

### Debugging
- Check the browser's Developer Console for errors
- Use ctx.console.log() to trace script execution
- Verify component types and property names

### Performance
- Avoid heavy operations in onUpdate()
- Use onFixedUpdate() for physics calculations
- Keep entity counts reasonable while learning

### Best Practices
- Use meaningful names for entities and scripts
- Comment your code for future reference
- Test changes incrementally

---

## 🎉 Ready to Create?

You now have everything you need to start building your dream game! The engine provides a solid foundation with ECS architecture, visual editing, and powerful scripting capabilities.

Remember: every great game started with a simple idea and someone willing to learn and experiment. Your game development journey starts now!

**Happy coding, and welcome to game development!** 🚀