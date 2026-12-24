# O tema troca a paleta, não o significado dos controles

O painel de um plugin de texturas usa um fundo, campos de entrada, linhas de lista e uma borda para dividir opções. Cada cor tem um papel. O StudioWidgets ilustra isso atribuindo cores do tema do Studio a esses papéis e ouvindo a troca de tema. Um fundo de campo, por exemplo, continua diferente de um fundo comum quando o usuário passa de claro para escuro. Copiar um único tom fixo de um tema não preserva essa relação.

Faça um mapa dos papéis que o painel precisa: fundo, texto principal, campos, bordas e barra de rolagem. Para uma amostra de material, a cor do ativo é parte do conteúdo, não da moldura. Não aplique indiscriminadamente a paleta do Studio à própria amostra; aplique-a ao texto e aos controles que precisam ser lidos em volta dela.

Revise o mesmo painel aberto ao alternar temas. Compare especialmente o nome do campo, a moldura e o aviso que deve permanecer reconhecível, sem reiniciar o plugin. A implementação histórica oferece um exemplo de separação visual; a verificação de legibilidade e acessibilidade é do painel novo.

## Origem e licença desta nota

Síntese editorial em português, adaptada por Roforge a partir de **Roblox Corporation e colaboradores de StudioWidgets**. Não é transcrição nem tradução integral. Os exemplos de revisão são do Roforge, não um teste executado pelos autores. [Documento-fonte na revisão c2be29292](https://github.com/Roblox/StudioWidgets/blob/c2be29292d3035b1d99e0d2b360d9594df97e9fc/src/GuiUtilities.lua); seções de referência: syncGuiElementBackgroundColor; syncGuiElementBorderColor; syncGuiElementFontColor; ThemeChanged. [Licença da fonte e desta edição: Apache-2.0](https://github.com/Roblox/StudioWidgets/blob/c2be29292d3035b1d99e0d2b360d9594df97e9fc/LICENSE). Cópia integral no arquivo `LICENCA-Apache-2.0.txt`.

[[00 Start Here/Home|Índice da coleção]]
