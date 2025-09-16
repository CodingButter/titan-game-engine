import React, { useRef, useEffect } from 'react';
import * as monaco from 'monaco-editor';
import { useTheme } from '../contexts/ThemeContext';

// Monaco configuration is done in main.tsx via monaco-setup.ts
const configureMonaco = (): void => {

  // Add comprehensive script template snippets
  monaco.languages.registerCompletionItemProvider('typescript', {
    provideCompletionItems: (model, position) => {
      const suggestions = [
        {
          label: 'script-template',
          kind: monaco.languages.CompletionItemKind.Snippet,
          insertText: `import { ScriptHooks, ScriptContext, TransformComponent } from 'game-engine';

export const script: ScriptHooks = {
  onInit(ctx: ScriptContext) {
    // Initialize component
    ctx.console.log('Script initialized for', ctx.entity.name);
  },

  onUpdate(ctx: ScriptContext) {
    // Update logic (called every frame)
    const transform = ctx.entity.getComponent<TransformComponent>('Transform');
    if (transform) {
      // Update transform here
    }
  },

  onDestroy(ctx: ScriptContext) {
    // Cleanup
    ctx.console.log('Script destroyed for', ctx.entity.name);
  }
};`,
          documentation: 'Basic script template with lifecycle hooks'
        },
        {
          label: 'movement-controller',
          kind: monaco.languages.CompletionItemKind.Snippet,
          insertText: `import { ScriptHooks, ScriptContext, TransformComponent } from 'game-engine';

export const script: ScriptHooks = {
  private speed = 200;

  onUpdate(ctx: ScriptContext) {
    const transform = ctx.entity.getComponent<TransformComponent>('Transform');
    if (!transform) return;

    const moveX = ctx.input.getAxis('Horizontal');
    const moveY = ctx.input.getAxis('Vertical');

    // WASD/Arrow key movement
    if (ctx.input.isKeyPressed(ctx.input.Keys.A)) {
      transform.position.x -= this.speed * ctx.deltaTime;
    }
    if (ctx.input.isKeyPressed(ctx.input.Keys.D)) {
      transform.position.x += this.speed * ctx.deltaTime;
    }
    if (ctx.input.isKeyPressed(ctx.input.Keys.W)) {
      transform.position.y -= this.speed * ctx.deltaTime;
    }
    if (ctx.input.isKeyPressed(ctx.input.Keys.S)) {
      transform.position.y += this.speed * ctx.deltaTime;
    }
  }
};`,
          documentation: 'Movement controller with WASD controls'
        },
        {
          label: 'collision-handler',
          kind: monaco.languages.CompletionItemKind.Snippet,
          insertText: `import { ScriptHooks, ScriptContext, Entity, CollisionEvent } from 'game-engine';

export const script: ScriptHooks = {
  onCollisionEnter(ctx: ScriptContext, other: Entity, event: CollisionEvent) {
    ctx.console.log(\`Collision started with \${other.name}\`);
    ctx.debug.drawCircle(event.data.point, 10, { r: 1, g: 0, b: 0, a: 1 }, 2);
  },

  onCollisionExit(ctx: ScriptContext, other: Entity) {
    ctx.console.log(\`Collision ended with \${other.name}\`);
  },

  onTriggerEnter(ctx: ScriptContext, other: Entity) {
    ctx.console.log(\`Entered trigger: \${other.name}\`);
  }
};`,
          documentation: 'Collision and trigger detection handlers'
        },
        {
          label: 'player-controller',
          kind: monaco.languages.CompletionItemKind.Snippet,
          insertText: `import { ScriptHooks, ScriptContext, TransformComponent, Entity } from 'game-engine';

export const script: ScriptHooks = {
  private speed = 300;
  private jumpForce = 500;
  private isGrounded = false;
  private health = 100;

  onInit(ctx: ScriptContext) {
    ctx.console.log('Player controller initialized');
  },

  onUpdate(ctx: ScriptContext) {
    const transform = ctx.entity.getComponent<TransformComponent>('Transform');
    if (!transform) return;

    // Horizontal movement
    let moveX = 0;
    if (ctx.input.isKeyPressed(ctx.input.Keys.A)) moveX -= 1;
    if (ctx.input.isKeyPressed(ctx.input.Keys.D)) moveX += 1;

    transform.position.x += moveX * this.speed * ctx.deltaTime;

    // Jumping
    if (ctx.input.isKeyDown(ctx.input.Keys.SPACE) && this.isGrounded) {
      // Apply jump force (requires physics)
      ctx.console.log('Jump!');
      this.isGrounded = false;
    }

    // Shooting
    if (ctx.input.isMouseButtonDown(0)) {
      this.shoot(ctx);
    }
  },

  shoot(ctx: ScriptContext) {
    const mousePos = ctx.input.getMouseWorldPosition();
    ctx.audio.playSound('shoot-sound', 0.5);
    ctx.debug.drawLine(ctx.entity.getComponent<TransformComponent>('Transform')!.position, mousePos);
  },

  onCollisionEnter(ctx: ScriptContext, other: Entity) {
    if (other.tags.includes('ground')) {
      this.isGrounded = true;
    }
    if (other.tags.includes('enemy')) {
      this.takeDamage(ctx, 10);
    }
  },

  onCollisionExit(ctx: ScriptContext, other: Entity) {
    if (other.tags.includes('ground')) {
      this.isGrounded = false;
    }
  },

  takeDamage(ctx: ScriptContext, amount: number) {
    this.health -= amount;
    ctx.console.log(\`Health: \${this.health}\`);
    if (this.health <= 0) {
      ctx.world.destroyEntity(ctx.entity);
    }
  }
};`,
          documentation: 'Complete player controller with movement, jumping, and health'
        }
      ];

      return { suggestions };
    }
  });
};

