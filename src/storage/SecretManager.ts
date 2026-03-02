import * as vscode from 'vscode';
import { ProviderName } from '../types';

const KEY_PREFIX = 'codeSensei.apiKey';

export class SecretManager {
  constructor(private context: vscode.ExtensionContext) {}

  async getApiKey(provider: ProviderName): Promise<string | undefined> {
    return this.context.secrets.get(`${KEY_PREFIX}.${provider}`);
  }

  async setApiKey(provider: ProviderName, key: string): Promise<void> {
    await this.context.secrets.store(`${KEY_PREFIX}.${provider}`, key);
  }

  async deleteApiKey(provider: ProviderName): Promise<void> {
    await this.context.secrets.delete(`${KEY_PREFIX}.${provider}`);
  }

  async promptForApiKey(provider: ProviderName): Promise<string | undefined> {
    const key = await vscode.window.showInputBox({
      prompt: `Enter your ${provider} API key`,
      password: true,
      placeHolder: provider === 'anthropic' ? 'sk-ant-...' : 'sk-...',
      ignoreFocusOut: true,
    });

    if (key) {
      await this.setApiKey(provider, key);
    }

    return key;
  }
}
