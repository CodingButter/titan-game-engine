# Titan Game Engine

A powerful, modern TypeScript-based game engine with a visual editor, Entity-Component-System (ECS) architecture, and comprehensive development tools.

## Architecture

### Core Components

- **Engine** (`packages/engine`) - Core ECS runtime, systems, and rendering
- **Editor** (`packages/editor`) - IMGUI-based editor with dockable panels
- **Frontend** (`packages/frontend`) - React-based web application
- **Backend** (`packages/backend`) - Express API server for game/asset storage
- **Shared** (`packages/shared`) - Common types, schemas, and utilities
- **Tools** (`packages/tools`) - Build tools and code generation
- **Examples** (`packages/examples`) - Sample projects and demos

### Key Features

- **Data-Driven Design**: Everything defined through JSON schemas with Zod validation
- **Custom ECS**: High-performance archetype-based Entity-Component-System
- **Single JSON Save**: Complete project state in one canonical JSON file
- **In-Editor Scripting**: TypeScript/JavaScript with Monaco editor in sandboxed environments
- **Asset Management**: Upload and organize sprites, audio, models, and other game assets
- **Web-First**: Runs entirely in the browser with optional desktop export

## Getting Started

### Prerequisites

- Node.js 18+
- pnpm 8+

### Installation

```bash
# Install dependencies
pnpm install

# Start both backend and frontend in development mode
pnpm start

# Or start individually:
pnpm start:backend  # API server on http://localhost:3001
pnpm start:frontend # React app on http://localhost:5173
```

### Available Commands

```bash
# Development
pnpm dev              # Start all packages in dev mode
pnpm start:backend    # Start backend API server
pnpm start:frontend   # Start frontend React app

# Building
pnpm build            # Build all packages
pnpm clean            # Clean all build artifacts

# Code Quality
pnpm lint             # Lint all TypeScript code
pnpm typecheck        # Type check all packages
pnpm test             # Run tests across workspace
```

## API Endpoints

### Games
- `GET /api/games` - List all games
- `GET /api/games/:id` - Get specific game with full data
- `POST /api/games` - Create new game
- `PUT /api/games/:id` - Update game
- `DELETE /api/games/:id` - Delete game

### Assets
- `GET /api/assets` - List assets with filtering
- `GET /api/assets/:id` - Get asset metadata
- `POST /api/assets` - Upload new assets (multipart/form-data)
- `PUT /api/assets/:id` - Update asset metadata
- `DELETE /api/assets/:id` - Delete asset

## Project Structure

```
project/
├── packages/
│   ├── backend/        # Express API server
│   ├── frontend/       # React web application
│   ├── engine/         # Core ECS runtime
│   ├── editor/         # IMGUI editor components
│   ├── shared/         # Common types and schemas
│   ├── tools/          # Build and dev tools
│   └── examples/       # Sample projects
├── package.json        # Root workspace config
├── pnpm-workspace.yaml # pnpm workspace definition
└── tsconfig.json       # TypeScript configuration
```

## Technology Stack

- **TypeScript** - Strict typing throughout
- **React** - Frontend UI framework
- **Express** - Backend API server
- **SQLite** - Database for games and assets
- **Vite** - Fast build tool and dev server
- **Monaco Editor** - In-browser code editing
- **Zod** - Runtime type validation
- **Tailwind CSS** - Utility-first CSS framework

## Development Workflow

1. Games are stored as single JSON documents with complete project state
2. Assets (images, audio, etc.) are uploaded and managed separately
3. The editor provides a visual interface for game creation and editing
4. Scripts can be written in TypeScript/JavaScript with live reloading
5. Everything is validated with Zod schemas for type safety

## Contributing

This project follows strict TypeScript development practices:

- All data structures validated with Zod schemas
- ECS architecture prioritizes cache locality and deterministic behavior
- Editor integrates with IMGUI docking system
- Scripts run in sandboxed environments with capability-based security
- Code follows existing patterns and conventions

## Security

- Scripts execute in sandboxed Web Workers with SES lockdown
- File uploads restricted to common game asset types
- API includes CORS, Helmet, and input validation
- No direct filesystem or network access from scripts