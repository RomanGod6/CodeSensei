export class DiffExtractor {
  private previousContent = new Map<string, string>();

  getDiff(fileUri: string, currentContent: string): string {
    const previous = this.previousContent.get(fileUri);
    this.previousContent.set(fileUri, currentContent);

    if (!previous) {
      return '(first analysis of this file)';
    }

    const prevLines = previous.split('\n');
    const currLines = currentContent.split('\n');
    const diffs: string[] = [];

    const maxLines = Math.max(prevLines.length, currLines.length);
    let diffCount = 0;

    for (let i = 0; i < maxLines && diffCount < 50; i++) {
      const prevLine = prevLines[i] || '';
      const currLine = currLines[i] || '';

      if (prevLine !== currLine) {
        diffCount++;
        if (prevLine && !currLine) {
          diffs.push(`- ${i + 1}: ${prevLine}`);
        } else if (!prevLine && currLine) {
          diffs.push(`+ ${i + 1}: ${currLine}`);
        } else {
          diffs.push(`- ${i + 1}: ${prevLine}`);
          diffs.push(`+ ${i + 1}: ${currLine}`);
        }
      }
    }

    if (diffs.length === 0) {
      return '(no changes)';
    }

    return diffs.join('\n');
  }

  clear(fileUri?: string): void {
    if (fileUri) {
      this.previousContent.delete(fileUri);
    } else {
      this.previousContent.clear();
    }
  }
}
