# Exportação RBXMX e Engines

## Modo Editor2D
O editor conserva a árvore de instâncias Roblox (ScreenGui, elementos nativos e propriedades), ferramentas de vetor e catálogo por categorias. Em Camadas, cada pai oferece + Filho apenas para as classes compatíveis do catálogo.

## Modo Motion
O motor Motion grava no documento ações para GuiObjects. Gatilhos disponíveis: Activated para GuiButtons, MouseEnter e MouseLeave para demais GuiObjects. Anima propriedades numéricas via TweenService, com duração configurável. Sons opcionais usam IDs numéricos de assets Roblox e volume de 0 a 1. As ações podem ser editadas e removidas e são validadas pelo Zod.

## Exportador único .rbxmx
O diálogo de exportação oferece:

- UI estática + scripts: ScreenGui nativa, com seus descendentes e propriedades, sem reconstrução via Instance.new durante Play.
- UI em Luau: a montagem da interface acontece via PanelFactory em um ModuleScript.

Ambas são entregues em um único arquivo RoforgePackage.rbxmx, importável no Roblox Studio como modelo contendo esta hierarquia:

    RoforgePackage (Folder)
      ReplicatedStorage (Folder)
        RoforgeUI (Folder)
          Panels (Folder; ScreenGui estática no primeiro modo)
          Modules (Folder; MotionController, MotionConfig,
                   EnumProperties, EnumConfig, RuntimeSupport,
                   PanelFactory apenas no modo programático)
      StarterPlayerScripts (Folder)
        RoforgeUI.client (LocalScript)
      InstallationManifest (StringValue)

Remotes e scripts de servidor não são incluídos quando a UI é inteiramente local.

### Instalação no Roblox Studio
1. Importe o arquivo de modelo .rbxmx pelo menu do Studio.
2. Localize RoforgePackage no Explorer. Copie RoforgePackage/ReplicatedStorage/RoforgeUI para o serviço ReplicatedStorage real.
3. Mova RoforgePackage/StarterPlayerScripts/RoforgeUI.client para StarterPlayer > StarterPlayerScripts.
4. Execute Play para o controlador clonar a ScreenGui ou construí-la em Luau no PlayerGui e conectar Motion/áudio.
5. Revise o manifesto e teste tudo, inclusive mobile e asset permissions.

A importação do modelo **não instala automaticamente** as pastas nos serviços do jogo. O exportador usa o XML de modelos Roblox versão 4; propriedades complexas nativas como UDim2, Vector2, Color3 e sequences são serializadas, e os enums têm seus tokens numéricos obtidos do API Dump do cliente Roblox, com fallback de runtime quando faltam valores.

### Limitações de mídia e fidelidade
Imagens PNG/JPEG e formas vetoriais convertidas em imagens precisam de publicação na plataforma Roblox e associação de asset IDs; o formato RBXMX não transforma bytes de imagens arbitrárias em imagens imediatamente renderizáveis. IDs de sons também precisam existir e ter permissões adequadas. O manifesto registra pendências. O preview web não é idêntico ao Roblox Engine; a importação real precisa de teste no Roblox Studio.

### API
POST /api/v1/ui/export/rbxmx exige Bearer API key e recebe objeto JSON com document, mode (static ou scripted, default static) e format (rbxmx ou manifest, default rbxmx). Retorna XML ou JSON com caminhos, classes, fontes Luau e destinos. Aplica validação Zod, rate limiting, limites do corpo e bloqueio de imagens não inspecionadas; não executa scripts dos usuários.

Referências de formato: https://dom.rojo.space/xml.html e https://github.com/RobloxAPI/spec/blob/master/formats/rbxlx.md

A estrutura do modelo também conserva metadados de geometria vetorial como valores auxiliares StringValue em shapes, para não perder os vértices durante o transporte; isto não dispensa o asset de imagem publicada. Se um ImageLabel já possui um asset ID válido, ele é mantido no XML e não gera advertência de ausência de mídia.


