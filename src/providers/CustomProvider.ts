import { AnalysisRequest, AnalysisResponse } from '../types';
import { BaseProvider } from './ProviderAdapter';
import { Logger } from '../utils/Logger';

export class CustomProvider extends BaseProvider {
  name = 'custom';

  constructor(
    private apiKey: string,
    private endpoint: string,
    private model: string = 'default',
  ) {
    super();
  }

  async analyze(request: AnalysisRequest): Promise<AnalysisResponse> {
    try {
      const response = await fetch(this.endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.apiKey}`,
        },
        body: JSON.stringify({
          model: this.model,
          max_tokens: request.maxTokens,
          temperature: request.temperature,
          messages: [
            { role: 'system', content: request.systemPrompt },
            { role: 'user', content: request.contextPrompt },
          ],
        }),
      });

      if (!response.ok) {
        const errorBody = await response.text();
        throw new Error(`Custom provider API error ${response.status}: ${errorBody}`);
      }

      const data = await response.json() as {
        choices?: Array<{ message: { content: string } }>;
        content?: Array<{ text: string }>;
        message?: { content: string };
        usage?: { total_tokens: number };
      };

      // Support multiple response formats
      let content: string | undefined;
      if (data.choices?.[0]?.message?.content) {
        content = data.choices[0].message.content;
      } else if (data.content?.[0]?.text) {
        content = data.content[0].text;
      } else if (data.message?.content) {
        content = data.message.content;
      }

      if (!content) {
        throw new Error('No content in custom provider response');
      }

      const result = this.parseAIResponse(content);
      result.tokensUsed = data.usage?.total_tokens || 0;
      return result;
    } catch (error) {
      Logger.error('Custom provider analysis failed', error);
      throw error;
    }
  }

  async testConnection(): Promise<boolean> {
    try {
      const response = await fetch(this.endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.apiKey}`,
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
