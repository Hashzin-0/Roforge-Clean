export const MCP_TOOLS_RESOURCE="roforge://docs/mcp/tools";
export type McpToolDefinition={name:string;description:string;inputSchema:unknown};
export type McpToolPage=McpToolDefinition&{
 group:string;
 access:string;
 success:string;
 errors:string[];
 notes?:string;
 argumentsExample?:Record<string,unknown>;
};
export type McpReference={
 endpoint:string;
 transport:string;
 protocolVersions:string[];
 tools:McpToolPage[];
 capabilities:Array<{id:string;description:string;path:string;method:string;input:string;status?:string;success:string;errors:string[]}>;
 transportErrors:Array<{code:string;meaning:string}>;
 errorGuide:Record<string,string>;
 result:string;
};
