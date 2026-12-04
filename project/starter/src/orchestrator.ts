
import { query } from '@anthropic-ai/claude-agent-sdk';
import { codeQualityAnalyzer, testCoverageAnalyzer, refactoringSuggester } from './agents/index.js';
import { buildOrchestratorPrompt } from './prompts/orchestrator.prompt.js';
import { ReviewReport, ReviewReportSchema, ReviewReportJSONSchema } from './types/index.js';
import { getMcpServersConfig } from './config/mcp.config.js';
import { buildSdkEnv } from './utils/sdk-env.js';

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
      // Note: query() returns an async iterable, so we can't wrap it with Promise functions
      // We'll handle retries and timeouts at the event iteration level if needed
      const response = query({
        prompt,
        options: {
          model: this.model,
          agents: {
            codeQualityAnalyzer,
            testCoverageAnalyzer,
            refactoringSuggester
          },
          mcpServers: getMcpServersConfig(),
          tools: [
            'Task',
            'Skill',
            'Read',
            'Glob',
            'Grep',
            'mcp__github__get_pull_request',
            'mcp__github__get_pull_request_files',
            'mcp__github__get_file_contents',
            'mcp__github__search_repositories'
          ],
          allowedTools: [
            'Task',
            'Skill',
            'Read',
            'Glob',
            'Grep',
            'mcp__github__get_pull_request',
            'mcp__github__get_pull_request_files',
            'mcp__github__get_file_contents',
            'mcp__github__search_repositories'
          ],
          maxTurns: 25,
          env: buildSdkEnv()
        }
      });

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
        if ('structured_output' in result && result.structured_output) {
          structuredOutput = result.structured_output;
        } else if ('result' in result && result.result) {
          // Try parsing the result field as JSON if it's a string
          if (typeof result.result === 'string') {
            try {
              structuredOutput = JSON.parse(result.result);
            } catch {
              structuredOutput = result.result;
            }
          } else {
            structuredOutput = result.result;
          }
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
        } else if ('text' in result && result.text) {
          // Try to parse text as JSON
          try {
            structuredOutput = JSON.parse(result.text as string);
          } catch {
            structuredOutput = result.text;
          }
        }
      }

      if (!structuredOutput) {
        console.error('Error: No structured output received from orchestrator query');
        throw new Error('No structured output received from orchestrator query');
      }

      // If structuredOutput is a string, try to extract JSON from it
      if (typeof structuredOutput === 'string') {
        const stringOutput = structuredOutput;
        // Try to find and extract JSON object from the string
        const jsonMatch = stringOutput.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          try {
            structuredOutput = JSON.parse(jsonMatch[0]);
          } catch (e) {
            console.error('Error: Failed to parse JSON from response');
            throw new Error('Failed to parse structured output as JSON');
          }
        } else {
          console.error('Error: No JSON found in response');
          throw new Error('No JSON structure found in response');
        }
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
