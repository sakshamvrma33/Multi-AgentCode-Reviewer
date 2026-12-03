import type { AgentDefinition } from '@anthropic-ai/claude-agent-sdk';
import { testCoverageAnalyzerPrompt } from '../prompts/test-coverage-analyzer.prompt.js';

export const testCoverageAnalyzer: AgentDefinition = {
  description:
    'Evaluates test completeness by comparing source files with test files. Identifies untested functions, branches, classes, and edge cases. Produces actionable testing recommendations.',

  prompt: testCoverageAnalyzerPrompt,

  tools: [
    'Read',
    'Glob',
    'Grep',
    'Skill'
  ]
};