# Kardec — auditoria, conversão e preparação de capacidades

## Contrato

A API separa três operações:

- **Auditoria (POST /audit)**: inspeciona texto e identifica binários por tipo/assinatura. Entrega achados por arquivo e linha, gravidade, evidência redigida, motivo e correção. Binários/arquivos compactados não recebem aval: são registrados como não inspecionáveis e bloqueados.
- **Conversão (POST /convert)**: recebe arquivos textuais e IDE de destino. Executa auditoria novamente e converte somente se as verificações permitirem.
- **Preparação (POST /install)**: sempre audita. Com ide, converte para o formato nativo; sem ide, retorna os arquivos originais sem conversão. Não grava no computador nem executa conteúdo.

A API não possui acesso ao filesystem local da IDE. A gravação cabe à LLM/IDE local, após aprovação explícita do usuário e verificação de conflitos.

## Rotas e escopo

Base: /api/v1.

| Método | Endpoint | Operação permitida |
|---|---|---|
| GET | /capabilities/platforms | Retorna somente a lista fixa de plataformas/adaptadores suportados |
| POST | /capabilities/audit | Auditoria estática e identificação de arquivos não inspecionáveis |
| POST | /capabilities/convert | Conversão de arquivos textuais para IDE explicitamente informada |
| POST | /capabilities/install | Auditoria e conversão opcional conforme ide |
| GET | /components | Consulta ao catálogo estático de componentes Roblox |
| GET | /components/:className | Consulta de uma classe allowlisted |
| POST | /ui/validate | Validação do schema de documento UI |
| POST | /ui/export/luau | Exportação do documento validado para Luau |

Todas as rotas versionadas são públicas e anônimas, sem Bearer ou `ROFORGE_API_KEYS`. Controle custos/abuso com rate limit, quotas globais e WAF da borda.

## Auditoria de arquivos

Exemplo de texto:

```json
{
  "files": [
    { "path": "SKILL.md", "content": "# Instruções\nTexto para revisão." }
  ]
}
```

Para binários, o cliente pode enviar Base64 apenas à rota de auditoria:

```json
{
  "files": [
    {
      "path": "referencia.png",
      "encoding": "base64",
      "mediaType": "image/png",
      "content": "iVBORw0KGgo..."
    },
    {
      "path": "pacote.zip",
      "encoding": "base64",
      "mediaType": "application/zip",
      "content": "UEsDB..."
    }
  ]
}
```

PNG/JPEG/ZIP/PDF e outros binários continuam bloqueados para uso e instalação, mesmo que o scanner não detecte assinaturas de ameaça. A API verifica a correspondência básica entre extensão, MIME informado e assinatura inicial quando conhecida; não extrai ZIPs, não percorre arquivos aninhados e não executa binários. A varredura opcional em ClamAV/YARA detecta assinaturas, mas não libera binários até que haja uma transformação segura verificada.

## Relatório e aprovação humana

Cada achado textual pode conter identificador, gravidade, arquivo e linha exatos, trecho de evidência limitado e segredos redigidos, comportamento observado, risco, consequência e correção recomendada.

A resposta também instrui a LLM a não corrigir automaticamente. A LLM deve mostrar o achado, perguntar se o usuário deseja corrigir e, antes de alterar, explicar o que será removido/modificado e como a alteração reduz o risco. Deve preservar o original e aguardar consentimento explícito.

Achados críticos bloqueiam. Achados suspeitos exigem revisão. Uma aprovação humana não libera conteúdo classificado como malicioso ou binário não inspecionável.

## Regras de entrada e limites

