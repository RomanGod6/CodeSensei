import { AnalysisRequest, AnalysisResponse } from '../types';
import { BaseProvider } from './ProviderAdapter';
import { Logger } from '../utils/Logger';

const DEFAULT_MODEL = 'llama3';

export class OllamaProvider extends BaseProvider {
  name = 'ollama';

  constructor(
    private endpoint: string = 'http://localhost:11434',
    private model: string = DEFAULT_MODEL,
  ) {
    super();
  }

  async analyze(request: AnalysisRequest): Promise<AnalysisResponse> {
    try {
      const response = await fetch(`${this.endpoint}/api/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: this.model,
          messages: [
            { role: 'system', content: request.systemPrompt },
            { role: 'user', content: request.contextPrompt },
          ],
          stream: false,
          format: 'json',
          options: {
            temperature: request.temperature,
            num_predict: request.maxTokens,
          },
        }),
      });

      if (!response.ok) {
        const errorBody = await response.text();
        throw new Error(`Ollama API error ${response.status}: ${errorBody}`);
      }

      const data = await response.json() as {
        message?: { content: string };
        eval_count?: number;
        prompt_eval_count?: number;
      };

      const content = data.message?.content;
      if (!content) {
        throw new Error('No content in Ollama response');
      }

      const result = this.parseAIResponse(content);
      result.tokensUsed = (data.eval_count || 0) + (data.prompt_eval_count || 0);
      return result;
    } catch (error) {
      Logger.error('Ollama analysis failed', error);
      throw error;
    }
  }

  async testConnection(): Promise<boolean> {
    try {
      const response = await fetch(`${this.endpoint}/api/tags`);
      return response.ok;
    } catch {
      return false;
    }
  }
}
