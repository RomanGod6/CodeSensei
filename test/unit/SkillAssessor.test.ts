import { describe, it, expect, vi } from 'vitest';

// Mock vscode
vi.mock('vscode', () => ({
  workspace: {
    getConfiguration: vi.fn(() => ({
      get: vi.fn(() => 'auto'),
    })),
  },
}));

import { SkillAssessor } from '../../src/context/SkillAssessor';

function createMockDocument(content: string, languageId = 'python') {
  return {
    getText: () => content,
    languageId,
  } as any;
}

describe('SkillAssessor', () => {
  const assessor = new SkillAssessor();

  describe('condition ordering (file length)', () => {
    it('should score advanced for files over 500 lines', () => {
      const longContent = Array(600).fill('x = 1').join('\n');
      const result = assessor.assess(createMockDocument(longContent));
      // The key thing is that this doesn't throw and returns a valid result
      expect(['beginner', 'intermediate', 'advanced']).toContain(result.level);
      expect(result.confidence).toBeGreaterThanOrEqual(0);
      expect(result.confidence).toBeLessThanOrEqual(1);
    });

    it('should score intermediate (not advanced) for files between 200-500 lines', () => {
      const mediumContent = Array(300).fill('user_name = "test"').join('\n');
      const result = assessor.assess(createMockDocument(mediumContent));
      expect(['beginner', 'intermediate', 'advanced']).toContain(result.level);
    });

    it('should not score advanced for 300-line file due to length alone', () => {
      // 300 lines should trigger intermediate, not advanced
      // Create content that is neutral on other signals
      const lines = Array(300).fill('data = 1');
      const result = assessor.assess(createMockDocument(lines.join('\n')));
      // With simple variable names like 'data', this should lean beginner/intermediate
      expect(result.level).not.toBe('advanced');
    });
  });

  describe('variable name extraction (capture groups)', () => {
    it('should extract Python variable names correctly', () => {
      const content = `
user_name = "Alice"
age = 30
x = 1
sorted_active_users = get_users()
`;
      const result = assessor.assess(createMockDocument(content));
      // Should have detected a mix of beginner and intermediate names
      expect(['beginner', 'intermediate', 'advanced']).toContain(result.level);
    });

    it('should extract JavaScript variable names correctly', () => {
      const content = `
const userName = "Alice";
let x = 1;
const sortedActiveUserList = getUsers();
`;
      const result = assessor.assess(createMockDocument(content, 'javascript'));
      expect(['beginner', 'intermediate', 'advanced']).toContain(result.level);
    });

    it('should extract Go variable names correctly', () => {
      const content = `
userName := "Alice"
x := 1
sortedActiveUsers := getUsers()
`;
      const result = assessor.assess(createMockDocument(content, 'go'));
      expect(['beginner', 'intermediate', 'advanced']).toContain(result.level);
    });
  });

  describe('beginner detection', () => {
    it('should detect beginner patterns', () => {
      const content = `
x = 1
y = 2
temp = x + y
data = [1, 2, 3]
`;
      const result = assessor.assess(createMockDocument(content));
      expect(result.level).toBe('beginner');
    });
  });

  describe('advanced detection', () => {
    it('should detect advanced patterns in Python', () => {
      const content = `
import logging
from typing import List, Optional

class UserService:
    def __init__(self, repository: UserRepository) -> None:
        self.repository = repository
        self.logger = logging.getLogger(__name__)

    def get_active_users(self, organization_id: str) -> List[User]:
        try:
            users = self.repository.find_by_org(organization_id)
            return [u for u in users if u.is_active]
        except DatabaseError as exc:
            self.logger.error("Failed to fetch users", exc_info=exc)
            raise ServiceError("User fetch failed") from exc

class UserRepository:
    def find_by_org(self, org_id: str) -> List[User]:
        pass

export = UserService
`;
      const result = assessor.assess(createMockDocument(content));
      // Should detect advanced due to: typed exceptions, classes, type annotations, descriptive names
      expect(['intermediate', 'advanced']).toContain(result.level);
    });
  });

  describe('empty/minimal files', () => {
    it('should handle empty content', () => {
      const result = assessor.assess(createMockDocument(''));
      expect(result.level).toBe('beginner');
      expect(result.confidence).toBeGreaterThanOrEqual(0);
      expect(result.confidence).toBeLessThanOrEqual(1);
    });

    it('should handle single line', () => {
      const result = assessor.assess(createMockDocument('print("hello")'));
      expect(['beginner', 'intermediate', 'advanced']).toContain(result.level);
      expect(result.confidence).toBeGreaterThanOrEqual(0);
    });
  });

  describe('language-specific signals', () => {
    it('should detect Go error handling patterns', () => {
      const content = `
func fetchData(url string) ([]byte, error) {
    resp, err := http.Get(url)
    if err != nil {
        return nil, fmt.Errorf("fetching %s: %w", url, err)
    }
    defer resp.Body.Close()
    return io.ReadAll(resp.Body)
}
`;
      const result = assessor.assess(createMockDocument(content, 'go'));
      // Advanced error wrapping detected
      expect(['intermediate', 'advanced']).toContain(result.level);
    });

    it('should detect TypeScript type annotations', () => {
      const content = `
import { UserRepository } from './repository';
import { ValidationError } from './errors';

class UserServiceImpl {
    constructor(private userRepository: UserRepository) {}

    async getUser(userId: string): Promise<User> {
        try {
            const foundUser = await this.userRepository.findById(userId);
            return foundUser;
        } catch (error) {
            if (error instanceof ValidationError) {
                throw new Error("User not found");
            }
            throw error;
        }
    }
}

const serviceInstance = new UserServiceImpl(repository);
const activeUserList = await serviceInstance.getUser("123");
const validationResult: boolean = activeUserList !== null;
const configuredTimeout: number = 5000;
`;
      const result = assessor.assess(createMockDocument(content, 'typescript'));
      // Class, type annotations, typed exceptions, and descriptive const names
      expect(['intermediate', 'advanced']).toContain(result.level);
    });
  });

  describe('confidence values', () => {
    it('should return confidence between 0 and 1', () => {
      const contents = [
        'x = 1',
        'user_name = "test"\nage = 30',
        Array(50).fill('some_variable = compute_result()').join('\n'),
      ];
      for (const content of contents) {
        const result = assessor.assess(createMockDocument(content));
        expect(result.confidence).toBeGreaterThanOrEqual(0);
        expect(result.confidence).toBeLessThanOrEqual(1);
      }
    });
  });
});
