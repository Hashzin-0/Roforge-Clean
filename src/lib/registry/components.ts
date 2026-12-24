import type { RobloxComponent } from "./types";
import { robloxEnumOptions } from "@/lib/ui/roblox-enums";

const uiBase = "https://create.roblox.com/docs/reference/engine/classes/";

export const components: RobloxComponent[] = [
  {
    className: "ScreenGui",
    inherits: ["LayerCollector"],
    category: "container",
    description: "Contêiner raiz de uma interface exibida na tela do jogador.",
    parentClasses: ["PlayerGui"],
    properties: [
      { name: "ClipToDeviceSafeArea", type: "boolean", description: "Recorta descendentes para respeitar a área segura do dispositivo.", defaultValue: true },
      { name: "DisplayOrder", type: "number", description: "Ordem de renderização entre ScreenGuis." },
      { name: "IgnoreGuiInset", type: "boolean", description: "Ignora a área reservada à interface principal do Roblox.", defaultValue: false },
      { name: "SafeAreaCompatibility", type: "Enum.SafeAreaCompatibility", description: "Define transformações de compatibilidade para interfaces em tela cheia.", defaultValue: "FullscreenExtension" },
      { name: "ScreenInsets", type: "Enum.ScreenInsets", description: "Define quais áreas seguras são respeitadas.", defaultValue: "CoreUISafeInsets" }
    ],
    events: [],
    sourceUrl: uiBase + "ScreenGui"
  },
  {
    className: "Frame",
    inherits: ["GuiObject"],
    category: "container",
    description: "Contêiner retangular para agrupar elementos de interface.",
    parentClasses: ["GuiObject"],
    properties: [
      { name: "Size", type: "UDim2", description: "Dimensões relativas e em pixels." },
      { name: "Position", type: "UDim2", description: "Posição relativa e em pixels." },
      { name: "AnchorPoint", type: "Vector2", description: "Ponto de ancoragem." },
      { name: "BackgroundColor3", type: "Color3", description: "Cor de fundo." },
      { name: "BackgroundTransparency", type: "number", description: "Transparência do fundo.", defaultValue: 0 },
      { name: "Visible", type: "boolean", description: "Controla a visibilidade.", defaultValue: true },
      { name: "Style", type: "Enum.FrameStyle", description: "Estilo predefinido do Frame.", defaultValue: "Custom" }
    ],
    events: [],
    sourceUrl: uiBase + "Frame"
  },
  {
    className: "TextLabel",
    inherits: ["GuiObject", "GuiText"],
    category: "text",
    description: "Exibe texto sem interação direta.",
    parentClasses: ["GuiObject"],
    properties: [
      { name: "Text", type: "string", description: "Conteúdo textual." },
      { name: "TextColor3", type: "Color3", description: "Cor do texto." },
      { name: "TextSize", type: "number", description: "Tamanho da fonte." },
      { name: "TextScaled", type: "boolean", description: "Ajusta o texto ao espaço disponível.", defaultValue: false }
    ],
    events: [],
    sourceUrl: uiBase + "TextLabel"
  },
  {
    className: "TextButton",
    inherits: ["GuiObject", "GuiButton", "GuiText"],
    category: "text",
    description: "Botão com conteúdo textual e eventos de interação.",
    parentClasses: ["GuiObject"],
    properties: [
      { name: "Text", type: "string", description: "Rótulo do botão." },
      { name: "TextColor3", type: "Color3", description: "Cor do texto." },
      { name: "TextSize", type: "number", description: "Tamanho da fonte." },
      { name: "AutoButtonColor", type: "boolean", description: "Ativa feedback automático de cor.", defaultValue: true }
    ],
    events: ["Activated", "MouseButton1Click"],
    sourceUrl: uiBase + "TextButton"
  },
  {
    className: "TextBox",
    inherits: ["GuiObject", "GuiText"],
    category: "text",
    description: "Campo de texto editável pelo jogador.",
    parentClasses: ["GuiObject"],
    properties: [
      { name: "ClearTextOnFocus", type: "boolean", description: "Limpa o conteúdo ao receber foco.", defaultValue: true },
      { name: "MultiLine", type: "boolean", description: "Permite inserir múltiplas linhas.", defaultValue: false },
      { name: "OpenTypeFeatures", type: "string", description: "Tags OpenType separadas por vírgula." },
      { name: "PlaceholderColor3", type: "Color3", description: "Cor do texto de placeholder." },
      { name: "PlaceholderText", type: "string", description: "Texto exibido quando o campo está vazio." },
      { name: "ShowNativeInput", type: "boolean", description: "Usa o teclado nativo da plataforma.", defaultValue: false },
      { name: "TextEditable", type: "boolean", description: "Permite editar o conteúdo por entrada do jogador.", defaultValue: true }
    ],
    events: ["Focused", "FocusLost", "ReturnPressedFromOnScreenKeyboard"],
    sourceUrl: uiBase + "TextBox"
  },
  {
    className: "ImageLabel",
    inherits: ["GuiObject", "GuiImage"],
    category: "image",
    description: "Exibe uma imagem dentro da interface.",
    parentClasses: ["GuiObject"],
    properties: [
      { name: "Image", type: "string", description: "Asset URI da imagem." },
      { name: "ImageColor3", type: "Color3", description: "Cor aplicada à imagem." },
      { name: "ScaleType", type: "Enum.ScaleType", description: "Modo de dimensionamento." }
    ],
    events: [],
    sourceUrl: uiBase + "ImageLabel"
  },
  {
    className: "ImageButton",
    inherits: ["GuiObject", "GuiButton", "GuiImage"],
    category: "image",
    description: "Imagem interativa com eventos de botão.",
    parentClasses: ["GuiObject"],
    properties: [
      { name: "Image", type: "string", description: "Asset URI da imagem." },
      { name: "ImageColor3", type: "Color3", description: "Cor aplicada à imagem." },
      { name: "ScaleType", type: "Enum.ScaleType", description: "Modo de dimensionamento." }
    ],
    events: ["Activated", "MouseButton1Click"],
    sourceUrl: uiBase + "ImageButton"
  },
  {
    className: "ViewportFrame",
    inherits: ["GuiObject"],
    category: "image",
    description: "Renderiza objetos 3D dentro dos limites de um GuiObject em uma interface 2D.",
    parentClasses: ["GuiObject"],
    properties: [
      { name: "Ambient", type: "Color3", description: "Cor ambiente aplicada ao conteúdo 3D." },
      { name: "ImageColor3", type: "Color3", description: "Colorização da imagem renderizada." },
      { name: "ImageTransparency", type: "number", description: "Transparência da imagem renderizada." },
      { name: "LightColor", type: "Color3", description: "Cor da luz usada no viewport." }
    ],
    events: [],
    sourceUrl: uiBase + "ViewportFrame"
  },
  {
    className: "VideoFrame",
    inherits: ["GuiObject"],
    category: "image",
    description: "Exibe vídeo enviado à plataforma dentro de um GuiObject.",
    parentClasses: ["GuiObject"],
    properties: [
      { name: "Looped", type: "boolean", description: "Repete o vídeo ao terminar.", defaultValue: false },
      { name: "Playing", type: "boolean", description: "Indica ou define se o vídeo está em reprodução.", defaultValue: false },
      { name: "RollOffMaxDistance", type: "number", description: "Distância máxima de audição para vídeo em SurfaceGui." },
      { name: "RollOffMinDistance", type: "number", description: "Distância mínima de audição para vídeo em SurfaceGui." },
      { name: "RollOffMode", type: "Enum.RollOffMode", description: "Modelo de atenuação de áudio." },
      { name: "TimePosition", type: "number", description: "Posição atual da reprodução em segundos." },
      { name: "Video", type: "string", description: "Asset ID do vídeo." },
      { name: "Volume", type: "number", description: "Volume do áudio do vídeo." }
    ],
    events: ["DidLoop", "Ended", "Loaded", "Paused", "Played"],
    sourceUrl: uiBase + "VideoFrame"
  },
  {
    className: "ScrollingFrame",
    inherits: ["GuiObject"],
    category: "container",
    description: "Contêiner com rolagem para conteúdo extenso.",
    parentClasses: ["GuiObject"],
    properties: [
      { name: "CanvasSize", type: "UDim2", description: "Área total rolável." },
      { name: "AutomaticCanvasSize", type: "Enum.AutomaticSize", description: "Dimensionamento automático do canvas." },
      { name: "CanvasPosition", type: "Vector2", description: "Deslocamento atual de rolagem no canvas." },
      { name: "ElasticBehavior", type: "Enum.ElasticBehavior", description: "Configura overscroll elástico em touch.", defaultValue: "WhenScrollable" },
      { name: "HorizontalScrollBarInset", type: "Enum.ScrollBarInset", description: "Reserva espaço interno para barra horizontal.", defaultValue: "None" },
      { name: "VerticalScrollBarInset", type: "Enum.ScrollBarInset", description: "Reserva espaço interno para barra vertical.", defaultValue: "None" },
      { name: "VerticalScrollBarPosition", type: "Enum.VerticalScrollBarPosition", description: "Posição da barra vertical.", defaultValue: "Right" },
      { name: "ScrollingDirection", type: "Enum.ScrollingDirection", description: "Eixos nos quais a rolagem é permitida.", defaultValue: "XY" },
      { name: "ScrollingEnabled", type: "boolean", description: "Ativa a rolagem e suas barras.", defaultValue: true },
      { name: "ScrollBarThickness", type: "number", description: "Espessura da barra de rolagem." },
      { name: "ScrollBarImageColor3", type: "Color3", description: "Cor nativa dos segmentos da barra de rolagem." },
      { name: "ScrollBarImageTransparency", type: "number", description: "Transparência nativa dos segmentos da barra de rolagem." },
      { name: "TopImage", type: "string", description: "ID do asset de extremidade inicial da barra." },
      { name: "MidImage", type: "string", description: "ID do asset central da barra." },
      { name: "BottomImage", type: "string", description: "ID do asset de extremidade final da barra." }
    ],
    events: [],
    sourceUrl: uiBase + "ScrollingFrame"
  },
  {
    className: "UIListLayout",
    inherits: ["UIGridStyleLayout"],
    category: "layout",
    description: "Organiza elementos filhos em uma lista horizontal ou vertical.",
    parentClasses: ["GuiObject"],
    properties: [
      { name: "FillDirection", type: "Enum.FillDirection", description: "Direção de preenchimento." },
      { name: "HorizontalFlex", type: "Enum.UIFlexAlignment", description: "Distribui o espaço horizontal livre entre os itens.", defaultValue: "None" },
      { name: "ItemLineAlignment", type: "Enum.ItemLineAlignment", description: "Alinhamento transversal dos itens em layouts flex.", defaultValue: "Automatic" },
      { name: "Padding", type: "UDim", description: "Espaçamento entre elementos." },
      { name: "VerticalFlex", type: "Enum.UIFlexAlignment", description: "Distribui o espaço vertical livre entre os itens.", defaultValue: "None" },
      { name: "Wraps", type: "boolean", description: "Permite que os itens quebrem para a próxima linha.", defaultValue: false },
      { name: "HorizontalAlignment", type: "Enum.HorizontalAlignment", description: "Alinhamento horizontal." },
      { name: "VerticalAlignment", type: "Enum.VerticalAlignment", description: "Alinhamento vertical." }
    ],
    events: [],
    sourceUrl: uiBase + "UIListLayout"
  },
  {
    className: "UIFlexItem",
    category: "layout",
    description: "Define crescimento, redução e alinhamento flex de um GuiObject em UIListLayout.",
    parentClasses: ["GuiObject"],
    properties: [
      { name: "FlexMode", type: "Enum.UIFlexMode", description: "Define como o item cresce ou encolhe.", defaultValue: "None" },
      { name: "GrowRatio", type: "number", description: "Proporção de crescimento no modo Custom.", defaultValue: 0 },
      { name: "ItemLineAlignment", type: "Enum.ItemLineAlignment", description: "Alinhamento transversal deste item.", defaultValue: "Automatic" },
      { name: "ShrinkRatio", type: "number", description: "Proporção de redução no modo Custom.", defaultValue: 1 }
    ],
    events: [],
    sourceUrl: uiBase + "UIFlexItem"
  },
  {
    className: "UITableLayout",
    inherits: ["UIGridStyleLayout"],
    category: "layout",
    description: "Organiza GuiObjects irmãos em linhas, colunas e células de tabela.",
    parentClasses: ["GuiObject"],
    properties: [
      { name: "FillEmptySpaceColumns", type: "boolean", description: "Distribui a largura disponível entre as colunas.", defaultValue: false },
      { name: "FillEmptySpaceRows", type: "boolean", description: "Distribui a altura disponível entre as linhas.", defaultValue: false },
      { name: "MajorAxis", type: "Enum.TableMajorAxis", description: "Define se os irmãos diretos representam linhas ou colunas.", defaultValue: "RowMajor" },
      { name: "Padding", type: "UDim2", description: "Espaçamento entre células." }
    ],
    events: [],
    sourceUrl: uiBase + "UITableLayout"
  },
  {
    className: "UICorner",
    category: "modifier",
    description: "Aplica arredondamento aos cantos de um GuiObject.",
    parentClasses: ["GuiObject"],
    properties: [
      { name: "BottomLeftRadius", type: "UDim", description: "Raio independente do canto inferior esquerdo. Disponível nativamente em jogos publicados desde junho de 2026." },
      { name: "BottomRightRadius", type: "UDim", description: "Raio independente do canto inferior direito. Disponível nativamente em jogos publicados desde junho de 2026." },
      { name: "CornerRadius", type: "UDim", description: "Atalho de edição: altera os quatro raios; Studio serializa cada raio individual." },
      { name: "TopLeftRadius", type: "UDim", description: "Raio independente do canto superior esquerdo. Disponível nativamente em jogos publicados desde junho de 2026." },
      { name: "TopRightRadius", type: "UDim", description: "Raio independente do canto superior direito. Disponível nativamente em jogos publicados desde junho de 2026." }
    ],
    events: [],
    sourceUrl: uiBase + "UICorner"
  },
  {
    className: "UIBlur",
    category: "modifier",
    description: "Desfoca o fundo atrás do GuiObject, preservando os filhos; requer habilitar a beta específica UIBlur no Roblox Studio (dezembro de 2026).",
    parentClasses: ["GuiObject"],
    properties: [
      { name: "Color", type: "Color3", description: "Matiz aplicada ao fundo desfocado." },
      { name: "Enabled", type: "boolean", description: "Ativa o efeito.", defaultValue: true },
      { name: "Strength", type: "Enum.UIBlurStrength", description: "Intensidade do desfoque de fundo (beta Studio).", defaultValue: "Heavy" },
      { name: "Transparency", type: "number", description: "Transparência da matiz." }
    ],
    events: [],
    sourceUrl: uiBase + "UIBlur"
  },
  {
    className: "UIStroke",
    category: "modifier",
    description: "Aplica contorno a um GuiObject.",
    parentClasses: ["GuiObject"],
    properties: [
      { name: "ApplyStrokeMode", type: "Enum.ApplyStrokeMode", description: "Define se o contorno é aplicado à borda ou ao texto.", defaultValue: "Contextual" },
      { name: "BorderOffset", type: "UDim", description: "Deslocamento adicional em relação à borda." },
      { name: "BorderStrokePosition", type: "Enum.BorderStrokePosition", description: "Posiciona o contorno dentro, no centro ou fora da borda.", defaultValue: "Outer" },
      { name: "Color", type: "Color3", description: "Cor do contorno." },
      { name: "Enabled", type: "boolean", description: "Ativa ou desativa o contorno.", defaultValue: true },
      { name: "LineJoinMode", type: "Enum.LineJoinMode", description: "Define o acabamento dos vértices: Round, Bevel ou Miter.", defaultValue: "Round" },
      { name: "StrokeSizingMode", type: "Enum.StrokeSizingMode", description: "Define se Thickness usa pixels ou escala relativa.", defaultValue: "FixedSize" },
      { name: "Thickness", type: "number", description: "Espessura do contorno." },
      { name: "Transparency", type: "number", description: "Transparência do contorno." },
      { name: "ZIndex", type: "number", description: "Ordem de renderização entre UIStrokes.", defaultValue: 1 }
    ],
    events: [],
    sourceUrl: uiBase + "UIStroke"
  },

  {
    className: "CanvasGroup",
    inherits: ["GuiObject"],
    category: "container",
    description: "Agrupa descendentes em uma textura achatada com tint e transparência de grupo.",
    parentClasses: ["GuiObject"],
    properties: [
      { name: "GroupColor3", type: "Color3", description: "Colorização aplicada ao grupo." },
      { name: "GroupTransparency", type: "number", description: "Transparência aplicada ao grupo.", defaultValue: 0 }
    ],
    events: [],
    sourceUrl: uiBase + "CanvasGroup"
  },
  {
    className: "UIGridLayout",
    inherits: ["UIGridStyleLayout"],
    category: "layout",
    description: "Organiza irmãos em células uniformes de grade.",
    parentClasses: ["GuiObject"],
    properties: [
      { name: "CellPadding", type: "UDim2", description: "Espaçamento entre células." },
      { name: "CellSize", type: "UDim2", description: "Dimensão das células." },
      { name: "FillDirectionMaxCells", type: "number", description: "Máximo de células por linha ou coluna." },
      { name: "StartCorner", type: "Enum.StartCorner", description: "Canto inicial da grade." }
    ],
    events: [],
    sourceUrl: uiBase + "UIGridLayout"
  },
  {
    className: "UIPageLayout",
    inherits: ["UIGridStyleLayout"],
    category: "layout",
    description: "Organiza irmãos como páginas navegáveis por script ou input.",
    parentClasses: ["GuiObject"],
    properties: [
      { name: "Animated", type: "boolean", description: "Anima transições entre páginas.", defaultValue: true },
      { name: "Circular", type: "boolean", description: "Permite navegação circular.", defaultValue: false },
      { name: "EasingDirection", type: "Enum.EasingDirection", description: "Direção da curva de animação." },
      { name: "EasingStyle", type: "Enum.EasingStyle", description: "Curva de animação." },
      { name: "GamepadInputEnabled", type: "boolean", description: "Habilita navegação por gamepad.", defaultValue: true },
      { name: "Padding", type: "UDim", description: "Espaçamento entre páginas." },
      { name: "ScrollWheelInputEnabled", type: "boolean", description: "Habilita navegação pela roda do mouse.", defaultValue: true },
      { name: "TouchInputEnabled", type: "boolean", description: "Habilita navegação por toque.", defaultValue: true },
      { name: "TweenTime", type: "number", description: "Duração da transição em segundos.", defaultValue: 1 }
    ],
    events: ["PageEnter", "PageLeave", "Stopped"],
    sourceUrl: uiBase + "UIPageLayout"
  },
  {
    className: "UIShadow",
    category: "modifier",
    description: "Renderiza sombra nativa de forma ou texto no GuiObject pai.",
    parentClasses: ["GuiObject"],
    properties: [
      { name: "BlurRadius", type: "UDim", description: "Raio de desfoque relativo ao menor eixo." },
      { name: "Color", type: "Color3", description: "Cor da sombra." },
      { name: "Enabled", type: "boolean", description: "Ativa a sombra.", defaultValue: true },
      { name: "Inset", type: "boolean", description: "Renderiza a sombra dentro do pai.", defaultValue: false },
      { name: "Mode", type: "Enum.ApplyShadowMode", description: "Define sombra de forma ou texto.", defaultValue: "Shape" },
      { name: "Offset", type: "UDim2", description: "Deslocamento relativo ao pai." },
      { name: "ShowBehindParent", type: "boolean", description: "Controla a máscara da sombra atrás do pai.", defaultValue: true },
      { name: "Spread", type: "UDim2", description: "Expansão relativa da sombra." },
      { name: "Transparency", type: "number", description: "Transparência da sombra." },
      { name: "ZIndex", type: "number", description: "Ordem entre sombras irmãs.", defaultValue: -1 }
    ],
    events: [],
    sourceUrl: uiBase + "UIShadow"
  },
  {
    className: "UIGradient",
    category: "modifier",
    description: "Aplica gradiente de cor e transparência ao GuiObject, UIStroke ou UIShadow pai.",
    parentClasses: ["GuiObject", "UIStroke", "UIShadow"],
    properties: [
      { name: "Color", type: "ColorSequence", description: "Sequência de cores do gradiente." },
      { name: "Enabled", type: "boolean", description: "Ativa o gradiente.", defaultValue: true },
      { name: "Offset", type: "Vector2", description: "Deslocamento do gradiente." },
      { name: "Rotation", type: "number", description: "Rotação em graus." },
      { name: "Scale", type: "number", description: "Escala do campo do gradiente.", defaultValue: 1 },
      { name: "TileMode", type: "Enum.GradientTileMode", description: "Extensão dos gradientes: Clamp, Repeat ou Mirror.", defaultValue: "Clamp" },
      { name: "Transparency", type: "NumberSequence", description: "Sequência de transparência." },
      { name: "Type", type: "Enum.GradientType", description: "Geometria do gradiente: Linear, Radial, Conical ou Elliptical.", defaultValue: "Linear" }
    ],
    events: [],
    sourceUrl: uiBase + "UIGradient"
  },
  {
    className: "UIPadding",
    category: "modifier",
    description: "Define o espaçamento interno dos descendentes do GuiObject pai.",
    parentClasses: ["GuiObject"],
    properties: [
      { name: "PaddingBottom", type: "UDim", description: "Espaçamento inferior." },
      { name: "PaddingLeft", type: "UDim", description: "Espaçamento esquerdo." },
      { name: "PaddingRight", type: "UDim", description: "Espaçamento direito." },
      { name: "PaddingTop", type: "UDim", description: "Espaçamento superior." }
    ],
    events: [],
    sourceUrl: uiBase + "UIPadding"
  },
  {
    className: "UIAspectRatioConstraint",
    category: "modifier",
    description: "Mantém uma proporção entre largura e altura do GuiObject pai.",
    parentClasses: ["GuiObject"],
    properties: [
      { name: "AspectRatio", type: "number", description: "Relação entre largura e altura.", defaultValue: 1 },
      { name: "AspectType", type: "Enum.AspectType", description: "Eixo usado para determinar a dimensão." },
      { name: "DominantAxis", type: "Enum.DominantAxis", description: "Eixo dominante da restrição." }
    ],
    events: [],
    sourceUrl: uiBase + "UIAspectRatioConstraint"
  },
  {
    className: "UISizeConstraint",
    category: "modifier",
    description: "Limita as dimensões mínima e máxima do GuiObject pai.",
    parentClasses: ["GuiObject"],
    properties: [
      { name: "MinSize", type: "Vector2", description: "Dimensão mínima." },
      { name: "MaxSize", type: "Vector2", description: "Dimensão máxima." }
    ],
    events: [],
    sourceUrl: uiBase + "UISizeConstraint"
  },
  {
    className: "UITextSizeConstraint",
    category: "modifier",
    description: "Limita o tamanho mínimo e máximo de texto do objeto pai.",
    parentClasses: ["GuiObject"],
    properties: [
      { name: "MinTextSize", type: "number", description: "Tamanho mínimo do texto." },
      { name: "MaxTextSize", type: "number", description: "Tamanho máximo do texto." }
    ],
    events: [],
    sourceUrl: uiBase + "UITextSizeConstraint"
  },
  {
    className: "UIScale",
    category: "modifier",
    description: "Multiplica o tamanho visual do GuiObject pai.",
    parentClasses: ["GuiObject"],
    properties: [
      { name: "Scale", type: "number", description: "Fator de escala.", defaultValue: 1 }
    ],
    events: [],
    sourceUrl: uiBase + "UIScale"
  },
];