### Composição profissional (Fase 2)

Os design tokens do Editor2D são materializados como propriedades nativas das instâncias antes da exportação. Variantes são modelos no documento; somente a instância/variante efetivamente colocada na árvore da ScreenGui é serializada no arquivo RBXMX. Uma alteração em componente propagada às instâncias altera suas propriedades e seus filhos antes da geração do modelo. A API de exportação aceita os novos campos opcionais do UiDocument validados pelo schema 1.0, sem executar código do usuário.


Os templates da biblioteca JSON portátil não são adicionados como instâncias extras no pacote RBXMX: apenas os elementos efetivamente colocados na árvore do painel são exportados.


## Fase 3 — motion sequenciado e regras responsivas

Em ambos os modos de exportação, MotionConfig aceita keyframes normalizados (time, value), easing, direction e delay com validação compartilhada. MotionController executa os trechos sequencialmente e cancela execuções anteriores ao receber novo evento no mesmo nó. ResponsiveConfig contém regras de largura/orientação e propriedades Roblox nativas materializadas em Luau; ResponsiveController reage a Workspace.CurrentCamera.ViewportSize sem polling. Configuração e controladores estão em módulos reais do pacote RBXMX. Os campos motion e responsive continuam opcionais para documentos legados de schema 1.0.

## Fase 4 — Game UI e interações locais
Os seis modelos editáveis são construídos com instâncias nativas Roblox, não imagens fixas. No modo estático preservam a ScreenGui e a hierarquia editável; no modo scripted, PanelFactory gera os mesmos componentes. O pacote inclui ReplicatedStorage/RoforgeUI/Modules/GameUIController e GameUIConfig. O cliente conecta o controlador após o RuntimeSupport atribuir os IDs. O manifesto conta as ações em uiInteractions.

A configuração aceita somente show, hide, toggleVisible ou setText em destinos compatíveis, com trigger GuiButton.Activated. O Luau é gerado exclusivamente de dados validados e os eventos são desconectados ao destruir a interface. Recompensas, dados de inventário e habilidades dos exemplos são conteúdo visual, não transações de gameplay.

### Game UI: três novos modelos (Fase 4)

Rebirth Panel, Notification System e Loading Screen utilizam GuiObjects editáveis, sem imagens estáticas de substituição. Seus pares origem/destino de interações seguem o campo opcional interactions, são remapeados por instância e serializados nos módulos GameUIController/GameUIConfig existentes em ambos os modos RBXMX. A exportação preserva a árvore nativa no modo static. Rebirth confirma apenas a prévia, Notification alterna e fecha cartões de demonstração e Loading exibe progresso ilustrativo/oculta sua interface. Nenhum dos três dispara RemoteEvent, altera DataStore ou oferece automaticamente o bootstrap ReplicatedFirst.

