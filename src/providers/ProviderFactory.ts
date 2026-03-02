import * as vscode from 'vscode';
import { AIProvider, ProviderName } from '../types';
import { AnthropicProvider } from './AnthropicProvider';
import { OpenAIProvider } from './OpenAIProvider';
import { OllamaProvider } from './OllamaProvider';
import { CustomProvider } from './CustomProvider';
import { SecretManager } from '../storage/SecretManager';
import { Logger } from '../utils/Logger';

export class ProviderFactory {
  static async create(secrets: SecretManager): Promise<AIProvider | null> {
    const config = vscode.workspace.getConfiguration('codeSensei');
    const providerName = config.get<ProviderName>('provider', 'anthropic');
    const model = config.get<string>('model', '');

    switch (providerName) {
      case 'anthropic': {
        const apiKey = await secrets.getApiKey('anthropic');
        if (!apiKey) {
          Logger.warn('No Anthropic API key configured');
          return null;
        }
        return new AnthropicProvider(apiKey, model || undefined);
      }

      case 'openai': {
        const apiKey = await secrets.getApiKey('openai');
        if (!apiKey) {
          Logger.warn('No OpenAI API key configured');
          return null;
        }
        return new OpenAIProvider(apiKey, model || undefined);
      }

      case 'ollama': {
        const endpoint = config.get<string>('ollamaEndpoint', 'http://localhost:11434');
        return new OllamaProvider(endpoint, model || undefined);
      }

      case 'custom': {
        const endpoint = config.get<string>('customEndpoint', '');
        if (!endpoint) {
          Logger.warn('No custom endpoint configured');
          return null;
        }
        const apiKey = await secrets.getApiKey('custom') || '';
        return new CustomProvider(apiKey, endpoint, model || undefined);
      }

      default:
        Logger.error(`Unknown provider: ${providerName}`);
        return null;
    }
  }
}
