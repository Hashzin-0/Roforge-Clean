export const LEGAL_VERSION="2026-12-15";
export type LegalSection={heading:string;paragraphs:string[]};
export type LegalPolicy={slug:string;title:string;summary:string;sections:LegalSection[]};
export const POLICIES:LegalPolicy[]=[
 {slug:"termos",title:"Termos de uso",summary:"Regras de utilização, riscos inerentes a conteúdo de terceiros, deveres dos autores e direitos preservados por lei.",sections:[
  {heading:"Natureza da plataforma",paragraphs:[
   "O Roforge disponibiliza um editor Roblox e um catálogo comunitário de Skills, agentes, servidores MCP, Vaults, arquivos e assets enviados por terceiros. O conteúdo pode apresentar falhas, vulnerabilidades, licença restritiva, comportamento malicioso ou inconsistências. A presença no catálogo, uma auditoria automatizada, avaliação positiva ou selo não constitui certificação de segurança.",
   "O software foi desenvolvido com assistência de sistemas de inteligência artificial. Isso é divulgado como informação de transparência, não como demonstração de insegurança inevitável. A plataforma busca implementar controles de segurança, porém não pode garantir ausência absoluta de falhas. É proibido inserir documentos de identidade, credenciais, dados pessoais sensíveis e informações confidenciais em publicações ou evidências."
  ]},
  {heading:"Sons das experiências sazonais",paragraphs:[
   "A experiência de Ano Novo pode reproduzir tique-taques, sinos, impactos e fogos, inclusive ao tocar na página. O som é opcional: pedimos uma autorização separada na data comemorativa. Aceitar estes termos não ativa o áudio. Você pode manter a experiência silenciosa ou revogar a autorização nas configurações de experiências sazonais. O navegador ainda pode exigir um toque para liberar a reprodução."
  ]},
  {heading:"Risco do uso de arquivos",paragraphs:[
   "O usuário deve verificar a origem, a integridade, a licença e a compatibilidade de cada arquivo; realizar inspeção independente e utilizar ambiente isolado antes de executar ou instalar programas desconhecidos. A decisão de utilizar conteúdo de terceiros envolve riscos assumidos pelo usuário, dentro dos limites permitidos pela legislação.",
   "Não há garantia contratual de que materiais de terceiros sejam livres de vírus, erros, falhas de segurança, consequências econômicas, perda de dados ou problemas de direitos autorais. Cláusulas de limitação de responsabilidade não excluem responsabilidades que a legislação brasileira considere indisponíveis."
  ]},
  {heading:"Conteúdos e licenciamento",paragraphs:[
   "O emissor de um arquivo declara possuir os direitos ou permissões necessários para compartilhá-lo, identifica autores e licenças aplicáveis e não deve publicar malware, instruções para fraude ou conteúdo ilícito. Materiais publicados podem ser copiados de acordo com a licença fornecida e a legislação aplicável.",
   "A revogação de autorização futura, o encerramento da conta ou a retirada de determinado conteúdo do Roforge não desfaz automaticamente cópias já legitimamente compartilhadas com terceiros. A continuidade do tratamento por destinatários depende da base legal e dos direitos incidentes; pedidos cabíveis serão avaliados."
  ]},
  {heading:"Segurança, denúncias e penalidades",paragraphs:[
   "Tentativas de manipular avaliações, Hypes, denúncias ou reputação podem causar retenção das interações, congelamento preventivo, suspensão ou banimento, conforme regras e revisão. O autor e o conteúdo podem ser congelados ao atingir 11 denúncias independentes elegíveis enquanto ocorre análise.",
   "Avisos por arquivo malicioso dependem de confirmação técnica ou revisão humana. O usuário tem direito a recorrer; denúncias de boa-fé não são punidas automaticamente porque o recurso foi liberado."
  ]},
  {heading:"Responsabilidades legais inafastáveis",paragraphs:[
   "Nenhuma disposição destes termos impede o exercício de direitos perante órgãos de defesa do consumidor, a ANPD, autoridades policiais ou o Poder Judiciário. Obrigações legais relativas à segurança dos dados, comunicação de incidentes e reparação de danos, quando aplicáveis, permanecem vigentes.",
   "O Roforge pode modificar o catálogo, retirar conteúdo inseguro e atualizar os termos, mantendo histórico da versão aplicável e disponibilizando informação sobre alterações relevantes."
  ]}
 ]},
 {slug:"privacidade",title:"Política de privacidade",summary:"Quais dados são efetivamente tratados, finalidades, fundamentos e direitos do titular.",sections:[
  {heading:"Quais dados podem ser tratados",paragraphs:[
   "Contas utilizam autenticação Supabase/Google. Podem existir identificador de conta, e-mail e dados de perfil retornados pelo provedor, nome público, imagem, preferências, arquivos enviados, interações, comentários, avaliações, denúncias, sessões e registros técnicos da infraestrutura. Candidaturas opcionais à equipe também armazenam o cargo escolhido, justificativa, situação da inscrição e histórico de análise administrativa.",
   "O Roforge adota minimização: não solicita CPF, RG, telefone, endereço residencial, data de nascimento, dados de saúde, biometria ou outras categorias sensíveis para criar contas. Dados pessoais comuns de autenticação e uso continuam protegidos pela LGPD. Arquivos e textos fornecidos voluntariamente podem conter dados pessoais; não envie dados sensíveis, credenciais, segredos ou informações de terceiros sem fundamento legal."
  ]},
  {heading:"Finalidades e bases legais",paragraphs:[
   "A autenticação, disponibilização da conta, entrega de serviços, moderação, auditoria e prevenção de abuso podem se fundamentar em execução de contrato, cumprimento de obrigação legal, exercício regular de direitos ou legítimo interesse, conforme o caso e os requisitos da LGPD.",
   "Analítica e personalização opcionais dependem de consentimento específico quando aplicável, que pode ser recusado ou revogado sem impedir funcionalidades essenciais. Segurança e prevenção de fraude não são automaticamente desligadas quando o consentimento para analytics é revogado."
  ]},
  {heading:"Destinatários e operadores",paragraphs:[
   "Os serviços podem envolver Supabase (autenticação, banco de dados e armazenamento), Google (OAuth quando utilizado), infraestrutura de hospedagem, bibliotecas de segurança e serviços técnicos necessários à operação. Dados compartilhados publicamente podem ser acessados e copiados por terceiros.",
   "Para visitantes sem sessão, o Google Identity Services pode carregar o seletor de contas do Google e tratar dados técnicos conforme a política do Google. Ao escolher uma conta, a credencial de identidade é enviada ao Supabase para autenticação; o Roforge não recebe a senha do Google. O login convencional continua disponível.",
   "O assistente de voz Gemini Live é opcional. Ao ativá-lo clicando no robô, o navegador solicita permissão de microfone e transmite áudio diretamente ao serviço Google Gemini por WebSocket autenticado com token efêmero; o Roforge não recebe nem armazena uma transcrição desse áudio. A Google processa esse conteúdo para gerar as respostas. O usuário pode silenciar ou encerrar a sessão a qualquer momento. O uso pode envolver transferência internacional e está sujeito às condições aplicáveis do provedor.",
   "Evidências enviadas para avaliações podem ser analisadas pelo serviço Google Gemini, quando configurado, exclusivamente para triagem técnica consultiva; essa análise não comprova execução ou eficácia nem dispensa revisão humana. Remova dados pessoais, segredos e informações de terceiros antes de enviar arquivos. O Roforge não comercializa dados pessoais com anunciantes. Transferências internacionais e condições de processamento dos operadores devem ser avaliadas pelo controlador antes da operação pública."
  ]},
  {heading:"Retenção, segurança e incidentes",paragraphs:[
   "Dados são mantidos pelo tempo necessário às finalidades declaradas e bases legais aplicáveis. Registros técnicos antifraude são minimizados e pseudonimizados, mas não são necessariamente anônimos. Cópias de segurança, registros obrigatórios ou evidências necessárias ao exercício regular de direitos podem permanecer pelo prazo legal aplicável.",
   "São adotados controles como autenticação, RLS, auditoria de uploads e armazenamento privado. Nenhum sistema fornece garantia absoluta contra invasões ou vazamentos. A plataforma mantém as obrigações legais de adotar medidas de segurança e comunicar incidentes relevantes conforme legislação e regulação da ANPD."
  ]},
  {heading:"Seus direitos",paragraphs:[
   "Na área de privacidade, o titular pode consultar ou exportar os dados disponíveis, corrigir o perfil, retirar consentimentos opcionais, apresentar requerimento e solicitar exclusão da conta. Pedidos adicionais de acesso, portabilidade, oposição, informação e revisão poderão ser registrados no canal de direitos do titular.",
   "A exclusão da conta remove o registro de autenticação e informações pessoais vinculadas, enquanto materiais públicos previamente compartilhados poderão continuar disponíveis de forma desvinculada da conta quando houver base legítima e o titular não solicitar sua retirada. Pode ser solicitada também a remoção do conteúdo público de sua autoria. Cópias independentes de terceiros não podem ser revogadas tecnicamente pelo Roforge."
  ]}
 ]},
 {slug:"cookies",title:"Política de cookies",summary:"Cookies essenciais e opções revogáveis de análise e personalização.",sections:[
  {heading:"Necessários",paragraphs:[
   "Cookies e armazenamento técnico essenciais podem manter sessão de login e segurança, autenticação Supabase e o registro local da escolha de privacidade. Quando estritamente necessários, não são condicionados a consentimento opcional, mas devem ser informados."
  ]},
  {heading:"Opcionais",paragraphs:[
   "A preferência por análise de utilização e personalização é desativada por padrão. A escolha é salva localmente e, para titulares autenticados, pode ser registrada na conta. Nenhum cookie de finalidade não essencial será introduzido sem mecanismo de opt-in apropriado.",
   "A opção de recusar é disponibilizada com a mesma facilidade da de aceitar. As escolhas podem ser alteradas na página de privacidade e terão validade de acordo com a versão da política."
  ]}
 ]},
 {slug:"comunidade",title:"Regras da comunidade",summary:"Conteúdo permitido, proibição de malware e conduta em avaliações e denúncias.",sections:[
  {heading:"Publicações",paragraphs:[
   "É proibido enviar vírus, código malicioso, instruções deliberadamente perigosas, material ilegal ou informações que infrinjam direitos de terceiros. O autor deve fornecer fonte e licença e responder por suas declarações e comportamento, observadas as regras legais aplicáveis."
  ]},
  {heading:"Integridade das interações",paragraphs:[
   "Autoavaliações e autohypes são proibidos. Criação coordenada de contas para manipular notas, denúncias, visualizações ou reputação pode levar à retenção de votos e investigação. Contas compartilhando a mesma rede não são presumidas pertencentes à mesma pessoa por esse motivo isoladamente."
  ]},
  {heading:"Denúncias",paragraphs:[
   "Relatos devem ser específicos e realizados de boa-fé. Denúncias deliberadamente falsas ou coordenadas para prejudicar autores podem ser sancionadas somente após revisão e evidências. Discordar de um resultado de moderação não constitui fraude."
  ]}
 ]},
 {slug:"moderacao",title:"Política de moderação",summary:"Auditorias, congelamento preventivo, decisões e recurso.",sections:[
  {heading:"Congelamento preventivo",paragraphs:[
   "Quando uma publicação acumula 11 denúncias de contas independentes elegíveis, pode ser temporariamente retirada dos resultados, indisponibilizada para download e submetida à análise. O autor pode ter operações de escrita suspensas durante a investigação.",
   "A elegibilidade considera idade mínima da conta e outros sinais de integridade. O limiar não é prova de malícia nem gera banimento definitivo automático."
  ]},
  {heading:"Revisão e direito de resposta",paragraphs:[
   "Decisões de restaurar, remover ou bloquear conteúdo devem ser documentadas, com acesso a contestação e revisão por responsável autorizado. Uma denúncia não gera penalização ao denunciante simplesmente porque a publicação foi considerada regular."
  ]}
 ]},
 {slug:"seguranca",title:"Política de segurança",summary:"Auditoria técnica, limites das garantias e boas práticas.",sections:[
  {heading:"Verificação de arquivos",paragraphs:[
   "Uploads são avaliados por verificações estáticas e antivírus quando disponível. Falsos negativos e falsos positivos podem ocorrer. Mesmo arquivos aprovados podem apresentar riscos: execute somente em ambiente controlado.",
   "Relatórios de auditoria refletem critérios técnicos e o instante da análise. Eles não garantem execução segura, inexistência de vulnerabilidades ou conformidade de licenças."
  ]},
  {heading:"Segurança dos dados e divulgação",paragraphs:[
   "O banco de dados e os serviços dependem de controles de autenticação, autorização, RLS, registros e segregação de arquivos. Desenvolvimento com assistência de IA não dispensa testes, revisões nem medidas de segurança.",
   "Um incidente isolado não comprova automaticamente culpa, dano ou obrigação de indenizar: circunstâncias, segurança adotada, dano e nexo causal são avaliados conforme a lei. Dados pessoais comuns também precisam de proteção. Em caso de incidente com risco ou dano relevante, permanecem os deveres de avaliação e comunicação previstos pela LGPD e pela ANPD."
  ]}
 ]},
 {slug:"penalidades",title:"Política de penalidades",summary:"Avisos, suspensões, reincidência e revisão.",sections:[
  {heading:"Infrações confirmadas",paragraphs:[
   "Primeiro envio malicioso confirmado: primeiro aviso e suspensão de seis horas. Segunda infração confirmada: segundo aviso e suspensão de seis horas. Terceira: suspensão de 30 dias. Reincidência posterior: banimento permanente, sujeito a recurso.",
   "Uma detecção técnica preliminar inicia quarentena/revisão; não é automaticamente considerada infração definitiva. Em casos confirmados, sanções precisam de evidências e registro auditável."
  ]},
  {heading:"Denúncias e fraude",paragraphs:[
   "Recursos e autores podem ser congelados preventivamente após mais de dez denúncias elegíveis. Usuários que apresentem denúncias comprovadamente falsas com intenção de manipulação podem receber sanções próprias, mediante análise.",
   "Existe canal de recurso para suspensões temporárias, banimentos permanentes e decisões de moderação."
  ]}
 ]},
 {slug:"direitos-autorais",title:"Direitos autorais e licenças",summary:"Autores, arquivos de terceiros, atribuições e pedidos de retirada.",sections:[
  {heading:"Licenças de terceiros",paragraphs:[
   "Disponibilidade pública ou código aberto não significa automaticamente ausência de restrições de redistribuição. Os usuários devem observar os termos de cada licença, atribuições, condições de derivação e direitos dos autores.",
   "Publicações com direitos incertos podem ser retiradas ou revisadas. O Roforge não se apresenta como titular dos direitos autorais de conteúdos enviados por terceiros."
  ]},
  {heading:"Retirada",paragraphs:[
   "Pedidos de remoção devem identificar o recurso, o titular, o fundamento e informações suficientes para análise. A retirada do catálogo não garante o apagamento de cópias obtidas anteriormente por terceiros."
  ]}
 ]},
 {slug:"dados",title:"Gestão de dados e exclusão de conta",summary:"Exportar, corrigir, revogar autorizações e excluir definitivamente a conta.",sections:[
  {heading:"Controles do usuário",paragraphs:[
   "Acesse /configuracoes/privacidade para gerenciar consentimentos, exportar informações disponíveis, apresentar solicitações de direitos e confirmar a exclusão da conta.",
   "A revogação de consentimentos opcionais não cancela automaticamente tratamentos que dependam legitimamente de outras bases legais. A exclusão pode ser limitada por obrigações legais específicas de retenção."
  ]},
  {heading:"Conteúdo anteriormente compartilhado",paragraphs:[
   "Uma autorização ou publicação já concretizada não pode ser desfeita retroativamente em todas as cópias legitimamente obtidas por outras pessoas. A permanência de conteúdos públicos no catálogo exige justificativa, desvinculação da identidade pessoal ou outra providência apropriada.",
   "Na exclusão de conta, é disponibilizada a escolha de remover também materiais públicos sob controle direto do Roforge. Cópias externas, repositórios independentes e publicações derivadas obedecem às respectivas responsabilidades e bases legais."
  ]}
 ]},
 {slug:"transparencia",title:"Transparência de algoritmos",summary:"Como funcionam reputação, detecção de abuso e métricas.",sections:[
  {heading:"Reputação",paragraphs:[
   "O indicador de reputação usa publicações aprovadas, avaliações verificadas, manutenção e infrações confirmadas, com peso e critérios documentados. Conta nova sem histórico suficiente é exibida como não classificada, e não automaticamente como suspeita.",
   "A reputação é informativa e sujeita a revisão. Indicadores não representam garantia jurídica ou técnica de confiabilidade."
  ]},
  {heading:"Detecção de manipulação",paragraphs:[
   "O sistema observa padrões temporais, idade da conta, interações coordenadas e sinais técnicos pseudonimizados. Compartilhar IP, dispositivo ou rede não comprova identidade comum.",
   "Ações suspeitas podem ser temporariamente retidas; penalidades graves exigem apuração, registro e possibilidade de contestação."
  ]},
  {heading:"Métricas de uso",paragraphs:[
   "A utilização ativa considera sessões autenticadas recentes; o total histórico contabiliza usuários distintos registrados nos eventos que o Roforge pode observar. Uso offline ou externo sem integração não é mensurável. As métricas não devem ser divulgadas como estimativas de todos os usuários reais."
  ]}
 ]}
];
export function getPolicy(slug:string){return POLICIES.find(p=>p.slug===slug);}