interface MonacoEditorProps {
  value: string;
  onChange: (value: string) => void;
  language?: string;
  theme?: string;
  height?: number;
  readOnly?: boolean;
}

export function MonacoEditor({
  value,
  onChange,
  language = 'typescript',
  theme,
  height = 400,
  readOnly = false
}: MonacoEditorProps): React.JSX.Element {
  const editorRef = useRef<HTMLDivElement>(null);
  const editorInstanceRef = useRef<monaco.editor.IStandaloneCodeEditor | null>(null);
  const { isDark } = useTheme();

  const currentTheme = theme || (isDark ? 'vs-dark' : 'vs');

  useEffect(() => {
    if (editorRef.current) {
      // Register snippet providers
      configureMonaco();

      /**
       * Create a model with proper TypeScript file URI for IntelliSense
       * Documentation: https://microsoft.github.io/monaco-editor/typedoc/classes/editor.model.html
       *
       * CRITICAL: The URI must have a .ts extension for the TypeScript language service to activate
       * Using file:// protocol ensures proper module resolution with our addExtraLib definitions
       * Without the .ts extension, IntelliSense will not work even if language is set to 'typescript'
       */
      const modelUri = monaco.Uri.parse(`file:///script_${Date.now()}.ts`);

      // Check if model already exists and dispose it
      const existingModel = monaco.editor.getModel(modelUri);
      if (existingModel) {
        existingModel.dispose();
      }

      // Create the model with TypeScript language
      const model = monaco.editor.createModel(
        value,
        'typescript', // Force TypeScript language
        modelUri
      );

      // Manually trigger validation to ensure types are loaded
      monaco.editor.setModelLanguage(model, 'typescript');

      // Create editor instance
      editorInstanceRef.current = monaco.editor.create(editorRef.current, {
        model,
        theme: currentTheme,
        readOnly,
        minimap: { enabled: false },
        scrollBeyondLastLine: false,
        fontSize: 14,
        lineNumbers: 'on',
        automaticLayout: true,
        wordWrap: 'on',
        tabSize: 2,
        insertSpaces: true,
        folding: true,
        bracketPairColorization: { enabled: true },
        suggest: {
          showKeywords: true,
          showSnippets: true,
          showClasses: true,
          showFunctions: true,
          showVariables: true,
          showInterfaces: true,
          showModules: true,
          showProperties: true,
          showEvents: true,
          showOperators: true,
          showUnits: true,
          showValues: true,
          showConstants: true,
          showEnums: true,
          showEnumMembers: true,
          showStructs: true,
          showTypeParameters: true,
          insertMode: 'insert',
          snippetsPreventQuickSuggestions: false
        },
        quickSuggestions: {
          other: true,
          comments: false,
          strings: false
        },
        parameterHints: {
          enabled: true,
          cycle: true
        },
        suggestOnTriggerCharacters: true,
        acceptSuggestionOnCommitCharacter: true,
        acceptSuggestionOnEnter: 'on',
        wordBasedSuggestions: false,
        suggestSelection: 'first',
        tabCompletion: 'on',
        // Force full width
        dimension: {
          width: editorRef.current.clientWidth,
          height: height
        }
      });

      // Listen for content changes
      editorInstanceRef.current.onDidChangeModelContent(() => {
        if (editorInstanceRef.current) {
          const newValue = editorInstanceRef.current.getValue();
          onChange(newValue);
        }
      });

      // Set up IntelliSense trigger on typing
      editorInstanceRef.current.onDidChangeModelContent((e) => {
        const model = editorInstanceRef.current?.getModel();
        if (!model) return;

        // Get the current position
        const position = editorInstanceRef.current.getPosition();
        if (!position) return;

        // Get the text before cursor
        const textUntilPosition = model.getValueInRange({
          startLineNumber: position.lineNumber,
          startColumn: 1,
          endLineNumber: position.lineNumber,
          endColumn: position.column
        });

        // If user just typed 'ctx.' trigger suggestions
        if (textUntilPosition.endsWith('ctx.')) {
          setTimeout(() => {
            editorInstanceRef.current?.trigger('', 'editor.action.triggerSuggest', {});
          }, 10);
        }
      });

      // Force trigger IntelliSense on mount for better discoverability
      setTimeout(() => {
        if (editorInstanceRef.current) {
          // Focus the editor first
          editorInstanceRef.current.focus();
          // Then trigger suggestions
          editorInstanceRef.current.trigger('', 'editor.action.triggerSuggest', {});
        }
      }, 250);

      return () => {
        if (model) {
          model.dispose();
        }
        if (editorInstanceRef.current) {
          editorInstanceRef.current.dispose();
        }
      };
    }
  }, []);

  // Update editor value when prop changes
  useEffect(() => {
    if (editorInstanceRef.current) {
      const model = editorInstanceRef.current.getModel();
      if (model && model.getValue() !== value) {
        model.setValue(value);
      }
    }
  }, [value]);

  // Update editor options when props change
  useEffect(() => {
    if (editorInstanceRef.current) {
      editorInstanceRef.current.updateOptions({ readOnly });
    }
  }, [readOnly]);

  // Update theme when dark mode changes
  useEffect(() => {
    if (editorInstanceRef.current) {
      monaco.editor.setTheme(currentTheme);
    }
  }, [currentTheme]);

  // Update layout on height change
  useEffect(() => {
    if (editorInstanceRef.current) {
      editorInstanceRef.current.layout({ width: editorRef.current?.clientWidth || 0, height });
    }
  }, [height]);

  return (
    <div
      ref={editorRef}
      style={{
        height: `${height}px`,
        width: '100%',
        minWidth: '100%',
        display: 'block'
      }}
      className="border border-gray-300 dark:border-gray-700 rounded w-full block"
    />
  );
}