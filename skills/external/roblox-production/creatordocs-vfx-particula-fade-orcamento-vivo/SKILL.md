---
name: creatordocs-vfx-particula-fade-orcamento-vivo
description: "Dimensione emissão contínua, duração e pontos do fade separadamente em uma bancada de ParticleEmitter com textura estática."
---

# Suavizar névoa de jardim sem dobrar as partículas vivas

Uma névoa suave em torno de duas jardineiras fica densa demais depois que o fade foi alongado. Preserve a duração visual desejada sem empilhar efeitos invisíveis ou confundir a contagem projetada com a que aparece numa captura.

1. Use dois emissores de teste idênticos, parados e sem flipbook, com a mesma textura autorizada e fundo contrastante. Comece sem Envelope no editor de sequência, com Rate 15/s por emissor e Lifetime fixo de 0,8 s. Depois de o fluxo estabilizar, estime uma população nominal de 15 × 0,8 = 12 por emissor, ou **24 partículas** para o conjunto. É um cálculo de bancada sob emissão contínua, não limite oficial do Studio nem leitura do render.
2. Edite o gráfico de transparência por fase: tempo relativo 0, valor 1; em 0,15, valor 0,25; em 0,55, valor 0,30; em 1, valor 1. Aqui 1 é invisível e 0 é opaco. O primeiro ponto de destaque chega nominalmente em **0,12 s** numa vida de 0,8 s. O relógio é por partícula, não desde o instante em que o emissor foi ligado. Nos primeiros testes, mantenha Size fixo; senão uma partícula grande pode parecer mais opaca por cobrir uma área maior.
3. Proponha o dobro da duração, 1,6 s. Não mude tudo junto: fixe primeiro o tempo e observe que os pontos da curva passam a ocorrer no dobro dos segundos. Se quiser a mesma subida em 0,12 s, mova o ponto de 0,15 para 0,075. Em comparação separada, reduza Rate para 7,5/s por emissor para preservar a população nominal de 24. Com Rate antigo, a população teórica chegaria a 48.
4. Repita a comparação até desaparecer a coorte de partículas anterior, porque ajustar Lifetime não muda a vida que já foi atribuída. Se o efeito parecer ralo, **visível não é igual a viva**: parte da curva pode estar transparente, várias partículas podem se sobrepor e a qualidade do cliente pode alterar a aparência. Não use uma captura como contador de partículas.
5. Só então reintroduza variação de Size/Envelope ou mova a câmera para o enquadramento final. Registre Rate, Lifetime, primeiro ponto legível, população nominal e duas capturas do fade com a mesma exposição. Teste o conjunto na distância de jogo; não aumente o Rate por falta de legibilidade sem antes verificar contraste e tamanho.