/**
 * Writable properties inherited by the concrete classes in this registry.
 * These definitions intentionally cover only properties whose values are
 * represented by the current Roforge document schema.
 */
const inheritedPropertyGroups: Record<string, RobloxComponent["properties"]> = {
  LayerCollector: [
    { name: "Enabled", type: "boolean", description: "Ativa ou desativa a renderização e entrada do contêiner.", defaultValue: true },
    { name: "ResetOnSpawn", type: "boolean", description: "Define se o contêiner é recriado no respawn.", defaultValue: true },
    { name: "ZIndexBehavior", type: "Enum.ZIndexBehavior", description: "Define se ZIndex é ordenado globalmente ou entre irmãos.", defaultValue: "Sibling" }
  ],
  UIGridStyleLayout: [
    { name: "FillDirection", type: "Enum.FillDirection", description: "Direção de preenchimento." },
    { name: "HorizontalAlignment", type: "Enum.HorizontalAlignment", description: "Alinhamento horizontal." },
    { name: "SortOrder", type: "Enum.SortOrder", description: "Critério de ordenação dos irmãos." },
    { name: "VerticalAlignment", type: "Enum.VerticalAlignment", description: "Alinhamento vertical." }
  ],
  GuiObject: [
    { name: "Active", type: "boolean", description: "Define se o objeto captura entrada do usuário." },
    { name: "AnchorPoint", type: "Vector2", description: "Origem relativa usada para posicionar e dimensionar o objeto." },
    { name: "AutomaticSize", type: "Enum.AutomaticSize", description: "Controla o dimensionamento automático pelo conteúdo." },
    { name: "BackgroundColor3", type: "Color3", description: "Cor de fundo do objeto." },
    { name: "BackgroundTransparency", type: "number", description: "Transparência do fundo, de 0 a 1." },
    { name: "BorderColor3", type: "Color3", description: "Cor da borda." },
    { name: "BorderMode", type: "Enum.BorderMode", description: "Modo de desenho da borda." },
    { name: "BorderSizePixel", type: "number", description: "Espessura da borda em pixels." },
    { name: "ClipsDescendants", type: "boolean", description: "Recorta descendentes que ultrapassam os limites do objeto." },
    { name: "InputSink", type: "Enum.InputSink", description: "Controla quais entradas são consumidas pelo objeto.", defaultValue: "None" },
    { name: "Interactable", type: "boolean", description: "Permite ou bloqueia interação com o objeto." },
    { name: "LayoutOrder", type: "number", description: "Ordem usada por layouts que classificam por LayoutOrder." },
    { name: "Position", type: "UDim2", description: "Posição relativa e em pixels." },
    { name: "Rotation", type: "number", description: "Rotação em graus." },
    { name: "Selectable", type: "boolean", description: "Permite seleção por navegação de interface." },
    { name: "SelectionOrder", type: "number", description: "Ordem de navegação por seleção." },
    { name: "Size", type: "UDim2", description: "Dimensões relativas e em pixels." },
    { name: "SizeConstraint", type: "Enum.SizeConstraint", description: "Eixo usado para aplicar restrições de tamanho." },
    { name: "Visible", type: "boolean", description: "Controla a visibilidade do objeto e de seus descendentes." },
    { name: "ZIndex", type: "number", description: "Ordem de desenho do objeto." }
  ],
  GuiButton: [
    { name: "AutoButtonColor", type: "boolean", description: "Ativa a alteração automática de cor ao interagir." },
    { name: "Modal", type: "boolean", description: "Controla o bloqueio do cursor enquanto o botão está visível." },
    { name: "Selected", type: "boolean", description: "Indica se o botão está no estado selecionado." },
    { name: "Style", type: "Enum.ButtonStyle", description: "Estilo visual predefinido do botão." }
  ],
  GuiText: [
    { name: "Font", type: "Enum.Font", description: "Fonte usada para renderizar o texto." },
    { name: "LineHeight", type: "number", description: "Espaçamento entre linhas como múltiplo da altura da fonte." },
    { name: "MaxVisibleGraphemes", type: "number", description: "Limita a quantidade de grafemas visíveis." },
    { name: "RichText", type: "boolean", description: "Interpreta marcação RichText no conteúdo." },
    { name: "Text", type: "string", description: "Conteúdo textual exibido." },
    { name: "TextColor3", type: "Color3", description: "Cor do texto." },
    { name: "TextDirection", type: "Enum.TextDirection", description: "Direção de renderização do texto." },
    { name: "TextScaled", type: "boolean", description: "Ajusta o tamanho do texto ao espaço disponível." },
    { name: "TextSize", type: "number", description: "Altura do texto em pixels." },
    { name: "TextStrokeColor3", type: "Color3", description: "Cor do contorno do texto." },
    { name: "TextStrokeTransparency", type: "number", description: "Transparência do contorno do texto." },
    { name: "TextTransparency", type: "number", description: "Transparência do texto." },
    { name: "TextTruncate", type: "Enum.TextTruncate", description: "Comportamento de truncamento do texto." },
    { name: "TextWrapped", type: "boolean", description: "Permite quebra automática de linha." },
    { name: "TextXAlignment", type: "Enum.TextXAlignment", description: "Alinhamento horizontal do texto." },
    { name: "TextYAlignment", type: "Enum.TextYAlignment", description: "Alinhamento vertical do texto." }
  ],
  GuiImage: [
    { name: "Image", type: "string", description: "Identificador do asset de imagem Roblox." },
    { name: "ImageColor3", type: "Color3", description: "Colorização aplicada à imagem." },
    { name: "ImageRectOffset", type: "Vector2", description: "Deslocamento da região exibida de uma spritesheet." },
    { name: "ImageRectSize", type: "Vector2", description: "Dimensão da região exibida de uma spritesheet." },
    { name: "SliceCenter", type: "Rect", description: "Retângulo de corte que preserva os cantos da imagem em nove fatias." },
    { name: "SliceScale", type: "number", description: "Escala das bordas preservadas pelo modo Slice.", defaultValue: 1 },
    { name: "ImageTransparency", type: "number", description: "Transparência da imagem." },
    { name: "ResampleMode", type: "Enum.ResamplerMode", description: "Modo de reamostragem da imagem." },
    { name: "ScaleType", type: "Enum.ScaleType", description: "Modo de ajuste da imagem ao retângulo." },
    { name: "TileSize", type: "UDim2", description: "Dimensão dos ladrilhos quando ScaleType usa Tile." }
  ]
};

export function getComponentProperties(className: string): RobloxComponent["properties"] {
  const component = components.find((item) => item.className === className);
  if (!component) return [];

  const merged = new Map<string, RobloxComponent["properties"][number]>();
  for (const groupName of component.inherits ?? []) {
    for (const property of inheritedPropertyGroups[groupName] ?? []) {
      merged.set(property.name, property);
    }
  }
  for (const property of component.properties) {
    merged.set(property.name, property);
  }
  return [...merged.values()].map((property) => {
    const enumMatch = /^Enum\.([A-Za-z_][A-Za-z0-9_]*)$/.exec(property.type);
    return enumMatch ? { ...property, enumOptions: robloxEnumOptions(enumMatch[1]) } : property;
  });
}
