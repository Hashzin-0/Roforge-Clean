-- Referência de manutenção do Roforge Studio. Nenhum segredo deve ser incluído aqui.
return {
    name = "Roforge Studio",
    version = "1.1.0",
    purpose = "Construir e atualizar interfaces 2D e 3D a partir de documentos estruturados do Roforge.",
    installation = {
        "Selecione o Script RoforgeStudio e use Save as Local Plugin no Studio para conferir o pacote.",
        "No painel, conecte com o código temporário de studio_pair. Inicie Live Build somente quando desejar receber alterações.",
        "O endereço de comunicação é https://roforge.vercel.app. O Studio pode solicitar permissão HTTP para esse domínio.",
        "Pause no painel a qualquer momento. Esquecer sessão local apaga o token local; use studio_disconnect para revogação no servidor."
    },
    capabilities = {
        "Build cria ScreenGui ou painéis SurfaceGui em Parts para mundo e HUD.",
        "Patches aceitam addNode, removeNode, renameNode, setProperty, removeProperty e moveNode.",
        "Multi Edit e Multi Task são enfileirados pelo backend e executados em série no Studio.",
        "A seleção gerenciada é enviada ao Roforge durante Live Build. Objetos externos só são incluídos após habilitação local.",
        "Alterações locais de propriedades e hierarquia ainda não são enviadas como patches ao site.",
        "Sound e Animation usam IDs existentes. Modelos devem ser inseridos pelo Creator Store do Studio."
    },
    oauth = {
        "O conector OAuth do Roforge solicita autorização Roblox para uploads pelo backend Open Cloud.",
        "O backend acompanha a moderação e vincula IDs aprovados por comandos da ponte. A disponibilidade depende das permissões e regras do Roblox.",
        "O plugin não recebe tokens OAuth Roblox nem secrets do backend. Apenas o token revogável da sessão da ponte é guardado nas configurações locais."
    },
    safety = {
        "Não executa código recebido da rede e não carrega modelos remotos por InsertService.",
        "O template local desabilitado RoforgeHudTemplate é clonado apenas para HUD 3D. Seu código visível acompanha o plugin.",
        "Revise as alterações no Explorer e use Undo quando disponível. A publicação da experiência é uma ação do usuário.",
        "A edição de objetos externos depende de liberação explícita no painel."
    },
    limits = {
        "Movimentos, regras responsivas e interações do editor web não são compilados por esta ponte.",
        "A sincronização de seleção não equivale à sincronização completa de alterações locais.",
        "O backend deve estar disponível e as migrações devem estar aplicadas. Verifique cada comando com studio_command_status.",
        "A publicação na Creator Store está sujeita à revisão do Roblox."
    }
}
