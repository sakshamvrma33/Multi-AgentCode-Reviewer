import { ReviewReport } from './types/report-types';

/**
 * Mock orchestrator for demonstration purposes
 * Returns realistic sample data matching the ReviewReportSchema
 */
export class MockCodeReviewOrchestrator {
  async reviewPullRequest(
    owner: string,
    repo: string,
    prNumber: number
  ): Promise<ReviewReport> {
    // Simulate processing delay
    await new Promise(resolve => setTimeout(resolve, 2000));

    const mockReports: Record<number, ReviewReport> = {
      1: {
        pullRequest: { owner, repo, number: prNumber },
        fileReviews: [
          {
            file: 'src/fixtures/cleanCode.ts',
            codeQuality: {
              file: 'src/fixtures/cleanCode.ts',
              issues: [
                {
                  line: 15,
                  severity: 'low',
                  category: 'style',
                  description: 'Inconsistent indentation',
                  suggestion: 'Use consistent 2-space indentation'
                }
              ],
              overallScore: 92,
              summary: 'Well-structured code with minor style improvements'
            },
            testCoverage: {
              file: 'src/fixtures/cleanCode.ts',
              hasTests: true,
              testFiles: ['src/fixtures/cleanCode.test.ts'],
              untestedPaths: [],
              coverageEstimate: 95,
              summary: 'Excellent test coverage at 95%'
            },
            refactorings: {
              file: 'src/fixtures/cleanCode.ts',
              suggestions: [
                {
                  type: 'simplify',
                  location: 'lines 20-25',
                  impact: 'low',
                  description: 'Simplify conditional logic',
                  before: 'if (a && b) { return true; } else { return false; }',
                  after: 'return a && b;',
                  benefits: 'More concise and readable'
                }
              ],
              summary: 'One minor simplification opportunity'
            }
          }
        ],
        summary: {
          totalFiles: 1,
          overallScore: 92,
          criticalIssues: 0,
          highPriorityTests: 0,
          refactoringOpportunities: 1
        },
        recommendations: [
          {
            priority: 'low',
            category: 'Style',
            description: 'Apply minor formatting improvements for consistency',
            files: ['src/fixtures/cleanCode.ts']
          }
        ],
        metadata: {
          analyzedAt: new Date().toISOString(),
          duration: 2000,
          agentVersions: {
            codeQualityAnalyzer: '1.0.0',
            testCoverageAnalyzer: '1.0.0',
            refactoringSuggester: '1.0.0'
          }
        }
      },
      2: {
        pullRequest: { owner, repo, number: prNumber },
        fileReviews: [
          {
            file: 'src/components/SearchBar.ts',
            codeQuality: {
              file: 'src/components/SearchBar.ts',
              issues: [
                {
                  line: 32,
                  severity: 'high',
                  category: 'maintainability',
                  description: 'Complex search logic lacks documentation',
                  suggestion: 'Add JSDoc comments explaining the search algorithm'
                },
                {
                  line: 45,
                  severity: 'medium',
                  category: 'performance',
                  description: 'Unoptimized regex pattern on every keystroke',
                  suggestion: 'Memoize or debounce the regex compilation'
                }
              ],
              overallScore: 72,
              summary: 'Functional implementation with performance concerns'
            },
            testCoverage: {
              file: 'src/components/SearchBar.ts',
              hasTests: true,
              testFiles: ['src/components/SearchBar.test.ts'],
              untestedPaths: [
                {
                  type: 'function',
                  location: 'highlightMatches()',
                  priority: 'high',
                  reasoning: 'Edge case handling not covered',
                  suggestedTest: 'Test with empty strings, special characters, and unicode'
                },
                {
                  type: 'branch',
                  location: 'if (results.length > 100)',
                  priority: 'medium',
                  reasoning: 'Pagination logic not tested',
                  suggestedTest: 'Test pagination with large result sets'
                }
              ],
              coverageEstimate: 68,
              summary: 'Basic coverage at 68%, missing edge cases'
            },
            refactorings: {
              file: 'src/components/SearchBar.ts',
              suggestions: [
                {
                  type: 'extract-function',
                  location: 'lines 30-50',
                  impact: 'high',
                  description: 'Extract search algorithm to utility function',
                  before: 'const results = items.filter(item => regex.test(item))',
                  after: 'const results = performSearch(items, query)',
                  benefits: 'Improves testability and reusability'
                },
                {
                  type: 'modernize',
                  location: 'line 60',
                  impact: 'medium',
                  description: 'Use optional chaining instead of null checks',
                  before: 'if (data && data.results && data.results.length)',
                  after: 'if (data?.results?.length)',
                  benefits: 'More readable, less error-prone'
                }
              ],
              summary: 'Two significant refactoring opportunities identified'
            }
          }
        ],
        summary: {
          totalFiles: 1,
          overallScore: 72,
          criticalIssues: 0,
          highPriorityTests: 1,
          refactoringOpportunities: 2
        },
        recommendations: [
          {
            priority: 'high',
            category: 'Testing',
            description: 'Add tests for edge cases in search functionality',
            files: ['src/components/SearchBar.ts']
          },
          {
            priority: 'high',
            category: 'Performance',
            description: 'Optimize regex pattern matching with memoization',
            files: ['src/components/SearchBar.ts']
          },
          {
            priority: 'medium',
            category: 'Maintainability',
            description: 'Extract search logic to separate utility module',
            files: ['src/components/SearchBar.ts']
          }
        ],
        metadata: {
          analyzedAt: new Date().toISOString(),
          duration: 2000,
          agentVersions: {
            codeQualityAnalyzer: '1.0.0',
            testCoverageAnalyzer: '1.0.0',
            refactoringSuggester: '1.0.0'
          }
        }
      },
      3: {
        pullRequest: { owner, repo, number: prNumber },
        fileReviews: [
          {
            file: 'src/services/subscriptionService.ts',
            codeQuality: {
              file: 'src/services/subscriptionService.ts',
              issues: [
                {
                  line: 25,
                  severity: 'critical',
                  category: 'security',
                  description: 'Subscription keys stored in plaintext in memory',
                  suggestion: 'Use secure token storage with encryption'
                },
                {
                  line: 40,
                  severity: 'high',
                  category: 'security',
                  description: 'No input validation on subscription tier selection',
                  suggestion: 'Validate and sanitize all subscription tier inputs'
                },
                {
                  line: 55,
                  severity: 'high',
                  category: 'maintainability',
                  description: 'Magic numbers in pricing logic',
                  suggestion: 'Extract pricing to configuration constants'
                }
              ],
              overallScore: 58,
              summary: 'Security vulnerabilities and architectural issues detected'
            },
            testCoverage: {
              file: 'src/services/subscriptionService.ts',
              hasTests: false,
              testFiles: [],
              untestedPaths: [
                {
                  type: 'function',
                  location: 'validateSubscription()',
                  priority: 'critical',
                  reasoning: 'Security-critical function with no test coverage',
                  suggestedTest: 'Test with valid/invalid tiers, expired subscriptions, and edge cases'
                },
                {
                  type: 'function',
                  location: 'calculatePrice()',
                  priority: 'high',
                  reasoning: 'Business logic untested',
                  suggestedTest: 'Test pricing calculations with all tier combinations'
                },
                {
                  type: 'class',
                  location: 'PremiumFeatures',
                  priority: 'high',
                  reasoning: 'New class has no test file',
                  suggestedTest: 'Create comprehensive test suite for all public methods'
                }
              ],
              coverageEstimate: 0,
              summary: 'No test coverage - new code requires full test suite'
            },
            refactorings: {
              file: 'src/services/subscriptionService.ts',
              suggestions: [
                {
                  type: 'extract-function',
                  location: 'lines 50-65',
                  impact: 'high',
                  description: 'Extract pricing calculation to dedicated module',
                  before: 'const price = tier === "pro" ? 9.99 : tier === "enterprise" ? 99.99 : 0',
                  after: 'const price = PricingCalculator.getPrice(tier)',
                  benefits: 'Centralized pricing logic, easier to maintain and test'
                },
                {
                  type: 'pattern-improvement',
                  location: 'lines 20-30',
                  impact: 'high',
                  description: 'Implement dependency injection for security token provider',
                  before: 'this.tokens = new Map()',
                  after: 'this.tokenProvider = new SecureTokenProvider()',
                  benefits: 'Better security, improved testability'
                }
              ],
              summary: 'Major refactoring needed for security and testability'
            }
          }
        ],
        summary: {
          totalFiles: 1,
          overallScore: 58,
          criticalIssues: 1,
          highPriorityTests: 3,
          refactoringOpportunities: 2
        },
        recommendations: [
          {
            priority: 'critical',
            category: 'Security',
            description: 'Fix plaintext storage of subscription tokens - use secure encryption',
            files: ['src/services/subscriptionService.ts']
          },
          {
            priority: 'critical',
            category: 'Testing',
            description: 'Add comprehensive test suite for subscription service (currently 0% coverage)',
            files: ['src/services/subscriptionService.ts']
          },
          {
            priority: 'high',
            category: 'Security',
            description: 'Validate and sanitize all subscription tier inputs',
            files: ['src/services/subscriptionService.ts']
          },
          {
            priority: 'high',
            category: 'Maintainability',
            description: 'Extract pricing logic and constants to separate configuration',
            files: ['src/services/subscriptionService.ts']
          }
        ],
        metadata: {
          analyzedAt: new Date().toISOString(),
          duration: 2000,
          agentVersions: {
            codeQualityAnalyzer: '1.0.0',
            testCoverageAnalyzer: '1.0.0',
            refactoringSuggester: '1.0.0'
          }
        }
      }
    };

    return mockReports[prNumber] || mockReports[2]!;
  }
}
