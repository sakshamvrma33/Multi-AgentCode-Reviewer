import type { AgentDefinition } from '@anthropic-ai/claude-agent-sdk';
import { codeQualityAnalyzerPrompt } from '../prompts/code-quality-analyzer.prompt.js';

export const codeQualityAnalyzer: AgentDefinition = {
  description:
    'Analyzes source code for security vulnerabilities, performance bottlenecks, maintainability concerns, code smells, and best-practice violations. Uses Claude Skills for specialized security and JavaScript analysis.',

  prompt: codeQualityAnalyzerPrompt,

  tools: [
    'Read',
    'Glob',
    'Grep',
    'Skill'
  ]
};