import * as vscode from 'vscode';
import { TriggerManager } from './triggers/TriggerManager';
import { AnalysisEngine } from './engine/AnalysisEngine';
import { ProviderFactory } from './providers/ProviderFactory';
import { StorageManager } from './storage/StorageManager';
import { SecretManager } from './storage/SecretManager';
import { ExportImport } from './storage/ExportImport';
import { HintDecorator } from './rendering/HintDecorator';
import { SenseiHoverProvider } from './rendering/HoverProvider';
import { SenseiCodeLensProvider } from './rendering/CodeLensProvider';
import { StatusBarManager } from './rendering/StatusBarManager';
import { StuckDetector } from './context/StuckDetector';
import { IntentDetector } from './context/IntentDetector';
import { ProgressTracker } from './progress/ProgressTracker';
import { Logger } from './utils/Logger';
import { LanguageDetector } from './utils/LanguageDetector';
import { Hint } from './types';

let statusBar: StatusBarManager;
let triggerManager: TriggerManager;
let analysisEngine: AnalysisEngine;
let hintDecorator: HintDecorator;
let codeLensProvider: SenseiCodeLensProvider;
let stuckDetector: StuckDetector;
let progressTracker: ProgressTracker;
let intentDetector: IntentDetector;
let isActive = true;

export async function activate(context: vscode.ExtensionContext): Promise<void> {
  Logger.initialize();
  Logger.info('CodeSensei is activating...');

  // Initialize core services
  const storage = new StorageManager(context);
  const secrets = new SecretManager(context);
  const exportImport = new ExportImport(storage);

  // Initialize provider
  const provider = await ProviderFactory.create(secrets);

  // Initialize components (shared IntentDetector injected into AnalysisEngine)
  intentDetector = new IntentDetector();
  analysisEngine = new AnalysisEngine(provider, storage, intentDetector);
  triggerManager = new TriggerManager();
  hintDecorator = new HintDecorator();
  statusBar = new StatusBarManager();
  stuckDetector = new StuckDetector();
  progressTracker = new ProgressTracker(storage);
  codeLensProvider = new SenseiCodeLensProvider(hintDecorator);

  // Register hover provider
  const hoverProvider = new SenseiHoverProvider(hintDecorator);
  context.subscriptions.push(
    vscode.languages.registerHoverProvider('*', hoverProvider)
  );

  // Register code lens provider
  context.subscriptions.push(
    vscode.languages.registerCodeLensProvider('*', codeLensProvider)
  );

  // Core analysis loop: trigger -> analyze -> render
  triggerManager.onTrigger(async (event) => {
    if (!isActive) { return; }

    statusBar.setAnalyzing();

    const result = await analysisEngine.analyze(event);
    if (!result) { return; }

    // Render hints in the active editor
    const editor = vscode.window.activeTextEditor;
    if (editor && editor.document.uri.toString() === event.document.uri.toString()) {
      hintDecorator.applyHints(editor, result.hints);
      codeLensProvider.refresh();
    }

    // Handle stuck detection
    if (result.stuckNudge?.detected) {
      statusBar.showStuckNudge(result.stuckNudge.message);
    }

    // Track progress
    const { xpGained, newBadges } = await progressTracker.record(result);

    if (xpGained > 0) {
      statusBar.showXPGain(xpGained);
    }

    if (newBadges.length > 0) {
      vscode.window.showInformationMessage(
        `CodeSensei: New badge earned! ${newBadges.join(', ')}`
      );
    }
  });

  // Stuck detection
  stuckDetector.onStuck((signal) => {
    if (signal.isStuck && signal.reason) {
      statusBar.showStuckNudge(signal.reason);
    }
  });

  // Initialize triggers and stuck detector
  triggerManager.initialize();
  stuckDetector.initialize();

  // Update streak on activation
  await storage.updateStreak();

  // Register commands
  registerCommands(context, secrets, storage, exportImport);

  // Listen for configuration changes
  context.subscriptions.push(
    vscode.workspace.onDidChangeConfiguration(async (e) => {
      if (e.affectsConfiguration('codeSensei.provider') ||
          e.affectsConfiguration('codeSensei.model')) {
        const newProvider = await ProviderFactory.create(secrets);
        analysisEngine.setProvider(newProvider);
        if (newProvider) {
          Logger.info(`Provider changed to ${newProvider.name}`);
        } else {
          statusBar.setOffline();
        }
      }
    })
  );

  // Clear hints when switching editors
  context.subscriptions.push(
    vscode.window.onDidChangeActiveTextEditor(() => {
      codeLensProvider.refresh();
    })
  );

  // Add all to subscriptions for cleanup
  context.subscriptions.push(
    triggerManager,
    analysisEngine,
    hintDecorator,
    statusBar,
    stuckDetector,
    codeLensProvider,
  );

  // Show activation message on first install
  const hasLaunched = context.globalState.get<boolean>('codeSensei.hasLaunched');
  if (!hasLaunched) {
    const selection = await vscode.window.showInformationMessage(
      'Welcome to CodeSensei! Your AI coding mentor is ready. Set up an API key to get started.',
      'Set API Key',
      'Later'
    );
    if (selection === 'Set API Key') {
      vscode.commands.executeCommand('codeSensei.setApiKey');
    }
    await context.globalState.update('codeSensei.hasLaunched', true);
  }

  if (!provider) {
    statusBar.setOffline();
  }

  Logger.info('CodeSensei activated successfully');
}

