import { defineConfig } from 'vite';
import dts from 'vite-plugin-dts';

export default defineConfig({
  plugins: [
    dts({
      include: ['src/**/*'],
      exclude: ['**/*.test.ts', '**/*.spec.ts']
    })
  ],
  build: {
    lib: {
      entry: './src/index.ts',
      name: 'GameEngine',
      fileName: 'index',
      formats: ['es']
    },
    rollupOptions: {
      external: ['zod', 'imgui-js', 'monaco-editor'],
      output: {
        globals: {
          'zod': 'Zod',
          'imgui-js': 'ImGui',
          'monaco-editor': 'Monaco'
        }
      }
    },
    sourcemap: true,
    target: 'es2022'
  },
  resolve: {
    alias: {
      '@game-engine/engine': './packages/engine/src',
      '@game-engine/editor': './packages/editor/src',
      '@game-engine/shared': './packages/shared/src',
      '@game-engine/tools': './packages/tools/src'
    }
  }
});