import { AnalysisRequest, AnalysisResponse } from '../types';
import { BaseProvider } from './ProviderAdapter';
import { Logger } from '../utils/Logger';

const DEFAULT_MODEL = 'claude-sonnet-4-5-20250929';
const API_URL = 'https://api.anthropic.com/v1/messages';

export class AnthropicProvider extends BaseProvider {
  name = 'anthropic';

  constructor(
    private apiKey: string,
    private model: string = DEFAULT_MODEL,
  ) {
    super();
  }

  async analyze(request: AnalysisRequest): Promise<AnalysisResponse> {
    try {
      const response = await fetch(API_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': this.apiKey,
          'anthropic-version': '2023-06-01',
        },
        body: JSON.stringify({
          model: this.model,
          max_tokens: request.maxTokens,
          temperature: request.temperature,
          system: request.systemPrompt,
          messages: [
            {
              role: 'user',
              content: request.contextPrompt,
            },
          ],
        }),
      });

      if (!response.ok) {
        const errorBody = await response.text();
        throw new Error(`Anthropic API error ${response.status}: ${errorBody}`);
      }

      const data = await response.json() as {
        content: Array<{ type: string; text?: string }>;
        usage?: { input_tokens: number; output_tokens: number };
      };

      const textContent = data.content?.find((c: { type: string }) => c.type === 'text');
      if (!textContent?.text) {
        throw new Error('No text content in Anthropic response');
      }

      const result = this.parseAIResponse(textContent.text);
      result.tokensUsed = (data.usage?.input_tokens || 0) + (data.usage?.output_tokens || 0);
      return result;
    } catch (error) {
      Logger.error('Anthropic analysis failed', error);
      throw error;
    }
  }

  async testConnection(): Promise<boolean> {
    try {
      const response = await fetch(API_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': this.apiKey,
          'anthropic-version': '2023-06-01',
        },
        body: JSON.stringify({
          model: this.model,
          max_tokens: 10,
          messages: [{ role: 'user', content: 'Hello' }],
        }),
      });
      return response.ok;
    } catch {
      return false;
    }
  }
}
