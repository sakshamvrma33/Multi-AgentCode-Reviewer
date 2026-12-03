
import { query } from '@anthropic-ai/claude-agent-sdk';
import { codeQualityAnalyzer, testCoverageAnalyzer, refactoringSuggester } from './agents/index.js';
import { buildOrchestratorPrompt } from './prompts/orchestrator.prompt.js';
import { ReviewReport, ReviewReportSchema, ReviewReportJSONSchema } from './types/index.js';
import { mcpServersConfig } from './config/mcp.config.js';
import { buildSdkEnv } from './utils/sdk-env.js';
import { withRetry, withTimeout } from './utils/error-handler.js';
import { withRateLimit, globalRateLimiter } from './utils/rate-limiter.js';

/**
 * Orchestrator configuration options
 */
export interface OrchestratorOptions {
}

/**
 * Main Code Review Orchestrator
 * Coordinates subagents to analyze pull requests and generate comprehensive reports
 */
export class CodeReviewOrchestrator {
  private model: string;

  constructor(_options: OrchestratorOptions = {}) {
    this.model = process.env.ANTHROPIC_MODEL || '';
    if (!this.model) {
      throw new Error('ANTHROPIC_MODEL environment variable is required');
    }
  }

  /**
   * Review a pull request using parallel subagent analysis
   * @param owner - Repository owner
   * @param repo - Repository name
   * @param prNumber - Pull request number
   * @returns Complete review report
   */
  async reviewPullRequest(
    owner: string,
    repo: string,
    prNumber: number
  ): Promise<ReviewReport> {
    try {
      // Create the orchestrator prompt for this specific PR
      const prompt = buildOrchestratorPrompt(owner, repo, prNumber);

      // Configure and invoke the query function with structured output
      // This is wrapped in rate limiting, retry, and timeout for resilience
      const response = await withRateLimit(
        globalRateLimiter,
        () => withRetry(
          () => withTimeout(
            () => query({
              prompt,
              options: {
                model: this.model,
                agents: {
                  codeQualityAnalyzer,
                  testCoverageAnalyzer,
                  refactoringSuggester
                },
                mcpServers: mcpServersConfig,
                tools: [
                  'Task',
                  'Read',
                  'Glob',
                  'Grep',
                  'Skill',
                  'mcp__github__get_pull_request_files',
                  'mcp__github__list_files_in_tree',
                  'mcp__github__get_file_contents'
                ],
                allowedTools: [
                  'Task',
                  'Read',
                  'Glob',
                  'Grep',
                  'Skill',
                  'mcp__github__get_pull_request_files',
                  'mcp__github__list_files_in_tree',
                  'mcp__github__get_file_contents'
                ],
                settingSources: ['project'],
                maxTurns: 25,
                env: buildSdkEnv(),
                outputFormat: {
                  type: 'json_schema',
                  schema: {
                    name: 'review_report',
                    schema: ReviewReportJSONSchema as Record<string, unknown>,
                    strict: true
                  }
                }
              }
            }),
            60000, // 60 second timeout
            'Orchestrator query timed out after 60 seconds'
          ),
          3, // 3 retries
          1000 // 1 second initial backoff
        ),
        5000 // 5000 tokens estimated
      );

      // Iterate through the async iterable response to get the final result
      let finalResult: unknown = null;
      for await (const event of response) {
        finalResult = event;
      }

      // Extract structured output from various possible response formats
      let structuredOutput: unknown;

      if (finalResult && typeof finalResult === 'object') {
        const result = finalResult as Record<string, unknown>;

        // Try different possible locations for structured output
        if ('structured_output' in result) {
          structuredOutput = result.structured_output;
        } else if ('content' in result && Array.isArray(result.content)) {
          // Check if content array has structured output
          const contentItem = (result.content as Array<Record<string, unknown>>).find(
            item => item.type === 'text' && item.text
          );
          if (contentItem && typeof contentItem.text === 'string') {
            try {
              structuredOutput = JSON.parse(contentItem.text as string);
            } catch {
              structuredOutput = contentItem.text;
            }
          }
        } else if ('text' in result) {
          // Try to parse text as JSON
          try {
            structuredOutput = JSON.parse(result.text as string);
          } catch {
            structuredOutput = result.text;
          }
        }
      }

      if (!structuredOutput) {
        console.error('Debug: Final result:', JSON.stringify(finalResult, null, 2));
        throw new Error('No structured output received from orchestrator query');
      }

      // Validate and parse the structured output with Zod
      const validationResult = ReviewReportSchema.safeParse(structuredOutput);

      if (!validationResult.success) {
        throw new Error(`Invalid review report structure: ${validationResult.error.message}`);
      }

      return validationResult.data;
    } catch (error) {
      throw new Error(`Failed to review pull request ${owner}/${repo}#${prNumber}: ${error instanceof Error ? error.message : String(error)}`);
    }
  }
}
