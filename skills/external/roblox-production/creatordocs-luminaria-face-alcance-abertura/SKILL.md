---
name: creatordocs-luminaria-face-alcance-abertura
description: "Separe face invertida, alcance curto e abertura estreita em uma luminária de área, antes de mudar as configurações globais de iluminação."
---

# Iluminar uma bancada pela face certa da luminária

Uma placa retangular suspensa sobre duas bancadas acende o teto, mas o tampo fica escuro. Não compense aumentando Brightness da cena: primeiro descubra de onde sai a luz.

1. Em uma cópia do ambiente no Studio, alinhe uma peça horizontal ancorada e sem rotação. Marque a face inferior com uma etiqueta provisória. Coloque **SurfaceLight como filho direto da peça** no Workspace. Não use Attachment nesta comparação: nessa hierarquia o efeito equivale a um SpotLight, não à emissão pela área da face.
2. Ponha um alvo fosco branco quatro studs abaixo e outro quatro studs acima, ambos voltados para a placa. Mantenha fixos ambiente, brilho, cor da luz e câmera. Compare Face = Top com **Face = Bottom**, deixando os alvos dentro do alcance e centralizados. Compare cada alvo com sua própria captura com a luz desabilitada, não a cor absoluta do teto com a da mesa. A diferença deve aparecer no lado escolhido. Se não houver diferença em nenhum lado, confirme parentesco, Enabled e posição no Workspace.
3. Para testar distância, deixe somente o lado de baixo e marque no eixo central distâncias de **4 e 10 studs**, medidas a partir da face emissora. Mova o mesmo alvo entre as marcas; fixe Range em 6 e depois em 14. O alvo distante deve ficar fora do primeiro alcance e dentro do segundo. A distância estar dentro do alcance não garante o mesmo brilho. Avalie sem outro objeto entre placa e alvo.
4. Para testar abertura, volte ao alvo próximo e acrescente um marcador lateral no mesmo plano. Não mova a placa: alterne Angle entre uma abertura estreita e uma larga, mantendo Range alto o bastante para ambos. Registre se a área lateral iluminada aumenta. Se o centro estiver correto e só a lateral falhar, não inverta a face nem conclua que a exposição global está errada.
5. Entregue planta lateral com a face escolhida, as distâncias em studs e as três comparações. Ao rotacionar a luminária na cena definitiva, a face acompanha a peça; refaça a marcação no espaço local antes de aumentar o alcance.
