# Auditoria de modelos RBXMX

O envio de um `.rbxmx` aceita XML UTF-8 textual ou codificado em Base64. O servidor inspeciona dados XML, propriedades textuais e fontes Luau sem executar o conteúdo. O antivírus configurado continua obrigatório para aprovação pública.

A inspeção rejeita DTDs, instruções de processamento, XML inválido, limites excedidos e propriedades binárias opacas. Há suporte limitado aos atributos serializados de texto e a referências compartilhadas vazias. Outros tipos de atributos e strings compartilhadas com conteúdo permanecem bloqueados até haver um leitor compatível.

O formato binário `.rbxm` e arquivos compactados continuam bloqueados. Uma assinatura antivírus limpa informa o resultado da varredura e não substitui a triagem estática. Achados críticos bloqueiam a publicação. Achados revisáveis exigem decisão humana.

O antivírus examina o XML original e as fontes Luau decodificadas. Regras YARA e assinaturas heurísticas ou desconhecidas geram revisão. Famílias de malware identificadas pelo ClamAV geram bloqueio. Limites excedidos e falhas de scanner deixam a análise incompleta. Assinaturas podem produzir falsos positivos e falsos negativos. Uma revisão humana pode aprovar indicadores após uma varredura concluída, desde que não haja bloqueio estático.

O relatório aparece organizado na tela de envio e na administração. A visualização JSON preserva o relatório completo. Para envios antigos bloqueados exclusivamente pela classificação anterior de formato, reenvie o arquivo original. A nova auditoria cria uma nova submissão e preserva o histórico anterior. A publicação depende da varredura antivírus atual.

Os logs MCP incluem o motivo padronizado de requisições JSON-RPC inválidas quando disponível. Uma resposta HTTP 200 pode conter um resultado de ferramenta com `isError` e não confirma uma aprovação. Consulte também o evento `mcp.tool` pelo identificador da requisição.

Publicar um arquivo de plugin no catálogo registra um recurso para distribuição após aprovação. Um arquivo RBXMX não inicia por si só um servidor MCP Streamable HTTP.
