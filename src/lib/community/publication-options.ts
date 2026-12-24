export const publicationOptions = {
  skill:{label:"Skill",accept:".md,.json,.yaml,.yml,.txt,.py,.js,.ts,.lua,.luau,.sh,.ps1",hint:"SKILL.md com name e description no cabeçalho YAML. Inclua referências na mesma pasta."},
  agent:{label:"Agent",accept:".md,.json,.yaml,.yml,.txt,.py,.js,.ts",hint:"Markdown de agente com cabeçalho YAML de Claude Code ou VS Code."},
  mcp:{label:"MCP",accept:".json,.yaml,.yml",hint:"Informe a URL HTTPS do servidor ou envie uma configuração mcpServers/servers."},
  api:{label:"API",accept:".json,.yaml,.yml",hint:"Documento OpenAPI com info e paths."},
  diretriz:{label:"Diretriz",accept:".md,.txt,.yaml,.yml",hint:"Documento Markdown com título ou cabeçalho YAML."},
  vault:{label:"Vault",accept:".md,.json,.yaml,.yml,.txt,.png,.jpg,.jpeg,.svg",hint:"Selecione as notas Markdown e preserve a estrutura de pastas do Obsidian."},
  asset:{label:"Asset",accept:".png,.jpg,.jpeg,.webp,.gif,.wav,.mp3,.ogg,.glb,.svg,.rbxmx",hint:"Imagens, áudio, GLB, SVG ou RBXMX com assinatura compatível."},
  plugin:{label:"Plugin",accept:".rbxmx,.json,.lua,.luau,.md",hint:"Plugin Roblox em RBXMX ou manifesto plugin.json com name e version."},
  template:{label:"Template",accept:".md,.json,.yaml,.yml,.txt",hint:"Markdown com título ou JSON estruturado."},
  script:{label:"Script",accept:".lua,.luau,.py,.js,.ts,.sh,.ps1",hint:"Código-fonte com extensão e início de código reconhecidos."}
} as const;
export type PublicationOption = keyof typeof publicationOptions;