- Schemas Zod estritos: propriedades extras são rejeitadas.
- Corpos são lidos em streaming, com limite de bytes aplicado antes do parse JSON.
- Auditoria: corpo até 8 MB; 1–80 arquivos; texto até 250 KB por arquivo; binário Base64 até 2 MB por arquivo; total do pacote até 1,5 MB.
- Conversão/preparação: corpo até 1,6 MB; até 80 arquivos; 250 KB por arquivo; total até 1,5 MB.
- Conversão aceita somente extensões textuais allowlisted. Arquivos binários e ZIPs não passam para conversão ou instalação.
- Caminhos absolutos, traversal, caminhos ambíguos, duplicatas, encoding inválido, MIME não permitido, caracteres de controle e conteúdo binário disfarçado de texto são rejeitados.
- Respostas com conteúdo sensível usam Cache-Control: no-store; erros não expõem stack traces nem valores de entrada.

## Auditoria estática: limites importantes

O scanner identifica padrões conhecidos de credenciais/chaves privadas, execução remota, comandos destrutivos, execução dinâmica, acesso a arquivos sensíveis, comunicação de rede, prompt injection, conteúdo web ativo, Unicode invisível e possíveis blocos codificados. É uma triagem heurística, não antivírus, não sandbox e não prova de ausência de malware. Falsos positivos e falsos negativos são possíveis.

Imagens do editor no estado local do construtor passam por validação de MIME, extensão e assinatura PNG/JPEG, mas isso não detecta payloads embutidos. Por isso, os endpoints de API /ui/validate e /ui/export/luau recusam documentos que contenham imagens anexadas (415) até existir antivírus/sandbox e re-encode seguro. A rota /capabilities/audit aceita imagem Base64 apenas para identificar o formato e devolve achado bloqueante não inspecionável; não declara a imagem limpa. A API nunca executa nem renderiza o arquivo enviado.

## Rate limiting e proxy

O rate limiter em memória limita crescimento do mapa e remove entradas expiradas periodicamente. Ele é uma proteção básica de instância única, não uma solução distribuída. x-real-ip/cf-connecting-ip só são confiáveis quando o proxy de borda os sobrescreve; sem proxy confiável, a identidade pode ser compartilhada como unknown. Produção multi-instância exige rate limit compartilhado e WAF no gateway.

## Adaptadores

- Skills: Codex, Claude Code, VS Code/GitHub Copilot, Gemini CLI e OpenCode.
- Agentes: Claude Code e VS Code/GitHub Copilot; conversão limitada a um Markdown autocontido.
- Plugins e MCPs: sem adaptador genérico de instalação nesta versão.

## Modo de remediação automática (fix=true)

Envie `POST /api/v1/capabilities/audit?fix=true` com `{"files":[...]}`, ou informe `{"fix":true,"files":[...]}` no corpo JSON. O parâmetro na URL, quando presente, tem precedência sobre o corpo e aceita estritamente `true` ou `false`. Com `fix=false` (padrão), a API devolve o relatório enriquecido com cobertura de antivírus. Com `fix=true`, devolve `originalAudit`, `changes`, `verification` e `files` **apenas** se o pacote de texto final mantiver um `SKILL.md` ou `AGENT.md` utilizável e não tiver indicadores pendentes na nova inspeção. Se o pacote não for viável, se restarem achados ou se uma verificação configurada falhar, retorna `status=blocked` sem arquivos liberados. A API não escreve nem executa arquivos enviados.

A correção é determinística e conservadora: remove linhas com indicadores conhecidos, blocos completos de chave privada e scripts HTML, normaliza caracteres invisíveis, e **exclui** binários e ZIPs. Podem ocorrer perdas funcionais, falsos negativos e falsos positivos; não afirmar que a Skill está livre de qualquer malware. A LLM deve apresentar o diff/changes e solicitar revisão humana antes de instalar. `fix=true` só autoriza preparar o resultado solicitado, não concede permissão de execução nem instalação.

### Scanner ClamAV opcional

