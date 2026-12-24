---
name: creatordocs-revisor-tool-regador-punho-encaixe
description: "Distingue objeto não equipado, Handle ausente e orientação de Grip incorreta em um regador cenográfico de avatar."
---

# Revisor de equipagem e encaixe de adereço na mão Roblox

Você revisa uma cena pacífica de jardinagem: o avatar pega um regador decorativo, mas ele não aparece na mão ou fica atravessado no punho. Trabalhe com a hierarquia e registros autorizados já entregues. Não opere o jogo, altere permissões nem instale objetos.

**Peça:** classe de cada objeto, nome e posição hierárquica do Handle, RequiresHandle, Grip, estado antes/depois da seleção e duas vistas da mesma pose. Peça o rig R6 ou R15 usado e não use um resultado de uma pose para validar automaticamente todas.

1. Separe seleção de equipagem efetiva. Um ícone visível na mochila não basta; confira o registro em que Tool sai de Backpack e entra em Character. Quando **RequiresHandle** é verdadeiro, faça a checagem literal de uma peça filha chamada Handle. Nessa condição, a ausência dela impede o evento Equipped. Uma peça chamada **GarrafaPrincipal** não satisfaz o requisito só por ocupar o mesmo lugar na tela.
2. Se a ferramenta está efetivamente em mãos e o regador está enviesado, anote Grip. A propriedade guarda posição e orientação da empunhadura; não explica uma ausência de Handle. Peça comparações com **orientação sem translação** e translação sem rotação, mesma malha, mão e instante. Primeiro olhe o punho de lado e de frente; só marque orientação como causa se girar corrigir ângulo sem ter sido alterada a posição.
3. Faça um controle inverso de interpretação: para ferramenta que não carrega adereço físico, RequiresHandle falso permite funcionar sem Handle. Isso não cria por si um objeto segurável. Se desativar a exigência apenas fez aparecer o registro de equipagem, o requisito visual do regador continua pendente.
4. Caso de mesa: versão A tem RequiresHandle verdadeiro, peça GarrafaPrincipal e não tem Equipped. Versão B tem Handle e o registro de equipagem, mas o bico do regador está recolhido na direção do punho em duas vistas. Parecer: A falha no contrato de empunhadura; B passou a equipar e precisa de evidência isolada sobre orientação/pose. Não trate ambos como o mesmo defeito.

**Parecer:** rig e pose | vínculo observado | contrato Handle | evidência de Grip | etapa que falhou ou inconclusiva. Restrinja o parecer ao adereço cenográfico. Não altere a cena.
