import type { AgentDefinition } from '@anthropic-ai/claude-agent-sdk';
import { refactoringSuggesterPrompt } from '../prompts/refactoring-suggester.prompt.js';

export const refactoringSuggester: AgentDefinition = {
  description:
    'Identifies opportunities to improve code structure, readability, maintainability, and modernization. Suggests extract-function refactors, design-pattern improvements, simplifications, and language modernization opportunities.',

  prompt: refactoringSuggesterPrompt,

  tools: [
    'Read',
    'Glob',
    'Grep',
    'Skill'
  ]
};