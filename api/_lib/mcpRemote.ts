/**
 * Backward-compatible facade for Remote Streamable HTTP MCP v2 (/api/mcp).
 * All protocol transport, tool registry, handlers, resources, and prompts live in ./mcp/*.
 */
export {
  MCP_ENDPOINT_URL,
  MCP_INSTRUCTIONS,
  MCP_PROMPTS,
  MCP_PROTOCOL_VERSION,
  MCP_SERVER_INFO,
  MCP_SUPPORTED_PROTOCOL_VERSIONS,
  REMOTE_MCP_TOOLS,
  REMOTE_MCP_TOOL_NAMES,
  RESOURCE_TEMPLATES,
  type McpPromptDefinition,
  type McpResourceTemplateDefinition,
  type RemoteMcpToolDefinition,
} from './mcp/registry.js';
export { handleRemoteMcp } from './mcp/transport.js';
