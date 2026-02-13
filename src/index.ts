#!/usr/bin/env node

import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { ChromaDbClient } from './chromadb/client.js';
import { z } from 'zod';

const chromaClient = new ChromaDbClient(
  'http://127.0.0.1:8000',
  'ExchangeResearch',
);

const server = new McpServer(
  {
    name: 'mcp-chromadb-server',
    version: '1.0.0',
  },
  {
    capabilities: {
      tools: {},
    },
  },
);

// Register the ChromaDB query tool
server.registerTool(
  'query_chromadb',
  {
    description:
      'Query the ChromaDB ExchangeResearch collection for relevant documents. Use this to find information related to exchange research, trading, or financial data.',
    inputSchema: z.object({
      query: z
        .string()
        .describe(
          'The search query to find relevant documents in the ChromaDB collection',
        ),
      nResults: z
        .number()
        .optional()
        .default(5)
        .describe('Number of results to return (default: 5)'),
    }),
  },
  async ({ query, nResults = 5 }) => {
    try {
      const results = await chromaClient.queryCollection(query, nResults);

      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify(results, null, 2),
          },
        ],
      };
    } catch (error) {
      return {
        content: [
          {
            type: 'text',
            text: `Error querying ChromaDB: ${error instanceof Error ? error.message : String(error)}`,
          },
        ],
        isError: true,
      };
    }
  },
);

// Start the server
async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error('ChromaDB MCP Server running on stdio');
}

main().catch((error) => {
  console.error('Fatal error:', error);
  process.exit(1);
});
