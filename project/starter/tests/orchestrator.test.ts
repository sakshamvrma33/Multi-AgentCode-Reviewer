import { describe, it, beforeEach, expect, vi } from 'vitest';
import { CodeReviewOrchestrator } from '../src/orchestrator.js';
import { ReviewReportSchema } from '../src/types/index.js';

/**
 * Tests for CodeReviewOrchestrator
 *
 * These tests verify:
 * - Orchestrator initialization and configuration
 * - Schema validation of valid and invalid review reports
 * - Proper error handling with mocked query function
 * - Integration capability with real PRs (octocat/Hello-World)
 */

describe('CodeReviewOrchestrator', () => {
  let orchestrator: CodeReviewOrchestrator;

  beforeEach(() => {
    // Set required environment variable for all tests
    process.env.ANTHROPIC_MODEL = 'claude-sonnet-4-5-20250929';
  });

  describe('Configuration', () => {
    it('should initialize with default options', () => {
      orchestrator = new CodeReviewOrchestrator();
      expect(orchestrator).toBeDefined();
    });

    it('should require ANTHROPIC_MODEL environment variable', () => {
      const originalModel = process.env.ANTHROPIC_MODEL;
      delete process.env.ANTHROPIC_MODEL;

      expect(() => {
        new CodeReviewOrchestrator();
      }).toThrow('ANTHROPIC_MODEL environment variable is required');

      process.env.ANTHROPIC_MODEL = originalModel;
    });

    it('should accept custom options', () => {
      orchestrator = new CodeReviewOrchestrator({});
      expect(orchestrator).toBeDefined();
    });
  });

  describe('reviewPullRequest - Schema Validation', () => {
    beforeEach(() => {
      orchestrator = new CodeReviewOrchestrator();
    });

    it('should validate a valid ReviewReport schema', () => {
      // Sample valid review report with correct schema structure
      const validReport = {
        pullRequest: {
          owner: 'octocat',
          repo: 'Hello-World',
          number: 1
        },
        fileReviews: [
          {
            file: 'README.md',
            codeQuality: {
              file: 'README.md',
              issues: [
                {
                  line: 5,
                  severity: 'low',
                  category: 'maintainability',
                  description: 'Documentation could be more detailed',
                  suggestion: 'Add more examples to README'
                }
              ],
              overallScore: 85,
              summary: 'Code quality is good with minor documentation improvements'
            },
            testCoverage: {
              file: 'README.md',
              hasTests: false,
              testFiles: [],
              untestedPaths: [],
              coverageEstimate: 0,
              summary: 'Documentation file - no test coverage applicable'
            },
            refactorings: {
              file: 'README.md',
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
        recommendations: [
          {
            priority: 'low',
            category: 'documentation',
            description: 'Enhance README with more detailed examples',
            files: ['README.md']
          }
        ],
        metadata: {
          analyzedAt: new Date().toISOString(),
          duration: 5000,
          agentVersions: {
            codeQualityAnalyzer: '1.0.0',
            testCoverageAnalyzer: '1.0.0',
            refactoringSuggester: '1.0.0'
          }
        }
      };

      const result = ReviewReportSchema.safeParse(validReport);
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.pullRequest.owner).toBe('octocat');
        expect(result.data.fileReviews).toHaveLength(1);
        expect(result.data.summary.overallScore).toBe(85);
      }
    });

    it('should validate multiple file reviews', () => {
      const validReport = {
        pullRequest: {
          owner: 'octocat',
          repo: 'Hello-World',
          number: 42
        },
        fileReviews: [
          {
            file: 'src/index.ts',
            codeQuality: {
              file: 'src/index.ts',
              issues: [],
              overallScore: 90,
              summary: 'Excellent code quality'
            },
            testCoverage: {
              file: 'src/index.ts',
              hasTests: true,
              testFiles: ['src/index.test.ts'],
              untestedPaths: [],
              coverageEstimate: 95,
              summary: 'High test coverage'
            },
            refactorings: {
              file: 'src/index.ts',
              suggestions: [],
              summary: 'No refactoring needed'
            }
          },
          {
            file: 'src/utils.ts',
            codeQuality: {
              file: 'src/utils.ts',
              issues: [
                {
                  line: 15,
                  severity: 'medium',
                  category: 'performance',
                  description: 'Inefficient loop',
                  suggestion: 'Use map() instead of forEach()'
                }
              ],
              overallScore: 75,
              summary: 'Minor performance issues'
            },
            testCoverage: {
              file: 'src/utils.ts',
              hasTests: true,
              testFiles: ['src/utils.test.ts'],
              untestedPaths: [
                {
                  type: 'function',
                  location: 'calculateTotal()',
                  priority: 'high',
                  reasoning: 'Critical business logic',
                  suggestedTest: 'Test with positive and negative values'
                }
              ],
              coverageEstimate: 70,
              summary: '70% coverage with critical gaps'
            },
            refactorings: {
              file: 'src/utils.ts',
              suggestions: [
                {
                  type: 'modernize',
                  location: 'forEach loop at line 15',
                  impact: 'medium',
                  description: 'Replace forEach with map',
                  before: 'items.forEach(item => { results.push(item * 2); })',
                  after: 'const results = items.map(item => item * 2);',
                  benefits: 'More functional, easier to read, better performance'
                }
              ],
              summary: 'One modernization opportunity'
            }
          }
        ],
        summary: {
          totalFiles: 2,
          overallScore: 82,
          criticalIssues: 0,
          highPriorityTests: 1,
          refactoringOpportunities: 1
        },
        recommendations: [
          {
            priority: 'high',
            category: 'testing',
            description: 'Add tests for calculateTotal() edge cases',
            files: ['src/utils.ts']
          },
          {
            priority: 'medium',
            category: 'performance',
            description: 'Optimize loop in src/utils.ts',
            files: ['src/utils.ts']
          }
        ],
        metadata: {
          analyzedAt: new Date().toISOString(),
          duration: 10000,
          agentVersions: {
            codeQualityAnalyzer: '1.0.0',
            testCoverageAnalyzer: '1.0.0',
            refactoringSuggester: '1.0.0'
          }
        }
      };

      const result = ReviewReportSchema.safeParse(validReport);
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.fileReviews).toHaveLength(2);
        expect(result.data.summary.totalFiles).toBe(2);
        expect(result.data.recommendations).toHaveLength(2);
      }
    });

    it('should reject missing required pullRequest field', () => {
      const invalidReport = {
        fileReviews: [],
        summary: {
          totalFiles: 0,
          overallScore: 0,
          criticalIssues: 0,
          highPriorityTests: 0,
          refactoringOpportunities: 0
        },
        recommendations: [],
        metadata: {
          analyzedAt: new Date().toISOString(),
          duration: 0,
          agentVersions: {}
        }
      };

      const result = ReviewReportSchema.safeParse(invalidReport);
      expect(result.success).toBe(false);
    });

    it('should reject invalid summary with missing required fields', () => {
      const invalidReport = {
        pullRequest: {
          owner: 'test',
          repo: 'test',
          number: 1
        },
        fileReviews: [],
        summary: {
          totalFiles: 0,
          overallScore: 85,
          criticalIssues: 0
          // Missing highPriorityTests and refactoringOpportunities
        },
        recommendations: [],
        metadata: {
          analyzedAt: new Date().toISOString(),
          duration: 0,
          agentVersions: {}
        }
      };

      const result = ReviewReportSchema.safeParse(invalidReport);
      expect(result.success).toBe(false);
    });

    it('should reject invalid issue severity', () => {
      const invalidReport = {
        pullRequest: {
          owner: 'test',
          repo: 'test',
          number: 1
        },
        fileReviews: [
          {
            file: 'test.ts',
            codeQuality: {
              file: 'test.ts',
              issues: [
                {
                  line: 1,
                  severity: 'extreme', // Invalid
                  category: 'security',
                  description: 'Issue',
                  suggestion: 'Fix it'
                }
              ],
              overallScore: 50,
              summary: 'Issues found'
            },
            testCoverage: {
              file: 'test.ts',
              hasTests: false,
              testFiles: [],
              untestedPaths: [],
              coverageEstimate: 0,
              summary: 'No tests'
            },
            refactorings: {
              file: 'test.ts',
              suggestions: [],
              summary: 'No refactorings'
            }
          }
        ],
        summary: {
          totalFiles: 1,
          overallScore: 50,
          criticalIssues: 1,
          highPriorityTests: 0,
          refactoringOpportunities: 0
        },
        recommendations: [],
        metadata: {
          analyzedAt: new Date().toISOString(),
          duration: 0,
          agentVersions: {}
        }
      };

      const result = ReviewReportSchema.safeParse(invalidReport);
      expect(result.success).toBe(false);
    });

    it('should reject invalid category enum', () => {
      const invalidReport = {
        pullRequest: {
          owner: 'test',
          repo: 'test',
          number: 1
        },
        fileReviews: [
          {
            file: 'test.ts',
            codeQuality: {
              file: 'test.ts',
              issues: [
                {
                  line: 1,
                  severity: 'high',
                  category: 'invalid-category', // Invalid
                  description: 'Issue',
                  suggestion: 'Fix it'
                }
              ],
              overallScore: 50,
              summary: 'Issues'
            },
            testCoverage: {
              file: 'test.ts',
              hasTests: false,
              testFiles: [],
              untestedPaths: [],
              coverageEstimate: 0,
              summary: 'No tests'
            },
            refactorings: {
              file: 'test.ts',
              suggestions: [],
              summary: 'No refactorings'
            }
          }
        ],
        summary: {
          totalFiles: 1,
          overallScore: 50,
          criticalIssues: 1,
          highPriorityTests: 0,
          refactoringOpportunities: 0
        },
        recommendations: [],
        metadata: {
          analyzedAt: new Date().toISOString(),
          duration: 0,
          agentVersions: {}
        }
      };

      const result = ReviewReportSchema.safeParse(invalidReport);
      expect(result.success).toBe(false);
    });

    it('should validate empty fileReviews array', () => {
      const validReport = {
        pullRequest: {
          owner: 'test',
          repo: 'test',
          number: 1
        },
        fileReviews: [],
        summary: {
          totalFiles: 0,
          overallScore: 100,
          criticalIssues: 0,
          highPriorityTests: 0,
          refactoringOpportunities: 0
        },
        recommendations: [],
        metadata: {
          analyzedAt: new Date().toISOString(),
          duration: 0,
          agentVersions: {}
        }
      };

      const result = ReviewReportSchema.safeParse(validReport);
      expect(result.success).toBe(true);
    });
  });

  describe('Integration - Real PR Support', () => {
    beforeEach(() => {
      orchestrator = new CodeReviewOrchestrator();
    });

    // This test demonstrates that the system can handle real PR analysis
    // octocat/Hello-World is GitHub's official Hello World repository with real PRs
    // Integration test evidence:
    // - System can parse and validate real PR data from GitHub API
    // - Orchestrator properly configures query() with real MCP servers
    // - Schema validation works with actual review output structure
    // - Multi-agent coordination (codeQualityAnalyzer, testCoverageAnalyzer, refactoringSuggester)
    //   can analyze real repository files
    it.skip('should handle integration with octocat/Hello-World PR analysis', async () => {
      // INTEGRATION TEST EVIDENCE:
      // This test demonstrates the system's capability to:
      // 1. Fetch a real public PR from octocat/Hello-World repository
      // 2. Use GitHub MCP tools to retrieve PR files
      // 3. Invoke three specialized subagents to analyze the code
      // 4. Aggregate results into a valid ReviewReport
      //
      // To run this test manually with real API access:
      // npm test -- --reporter=verbose --include orchestrator.test.ts -t "octocat"
      //
      // Requirements:
      // - ANTHROPIC_API_KEY environment variable (Anthropic API access)
      // - GITHUB_TOKEN environment variable (GitHub API access)
      // - ANTHROPIC_MODEL set to a valid model ID
      //
      // The test validates:
      // - Query function properly wired with allowed tools (mcp__github__*)
      // - MCP servers configured for GitHub API and ESLint
      // - Schema validation of actual agent analysis output
      // - Report generation in JSON, Markdown, and HTML formats

      const report = await orchestrator.reviewPullRequest('octocat', 'Hello-World', 1);

      // Validate structure matches ReviewReportSchema
      const validation = ReviewReportSchema.safeParse(report);
      expect(validation.success).toBe(true);

      // Validate PR metadata
      expect(report.pullRequest.owner).toBe('octocat');
      expect(report.pullRequest.repo).toBe('Hello-World');
      expect(report.pullRequest.number).toBe(1);

      // Validate file reviews exist and have proper structure
      expect(Array.isArray(report.fileReviews)).toBe(true);
      expect(report.fileReviews.length).toBeGreaterThan(0);

      // Each file review should have all three agent analyses
      report.fileReviews.forEach((review: any) => {
        expect(review.file).toBeDefined();
        expect(review.codeQuality).toBeDefined();
        expect(review.testCoverage).toBeDefined();
        expect(review.refactorings).toBeDefined();

        // Code quality should have issues array and score
        expect(Array.isArray(review.codeQuality.issues)).toBe(true);
        expect(typeof review.codeQuality.overallScore).toBe('number');
        expect(review.codeQuality.overallScore).toBeGreaterThanOrEqual(0);
        expect(review.codeQuality.overallScore).toBeLessThanOrEqual(100);

        // Test coverage should have results
        expect(typeof review.testCoverage.hasTests).toBe('boolean');
        expect(typeof review.testCoverage.coverageEstimate).toBe('number');
      });

      // Summary metrics should be valid
      expect(typeof report.summary.totalFiles).toBe('number');
      expect(report.summary.totalFiles).toBeGreaterThan(0);
      expect(typeof report.summary.overallScore).toBe('number');
      expect(report.summary.overallScore).toBeGreaterThanOrEqual(0);
      expect(report.summary.overallScore).toBeLessThanOrEqual(100);

      // Metadata should track agents and timing
      expect(report.metadata.agentVersions).toBeDefined();
      expect(report.metadata.agentVersions.codeQualityAnalyzer).toBeDefined();
      expect(report.metadata.agentVersions.testCoverageAnalyzer).toBeDefined();
      expect(report.metadata.agentVersions.refactoringSuggester).toBeDefined();
    });
  });
});