O repositório oferece `docker-compose.security.yml` com imagem oficial do ClamAV (freshclam + clamd) e banco de assinaturas persistente. Para subir a infraestrutura **em um host com Docker**, execute `docker compose -f docker-compose.security.yml up -d` e configure **no ambiente da API** `ROFORGE_CLAMAV_HOST=127.0.0.1` e `ROFORGE_CLAMAV_PORT=3310` (ajuste para o nome do serviço no caso de uma rede privada de containers). Não exponha a porta 3310 à internet. A aplicação Next.js não inicia nem instala antivírus sozinha; a funcionalidade depende de um daemon acessível no host de execução. O arquivo compose não representa serviço já provisionado.

A API envia os bytes via protocolo INSTREAM para `clamd`, com limite e timeout. Erros de varredura, resposta inválida ou daemon indisponível **bloqueiam** a auditoria com antivírus configurado. Sem `ROFORGE_CLAMAV_HOST`, o resultado informa `antivirus.status=disabled` e limita o aval à triagem estática. Um resultado `clean` de assinatura não libera a execução de ZIP, PDF ou outros binários: estes continuam não inspecionáveis pela análise comportamental e são excluídos do pacote corrigido.

Regras inspiradas nos riscos públicos relatados no NVIDIA SkillSpector incluem exfiltração descrita em linguagem natural, ocultação de ações, canais DNS, acesso a metadados de nuvem e desserialização insegura. São regras próprias e **não** uma instalação ou execução do motor Python SkillSpector. Referências: https://github.com/NVIDIA/SkillSpector , https://github.com/NVIDIA/SkillSpector/issues/1324 e https://github.com/NVIDIA/SkillSpector/pulls .

## Scanner ClamAV/YARA em Vercel Sandbox

1. Um operador autorizado executa `npm install` e `npm run security:provision-sandbox` com OIDC da Vercel. O script instala pacotes oficiais `clamav`, `clamav-freshclam` e `yara`, atualiza assinaturas e cria um snapshot com regras YARA versionadas.
2. Configure `ROFORGE_SANDBOX_SNAPSHOT_ID` no ambiente de execução do servidor. Na Vercel, o SDK usa OIDC automaticamente. A microVM por requisição é descartável e possui `networkPolicy: deny-all`.
3. A API inspeciona até 80 arquivos por pacote, sem executar conteúdo, sem descompactar ZIP no processo Next.js e com limites de recursão do ClamAV. São executados somente os binários de scanner previamente instalados.
4. Quando a criação de sandbox falhar (inclusive por cota), tenta o ClamAV privado já suportado (`ROFORGE_CLAMAV_HOST`). Sem fallback disponível, retorna auditoria estática com `ANTIVIRUS_INCOMPLETE`, bloqueia qualquer liberação de arquivos e mantém outras rotas funcionando. Se nenhum scanner estiver provisionado, há apenas análise estática; binários não são liberados.
5. Recrie o snapshot com assinaturas atualizadas regularmente. Não reutilize snapshots criados a partir de arquivos não confiáveis.

O fallback **não executa nem abre arquivos em interpretadores no host** e portanto não constitui um segundo sandbox. O rate limit por instância e a concorrência limitada a duas varreduras por instância não protegem contra DDoS distribuído: configure WAF e limitação global na borda. O GitHub Actions executa apenas testes do código revisado, nunca uploads anônimos.

**Limitações explícitas:** scanner não garante ausência de malware, não oferece análise comportamental, não higieniza/reencoda imagens, não instala automaticamente a implementação completa do NVIDIA SkillSpector e não pode garantir disponibilidade absoluta. O snapshot depende de configuração operacional externa ao repositório. A recuperação é baseada em instâncias isoladas e releases íntegros, não em autoreescrita do código.

A auditoria também limita linhas individuais a 8.192 caracteres e o pacote a 10.000 linhas; entradas mais complexas retornam `INPUT_RESOURCE_LIMIT`, bloqueando a análise custosa. Isto reduz risco de CPU exhaustion/ReDoS em endpoints anônimos.
