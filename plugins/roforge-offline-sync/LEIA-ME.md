# Roforge Offline Sync · Obsidian Desktop

1. Extraia a pasta `roforge-offline-sync` em `.obsidian/plugins` do cofre no qual deseja usar o plugin.
2. Reinicie o Obsidian e habilite **Roforge Offline Sync** nas configurações de plugins da comunidade. Nenhum download ou sincronização acontece sem opt-in.
3. No detalhe do recurso no Roforge, abra **Ativar no Obsidian**. Confira o recurso, confirme e escolha a pasta existente na janela do Obsidian. O Doom que foi aberto como raiz pode receber notas apenas na pasta reservada das coleções integradas após confirmação adicional.
4. Ligue **Permitir checar inscrições**. Use **Verificar inscrições** para checar manualmente ou habilite a checagem periódica. A checagem automática funciona enquanto o Obsidian Desktop está aberto, no máximo uma vez a cada 30 minutos.

A atualização de uma nota preserva o texto que já existe. Acertos da fonte são acrescentados perto da seção correspondente quando for seguro; conflitos e seções ambíguas são acrescentados ao fim da nota ou ficam pendentes para revisão. Na primeira checagem, uma cópia local diferente permanece intacta quando ainda não há base conhecida. Somente publicações do Roforge são consultadas; nenhuma nota pessoal é enviada ao servidor.

Se uma nota já conhecida sumir, o plugin não a recria automaticamente. Abra **Revisar notas removidas** a qualquer momento. **Manter removida** persiste no modo automático e manual, mesmo após desativar a inscrição. **Restaurar versão oficial** exige confirmação e só escreve se o destino ainda não existir; não recupera edições pessoais apagadas sem uma cópia ou lixeira. Remoções na fonte não apagam nada localmente.

Doom sincroniza apenas as coleções de notas integradas. Skills são referências de texto no Obsidian, não uma instalação ou atualização da Skill ativa na IDE. Não há sincronização de binários, plugins ou do Obsidian mobile nesta versão.
