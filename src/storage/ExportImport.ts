import * as vscode from 'vscode';
import { StorageManager } from './StorageManager';
import { Logger } from '../utils/Logger';

export class ExportImport {
  constructor(private storage: StorageManager) {}

  async exportProgress(): Promise<void> {
    try {
      const data = await this.storage.exportProgress();
      const uri = await vscode.window.showSaveDialog({
        defaultUri: vscode.Uri.file('codesensei-progress.json'),
        filters: { 'JSON': ['json'] },
      });

      if (uri) {
        await vscode.workspace.fs.writeFile(uri, Buffer.from(data, 'utf-8'));
        vscode.window.showInformationMessage('CodeSensei: Progress exported successfully!');
      }
    } catch (error) {
      Logger.error('Failed to export progress', error);
      vscode.window.showErrorMessage('CodeSensei: Failed to export progress.');
    }
  }

  async importProgress(): Promise<void> {
    try {
      const uris = await vscode.window.showOpenDialog({
        canSelectMany: false,
        filters: { 'JSON': ['json'] },
      });

      if (uris && uris.length > 0) {
        const data = await vscode.workspace.fs.readFile(uris[0]);
        const json = Buffer.from(data).toString('utf-8');
        await this.storage.importProgress(json);
        vscode.window.showInformationMessage('CodeSensei: Progress imported successfully!');
      }
    } catch (error) {
      Logger.error('Failed to import progress', error);
      vscode.window.showErrorMessage('CodeSensei: Failed to import progress. Invalid file format.');
    }
  }
}
