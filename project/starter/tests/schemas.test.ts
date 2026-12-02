import { describe, it, expect } from 'vitest';
import { z } from 'zod';
import {
  CodeQualityResultSchema,
  TestCoverageResultSchema,
  RefactoringSuggestionSchema,
  CodeQualityResultJSONSchema,
  TestCoverageResultJSONSchema,
  RefactoringSuggestionJSONSchema
} from '../src/types/analysis-results';
import {
  ReviewReportSchema,
  ReviewReportJSONSchema
} from '../src/types/report-types';

describe('Zod Schemas', () => {
  describe('CodeQualityResultSchema', () => {
    it('should validate correct code quality results', () => {
      const validData = {
        file: 'src/index.ts',
        issues: [
          {
            line: 10,
            severity: 'high',
            category: 'security',
            description: 'SQL injection vulnerability',
            suggestion: 'Use parameterized queries'
          }
        ],
        overallScore: 75,
        summary: 'Found 1 security issue'
      };

      expect(() => CodeQualityResultSchema.parse(validData)).not.toThrow();
    });

    it('should reject invalid severity levels', () => {
      const invalidData = {
        file: 'src/index.ts',
        issues: [
          {
            line: 10,
            severity: 'extreme', // Invalid
            category: 'security',
            description: 'Issue',
            suggestion: 'Fix it'
          }
        ],
        overallScore: 75,
        summary: 'Summary'
      };

      expect(() => CodeQualityResultSchema.parse(invalidData)).toThrow();
    });

    it('should reject scores outside 0-100 range', () => {
      const invalidData = {
        file: 'src/index.ts',
        issues: [],
        overallScore: 150, // Invalid
        summary: 'Summary'
      };

      expect(() => CodeQualityResultSchema.parse(invalidData)).toThrow();
    });

    it('should validate empty issues array', () => {
      const validData = {
        file: 'src/index.ts',
        issues: [],
        overallScore: 100,
        summary: 'No issues found'
      };

      expect(() => CodeQualityResultSchema.parse(validData)).not.toThrow();
    });
  });

  describe('TestCoverageResultSchema', () => {
    it('should validate correct test coverage results', () => {
      const validData = {
        file: 'src/index.ts',
        hasTests: true,
        testFiles: ['src/index.test.ts'],
        untestedPaths: [
          {
            type: 'function',
            location: 'calculateTotal()',
            priority: 'high',
            reasoning: 'Critical business logic',
            suggestedTest: 'Test with positive and negative values'
          }
        ],
        coverageEstimate: 65,
        summary: '65% coverage, 2 functions need tests'
      };

      expect(() => TestCoverageResultSchema.parse(validData)).not.toThrow();
    });

    it('should validate when no tests exist', () => {
      const validData = {
        file: 'src/index.ts',
        hasTests: false,
        testFiles: [],
        untestedPaths: [],
        coverageEstimate: 0,
        summary: 'No test file found'
      };

      expect(() => TestCoverageResultSchema.parse(validData)).not.toThrow();
    });

    it('should reject invalid coverage percentage', () => {
      const invalidData = {
        file: 'src/index.ts',
        hasTests: true,
        testFiles: [],
        untestedPaths: [],
        coverageEstimate: 150, // Invalid
        summary: 'Summary'
      };

      expect(() => TestCoverageResultSchema.parse(invalidData)).toThrow();
    });
  });

  describe('RefactoringSuggestionSchema', () => {
    it('should validate correct refactoring suggestions', () => {
      const validData = {
        file: 'src/index.ts',
        suggestions: [
          {
            type: 'extract-function',
            location: 'lines 50-100',
            impact: 'high',
            description: 'Extract validation logic',
            before: 'if (x > 0 && x < 100) { ... }',
            after: 'if (isValidRange(x)) { ... }',
            benefits: 'Improves readability and reusability'
          }
        ],
        summary: 'Found 1 refactoring opportunity'
      };

      expect(() => RefactoringSuggestionSchema.parse(validData)).not.toThrow();
    });

    it('should validate empty suggestions array', () => {
      const validData = {
        file: 'src/index.ts',
        suggestions: [],
        summary: 'No refactoring needed'
      };

      expect(() => RefactoringSuggestionSchema.parse(validData)).not.toThrow();
    });

    it('should reject invalid suggestion type', () => {
      const invalidData = {
        file: 'src/index.ts',
        suggestions: [
          {
            type: 'delete-function', // Invalid
            location: 'lines 50-100',
            impact: 'high',
            description: 'Remove unused function',
            before: 'function unused() { }',
            after: '',
            benefits: 'Cleaner code'
          }
        ],
        summary: 'Summary'
      };

      expect(() => RefactoringSuggestionSchema.parse(invalidData)).toThrow();
    });
  });

  describe('ReviewReportSchema', () => {
    it('should validate correct complete review reports', () => {
      const validData = {
        pullRequest: {
          owner: 'octocat',
          repo: 'Hello-World',
          number: 1
        },
        fileReviews: [
          {
            file: 'src/index.ts',
            codeQuality: {
              file: 'src/index.ts',
              issues: [],
              overallScore: 85,
              summary: 'Good code quality'
            },
            testCoverage: {
              file: 'src/index.ts',
              hasTests: true,
              testFiles: ['src/index.test.ts'],
              untestedPaths: [],
              coverageEstimate: 90,
              summary: 'High coverage'
            },
            refactorings: {
              file: 'src/index.ts',
              suggestions: [],
              summary: 'No refactoring needed'
            }
          }
        ],
        summary: {
          totalFiles: 1,
          overallScore: 85,
          criticalIssues: 0,
          highPriorityTests: 0,
          refactoringOpportunities: 0
        },
        recommendations: [],
        metadata: {
          analyzedAt: new Date().toISOString(),
          duration: 1000,
          agentVersions: { codeQualityAnalyzer: '1.0.0' }
        }
      };

      expect(() => ReviewReportSchema.parse(validData)).not.toThrow();
    });

    it('should validate reports with recommendations', () => {
      const validData = {
        pullRequest: {
          owner: 'udacity',
          repo: 'cd14715-simple-todo-app',
          number: 2
        },
        fileReviews: [],
        summary: {
          totalFiles: 0,
          overallScore: 0,
          criticalIssues: 1,
          highPriorityTests: 2,
          refactoringOpportunities: 1
        },
        recommendations: [
          {
            priority: 'critical',
            category: 'Security',
            description: 'SQL injection vulnerability found',
            files: ['src/database.ts']
          }
        ],
        metadata: {
          analyzedAt: new Date().toISOString(),
          duration: 5000,
          agentVersions: {}
        }
      };

      expect(() => ReviewReportSchema.parse(validData)).not.toThrow();
    });
  });

  describe('JSON Schema Exports', () => {
    it('should export valid JSON schema for CodeQualityResult', () => {
      expect(CodeQualityResultJSONSchema).toBeDefined();
      expect(typeof CodeQualityResultJSONSchema).toBe('object');
      expect(CodeQualityResultJSONSchema).toHaveProperty('type');
    });

    it('should export valid JSON schema for TestCoverageResult', () => {
      expect(TestCoverageResultJSONSchema).toBeDefined();
      expect(typeof TestCoverageResultJSONSchema).toBe('object');
      expect(TestCoverageResultJSONSchema).toHaveProperty('type');
    });

    it('should export valid JSON schema for RefactoringSuggestion', () => {
      expect(RefactoringSuggestionJSONSchema).toBeDefined();
      expect(typeof RefactoringSuggestionJSONSchema).toBe('object');
      expect(RefactoringSuggestionJSONSchema).toHaveProperty('type');
    });

    it('should export valid JSON schema for ReviewReport', () => {
      expect(ReviewReportJSONSchema).toBeDefined();
      expect(typeof ReviewReportJSONSchema).toBe('object');
      expect(ReviewReportJSONSchema).toHaveProperty('type');
    });

    it('should mark required fields in JSON schema', () => {
      // ReviewReport should have required fields defined
      expect(ReviewReportJSONSchema).toHaveProperty('required');
      const required = (ReviewReportJSONSchema as Record<string, unknown>).required as string[];
      expect(required).toContain('pullRequest');
      expect(required).toContain('fileReviews');
      expect(required).toContain('summary');
      expect(required).toContain('recommendations');
      expect(required).toContain('metadata');
    });
  });

  describe('Edge Cases', () => {
    it('should handle boundary values for scores', () => {
      const minScore = {
        file: 'src/index.ts',
        issues: [],
        overallScore: 0,
        summary: 'Score boundary'
      };
      expect(() => CodeQualityResultSchema.parse(minScore)).not.toThrow();

      const maxScore = {
        file: 'src/index.ts',
        issues: [],
        overallScore: 100,
        summary: 'Score boundary'
      };
      expect(() => CodeQualityResultSchema.parse(maxScore)).not.toThrow();
    });

    it('should handle boundary values for coverage', () => {
      const noCoverage = {
        file: 'src/index.ts',
        hasTests: false,
        testFiles: [],
        untestedPaths: [],
        coverageEstimate: 0,
        summary: 'No coverage'
      };
      expect(() => TestCoverageResultSchema.parse(noCoverage)).not.toThrow();

      const fullCoverage = {
        file: 'src/index.ts',
        hasTests: true,
        testFiles: ['test.ts'],
        untestedPaths: [],
        coverageEstimate: 100,
        summary: 'Full coverage'
      };
      expect(() => TestCoverageResultSchema.parse(fullCoverage)).not.toThrow();
    });

    it('should require all enum values for severity', () => {
      const severities: Array<'critical' | 'high' | 'medium' | 'low' | 'info'> = [
        'critical',
        'high',
        'medium',
        'low',
        'info'
      ];

      severities.forEach(severity => {
        const data = {
          file: 'src/index.ts',
          issues: [
            {
              line: 10,
              severity,
              category: 'security',
              description: 'Issue',
              suggestion: 'Fix'
            }
          ],
          overallScore: 50,
          summary: 'Test'
        };
        expect(() => CodeQualityResultSchema.parse(data)).not.toThrow();
      });
    });
  });
});