Para substituir a tela inicial padrão do Roblox, o criador deve instalar separadamente a UI e o script de inicialização em ReplicatedFirst e conectar progresso real de carregamento (veja https://create.roblox.com/docs/players/loading-screens). O modelo exportado pelo Roforge é um ponto de partida visual, e não equivale a esse procedimento de instalação.

## Editor3D e exportação espacial

Quando `spatial3d` está presente, o modo estático inclui Workspace/PanelPart/SurfaceGui nativas, ScreenGui original em StarterGui, controller client-only para espelhar o original durante Play e Script de plugin local opt-in para sincronizar alterações no modo Edit. Os elementos nativos são clonados, não reconstruídos por Instance.new. No modo por script, só há código Luau de construção: ServerScript para Part compartilhada e PanelFactory/client para SurfaceGui interativa no PlayerGui; não existem instâncias nativas ScreenGui, Part ou SurfaceGui no pacote. Instruções e limites em `docs/editor3d.md`.

## Editor3D multipart

Estático: Workspace contém PanelPart e Parts filhas, cada qual com SurfaceGui nativa, StarterGui mantém ScreenGuis originais individuais, StudioSync sincroniza as fontes e ServerScriptService instala WeldConstraints. Por script: ServerScript constrói Parts e WeldConstraints; PanelFactory e SpatialFactory geram SurfaceGuis diretamente no PlayerGui. Com gameplayCamera.enabled também são exportados ProximityPrompt, CameraController e CameraConfig. Consulte docs/editor3d.md.


## Camadas visuais com máscaras no pacote de assets

Preenchimentos e filtros que não podem ser representados nativamente criam um `ImageLabel` decorativo chamado `__RoforgeAppearanceImage` subordinado ao elemento interativo. A exportação do pacote ZIP oferece um PNG dedicado e um `assets-manifest.json` com o ID do nó, nome do filho, propriedade de destino e dimensões da textura. O arquivo PNG deve ser importado no Roblox Studio para que o próprio Studio crie seu asset ID.

Máscaras vetoriais com contornos e furos aplicam `evenodd` apenas à textura decorativa. Máscaras alfa utilizam o canal alfa de uma imagem PNG carregada pelo editor no mesmo elemento; não há suporte a máscaras alfa a partir de JPEG ou a recorte arbitrário de descendentes nativos. Os assets do ScreenGui principal e de Parts/SurfaceGuis secundários são incluídos no mesmo pacote.


## Exportação do editor — formatos disponíveis

O editor de interfaces em `/engines?tab=interfaces` abre um diálogo próprio em portal no `document.body`, fora do empilhamento do canvas. A exportação não é calculada durante a renderização do React: apenas após o usuário escolher o formato e acionar o botão. Falhas são apresentadas no próprio diálogo; o navegador não deve ficar apenas com o backdrop escurecido.

| Formato | Implementação | Observações |
| --- | --- | --- |
| `.rbxmx` | Exportador XML nativo `src/lib/ui/rbxmx-export.ts`. | Exporta UI estática + scripts ou UI criada via Luau. Mantém o manifesto, módulos, controller e estruturas espaciais compatíveis. |
| `.rbxm` | Conversor binário version-zero `src/lib/ui/rbxm-binary.ts` aplicado ao mesmo RBXMX. | Preserva classes, hierarquia e propriedades implementadas no serializer binário. Tipos XML desconhecidos provocam erro explícito, sem gerar arquivo falso. |
| `.fbx` | Exportador FBX binário 7.4 `src/lib/ui/fbx-export.ts`. | Exporta somente geometria de Parts (malhas, UVs, normais, materiais básicos e transformações). UI 2D é representada por um plano sem textura; scripts, texturas da UI, SurfaceGui e motion não são transportados. |
| Roblox Studio | Em breve. | Transferência direta ainda não disponível; nenhuma autenticação ou instalação automática foi simulada. |

O exportador binário RBXM usa chunks INST/PROP/PRNT sem compressão e cabeçalho oficial do formato v0. A conversão exige os tipos de propriedades presentes no arquivo XML gerado; diante de propriedades não contempladas, o exportador recomenda baixar RBXMX, sem remover silenciosamente metadados.

No FBX, os arquivos podem ser abertos em softwares 3D compatíveis; elementos de UI no canvas **não** são convertidos para texturas ou interfaces funcionais. Painéis espaciais correspondem a caixas e a UI 2D corresponde a um plano geométrico. A exportação exige revisão visual em uma ferramenta 3D e o FBX não substitui RBXM/RBXMX para reutilização da UI no Roblox.

O navegador oferece indicação de execução, avisos de compatibilidade e feedback visual/sonoro discreto. O desempenho dos conversores deve ser avaliado com projetos grandes. Os formatos de exportação da interface não alteram automaticamente o contrato da API stateless, que continua disponibilizando a exportação RBXMX e o manifesto conforme as rotas existentes.

Referência técnica do RBXM binário: https://dom.rojo.space/binary.html
