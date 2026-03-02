import * as vscode from 'vscode';

export class Logger {
  private static outputChannel: vscode.OutputChannel | undefined;

  static initialize(): void {
    if (!Logger.outputChannel) {
      Logger.outputChannel = vscode.window.createOutputChannel('CodeSensei');
    }
  }

  static info(message: string, ...args: unknown[]): void {
    Logger.log('INFO', message, ...args);
  }

  static warn(message: string, ...args: unknown[]): void {
    Logger.log('WARN', message, ...args);
  }

  static error(message: string, ...args: unknown[]): void {
    Logger.log('ERROR', message, ...args);
  }

  static debug(message: string, ...args: unknown[]): void {
    Logger.log('DEBUG', message, ...args);
  }

  private static log(level: string, message: string, ...args: unknown[]): void {
    const timestamp = new Date().toISOString();
    const formatted = args.length > 0
      ? `[${timestamp}] [${level}] ${message} ${args.map(a => JSON.stringify(a)).join(' ')}`
      : `[${timestamp}] [${level}] ${message}`;

    Logger.outputChannel?.appendLine(formatted);

    if (level === 'ERROR') {
      console.error(formatted);
    }
  }

  static dispose(): void {
    Logger.outputChannel?.dispose();
  }
}
