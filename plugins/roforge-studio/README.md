# Roforge Studio

Plugin para construção e edição de interfaces 2D e 3D no Roblox Studio por meio da ponte autenticada do Roforge.

## Montagem no Studio

No Explorer, crie um Script chamado `RoforgeStudio` em ServerStorage e copie o conteúdo de `RoforgeStudio.plugin.lua`. Dentro dele, crie um ModuleScript chamado `RoforgeStudioContext` com o conteúdo de `RoforgeStudioContext.lua` e um LocalScript chamado `RoforgeHudTemplate` com o conteúdo de `RoforgeHudTemplate.client.lua`. Mantenha o LocalScript desabilitado. Selecione o Script raiz e use **Save as Local Plugin** para verificar a instalação. Publique o mesmo Script pelo fluxo de publicação de plugins do Studio quando estiver pronto.

## Uso

No painel Plugins, abra Roforge Studio. Solicite `studio_pair` no MCP autenticado, cole o código e conecte. Clique em Iniciar Live Build para permitir a recepção de comandos e o envio de metadados da seleção gerenciada ao domínio https://roforge.vercel.app. O Studio pode solicitar permissão HTTP para esse domínio. Pause no painel para interromper a consulta. A edição de objetos externos exige habilitação local explícita.

Build cria ScreenGui ou painéis SurfaceGui em Parts para mundo e HUD. Multi Edit aplica patches e Multi Task é organizado pelo backend em comandos serializados. A seleção e as referências são sincronizadas. Alterações locais de propriedades e hierarquia ainda não são enviadas ao editor web. Motion, regras responsivas e interações do editor web ainda não são compilados por esta ponte.

## OAuth e assets

O conector OAuth do Roforge realiza o consentimento Roblox e o backend publica assets autorizados pelo Open Cloud. O plugin recebe comandos de vínculo de IDs após o processamento. Tokens OAuth e segredos ficam no backend. O token local da ponte pode ser removido pelo painel; para revogação no servidor use `studio_disconnect`.

Sound e Animation usam IDs existentes. Modelos devem ser inseridos pelo fluxo nativo do Creator Store. A ponte não carrega modelos remotos por InsertService e não executa código recebido da rede. O template HUD local é visível no pacote e só é clonado quando necessário para HUD 3D.

Consulte `docs/roforge-studio.md` para os contratos do backend. A disponibilidade depende da API, das migrações, das permissões e da revisão do Roblox.
