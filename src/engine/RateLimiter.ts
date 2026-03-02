import * as vscode from 'vscode';

export class RateLimiter {
  private callTimestamps: number[] = [];
  private readonly windowMs = 60000; // 1 minute window
  private readonly maxCallsPerMinute = 10;
  private sessionCalls = 0;

  canProceed(): boolean {
    const config = vscode.workspace.getConfiguration('codeSensei');
    const maxPerSession = config.get<number>('maxHintsPerSession', 20);

    if (this.sessionCalls >= maxPerSession) {
      return false;
    }

    this.cleanOldTimestamps();
    return this.callTimestamps.length < this.maxCallsPerMinute;
  }

  recordCall(): void {
    this.callTimestamps.push(Date.now());
    this.sessionCalls++;
  }

  getSessionCallCount(): number {
    return this.sessionCalls;
  }

  resetSession(): void {
    this.sessionCalls = 0;
    this.callTimestamps = [];
  }

  private cleanOldTimestamps(): void {
    const cutoff = Date.now() - this.windowMs;
    this.callTimestamps = this.callTimestamps.filter(t => t > cutoff);
  }
}