function registerCommands(
  context: vscode.ExtensionContext,
  secrets: SecretManager,
  storage: StorageManager,
  exportImport: ExportImport,
): void {
  // Toggle active
  context.subscriptions.push(
    vscode.commands.registerCommand('codeSensei.toggleActive', () => {
      isActive = !isActive;
      triggerManager.setEnabled(isActive);
      statusBar.setActive(isActive);

      if (!isActive) {
        hintDecorator.clearAll();
        codeLensProvider.refresh();
      }

      vscode.window.showInformationMessage(
        `CodeSensei ${isActive ? 'activated' : 'paused'}`
      );
    })
  );

  // Set API key
  context.subscriptions.push(
    vscode.commands.registerCommand('codeSensei.setApiKey', async () => {
      const config = vscode.workspace.getConfiguration('codeSensei');
      const provider = config.get<string>('provider', 'anthropic');
      const key = await secrets.promptForApiKey(provider as import('./types').ProviderName);
      if (key) {
        const newProvider = await ProviderFactory.create(secrets);
        analysisEngine.setProvider(newProvider);
        if (newProvider) {
          const connected = await newProvider.testConnection();
          if (connected) {
            statusBar.setActive(true);
            vscode.window.showInformationMessage('CodeSensei: API key set and connection verified!');
          } else {
            vscode.window.showWarningMessage('CodeSensei: API key saved but connection test failed. Please check your key.');
          }
        }
      }
    })
  );

  // Set project goal
  context.subscriptions.push(
    vscode.commands.registerCommand('codeSensei.setProjectGoal', async () => {
      const goal = await vscode.window.showInputBox({
        prompt: 'What are you building? (e.g., "REST API with auth", "CLI parser")',
        placeHolder: 'Describe your project goal...',
      });
      if (goal) {
        intentDetector.setIntent(goal);
        vscode.window.showInformationMessage(`CodeSensei: Got it! I'll tailor my hints for: ${goal}`);
      }
    })
  );

  // Show progress
  context.subscriptions.push(
    vscode.commands.registerCommand('codeSensei.showProgress', async () => {
      const progress = progressTracker.getProgress();
      const levelInfo = progressTracker.getCurrentLevel();

      const lines: string[] = [
        `Level: ${levelInfo.level.title} (${levelInfo.level.level})`,
        `Total XP: ${levelInfo.xp}`,
        levelInfo.nextLevel
          ? `Next level: ${levelInfo.nextLevel.title} (${levelInfo.xpToNext} XP needed)`
          : 'Max level reached!',
        `Current streak: ${progress.currentStreak} days`,
        `Longest streak: ${progress.longestStreak} days`,
        `Badges: ${progress.badges.length}`,
        '',
        'Languages:',
      ];

      for (const [lang, langProgress] of Object.entries(progress.languages)) {
        const concepts = langProgress.conceptsLearned.filter(c => c.understood).length;
        lines.push(`  ${lang}: ${concepts} concepts learned, ${langProgress.xp} XP`);
      }

      const panel = vscode.window.createOutputChannel('CodeSensei Progress');
      panel.clear();
      panel.appendLine(lines.join('\n'));
      panel.show();
    })
  );

  // Clear hints
  context.subscriptions.push(
    vscode.commands.registerCommand('codeSensei.clearHints', () => {
      hintDecorator.clearAll();
      codeLensProvider.refresh();
      vscode.window.showInformationMessage('CodeSensei: All hints cleared');
    })
  );

  // Analyze current file
  context.subscriptions.push(
    vscode.commands.registerCommand('codeSensei.analyzeCurrentFile', async () => {
      const editor = vscode.window.activeTextEditor;
      if (!editor) {
        vscode.window.showWarningMessage('CodeSensei: No active editor');
        return;
      }

      statusBar.setAnalyzing();
      const result = await analysisEngine.analyze({
        type: 'manual',
        document: editor.document,
        timestamp: Date.now(),
      });

      if (result) {
        hintDecorator.applyHints(editor, result.hints);
        codeLensProvider.refresh();

        const { xpGained } = await progressTracker.record(result);
        if (xpGained > 0) {
          statusBar.showXPGain(xpGained);
        }

        vscode.window.showInformationMessage(
          `CodeSensei: Found ${result.hints.length} teaching moments!`
        );
      } else {
        vscode.window.showInformationMessage('CodeSensei: Your code looks great! Nothing to teach right now.');
      }
    })
  );

  // Export progress
  context.subscriptions.push(
    vscode.commands.registerCommand('codeSensei.exportProgress', () => {
      exportImport.exportProgress();
    })
  );

  // Import progress
  context.subscriptions.push(
    vscode.commands.registerCommand('codeSensei.importProgress', () => {
      exportImport.importProgress();
    })
  );

  // Toggle quiet mode
  context.subscriptions.push(
    vscode.commands.registerCommand('codeSensei.toggleQuietMode', async () => {
      const config = vscode.workspace.getConfiguration('codeSensei');
      const current = config.get<boolean>('quietMode', false);
      await config.update('quietMode', !current, true);
      vscode.window.showInformationMessage(
        `CodeSensei: Quiet mode ${!current ? 'enabled' : 'disabled'}`
      );
    })
  );

  // Dismiss hint (from hover panel)
  context.subscriptions.push(
    vscode.commands.registerCommand('codeSensei.dismissHint', async (args: { conceptId: string; language: string }) => {
      if (args?.conceptId) {
        const editor = vscode.window.activeTextEditor;
        const language = args.language === 'auto' && editor
          ? LanguageDetector.detect(editor.document)
          : args.language;

        const xp = await progressTracker.markUnderstood(language, args.conceptId);
        if (xp > 0) {
          statusBar.showXPGain(xp);
        }
      }
    })
  );

  // Mute category
  context.subscriptions.push(
    vscode.commands.registerCommand('codeSensei.muteCategory', async (args: { category: string }) => {
      if (args?.category) {
        const config = vscode.workspace.getConfiguration('codeSensei.hintCategories');
        const categoryMap: Record<string, string> = {
          performance: 'performance',
          concept: 'concepts',
          anti_pattern: 'antiPatterns',
          idiomatic: 'idiomatic',
          intent_nudge: 'intentNudge',
        };
        const settingKey = categoryMap[args.category];
        if (settingKey) {
          await config.update(settingKey, false, true);
          vscode.window.showInformationMessage(
            `CodeSensei: ${args.category} hints muted. Re-enable in settings.`
          );
        }
      }
    })
  );

  // Show hint detail (from CodeLens)
  context.subscriptions.push(
    vscode.commands.registerCommand('codeSensei.showHintDetail', (hint: Hint) => {
      if (!hint) { return; }

      const panel = vscode.window.createOutputChannel('CodeSensei Hint');
      panel.clear();
      panel.appendLine(`${hint.inlineText}`);
      panel.appendLine('');
      panel.appendLine(hint.hoverExplanation);

      if (hint.suggestedFixApproach) {
        panel.appendLine('');
        panel.appendLine(`Suggested approach: ${hint.suggestedFixApproach}`);
      }

      if (hint.deepDive) {
        panel.appendLine('');
        panel.appendLine('--- Deep Dive ---');
        panel.appendLine(hint.deepDive);
      }

      panel.show();
    })
  );

  // Show nudge
  context.subscriptions.push(
    vscode.commands.registerCommand('codeSensei.showNudge', () => {
      statusBar.hideStuckNudge();
      vscode.commands.executeCommand('codeSensei.analyzeCurrentFile');
    })
  );
}

export function deactivate(): void {
  Logger.info('CodeSensei deactivating...');
  Logger.dispose();
}
