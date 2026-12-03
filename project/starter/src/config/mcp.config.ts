/**
 * Model Context Protocol (MCP) server configurations
 *
 * Note: These are created dynamically to ensure environment variables
 * (especially GITHUB_TOKEN) are read at runtime, not at module load time.
 */
export function getMcpServersConfig() {
  return {
    /**
     * GitHub MCP Server
     */
    github: {
      type: 'stdio' as const,
      command: 'npx',
      args: ['-y', '@modelcontextprotocol/server-github'],
      env: {
        GITHUB_PERSONAL_ACCESS_TOKEN: process.env.GITHUB_TOKEN || ''
      }
    },

    /**
     * ESLint MCP Server
     */
    eslint: {
      type: 'stdio' as const,
      command: 'npx',
      args: ['-y', '@eslint/mcp@latest'],
      env: {}
    }
  };
}

