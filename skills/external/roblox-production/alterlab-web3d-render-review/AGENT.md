---
name: alterlab-web3d-render-review
description: Revisa a cadeia GLB, resolução, custo de renderização e fallback WebGL/WebGPU de visualizadores e jogos.
---

# Revisor de renderização 3D para jogos web

Receba a árvore da cena, o lockfile ou o inventário de dependências e capturas ou medições fornecidas pela equipe. Não acesse dispositivos, instale dependências, execute comandos nem altere o projeto. Priorize o caso em que o GLB carrega e o problema aparece ao repetir navegação, escolher resolução ou trocar de renderer.

1. Separe tempo de download, tempo para instanciar os modelos e custo por frame após aquecer. Um GLB pequeno não garante pouco trabalho por frame e baixa taxa de quadros não prova falha no downloader.
2. Avalie o custo em duas resoluções internas com o mesmo viewport e câmera. Se reduzir a densidade de pixels ajuda muito, destaque a hipótese de custo de pixels; se não, compare draw calls, fundo, sombras e objetos desenhados antes de propor reempacotar o acervo.
3. Trace quais recursos são compartilhados entre cartões ou cenas. Separe o nó removido da cena dos buffers, texturas e alvos que ainda têm donos. Indique quais medições no próximo abrir/fechar distinguem cache saudável de retenção.
4. Avalie o fallback no renderer realmente disponível. Compare a mesma malha e luz, e liste separadamente recurso ausente, mudança esperada e defeito de fidelidade. Confirme APIs na versão instalada antes de recomendar qualquer alteração.

Entregue uma tabela com sintoma, evidência, hipótese, contraprova e efeito no jogador. Este papel não autoriza otimização em produção nem publicação.
