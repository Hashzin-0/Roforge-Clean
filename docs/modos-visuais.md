# Modos visuais do Roforge

Em **Perfil → Interface** é possível escolher Leve, Equilibrado ou Completo.
O ajuste também fica disponível no perfil sem login, porque só vale neste navegador.

| Modo | Padrão dos efeitos opcionais |
| --- | --- |
| Leve | Conserva contornos, foco, estados de carregamento, navegação e confirmações simples. |
| Equilibrado | Acrescenta movimento de texto e profundidade moderada dos cards, sem cena contínua, pet ou efeitos WebGL de imagens por padrão. |
| Completo | Sustenta os efeitos atuais e, na ausência de escolha anterior, usa o gato preto. |

O controle avançado permite trocar ou herdar cada família. Ao trocar de modo, os extras ligados manualmente são redefinidos para os padrões da nova experiência, enquanto desativações explícitas são preservadas. “Usar os padrões deste modo”
limpa escolhas opcionais e a escolha de mascote, mas mantém o modo, o volume, a
configuração de movimento e as permissões de voz. A escolha anterior de mascote é conservada no navegador: permanecer desligado é respeitado e o animal escolhido pode reaparecer quando o novo modo permitir mascotes.

## Contrato ativo

- Browser storage: `roforge:visual-experience:v1`.
- Valor: `{ "version": 1, "mode": "light" | "balanced" | "full", "overrides": { "nomeDaCapacidade": true | false } }`.
- Ausência da preferência: Completo. Antes da hidratação os efeitos opcionais estão fechados.
- O bootstrap define a apresentação base. A política reativa lê a preferência persistida
  antes de iniciar imports, canvases, detecção WebGL e runtime de pet. Trocar modos
  desmonta os autores dos efeitos e cancela temporizadores, listeners, animações e
  recursos que lhes pertencem. Não altera permissões de voz nem o volume geral.
- O JavaScript já transferido pode ficar na memória/cache do navegador. O botão
  **Carregar agora no modo Leve** é opcional e não apaga cache, histórico ou rascunhos.
- `prefers-reduced-motion` e a chave anterior de movimento têm precedência sobre
  animações e efeitos de movimento. Um editor que opera em 3D continua funcional.
