import {NextRequest} from "next/server";
import {handleCommunity} from "@/lib/server/community-api";
type Obj=Record<string,unknown>;
type ResponseText={content:Array<{type:"text";text:string}>;isError?:boolean};
const id={type:"string",format:"uuid"} as const;
const text={type:"string"} as const;
const basic={type:"object",properties:{},additionalProperties:true} as const;
const defs=[
 ["community_upload","Enviar Skill/Agent/MCP/asset com arquivos; audita automaticamente antes de publicar.",{namespace:text,kind:text,slug:text,title:text,description:text,files:{type:"array",items:basic}}],
 ["community_list","Listar submissões públicas e filtros.",{namespace:text,sort:text,q:text,limit:{type:"integer"}}],
 ["community_status","Consultar submissão e status (privado somente do autor).",{namespace:text,id}],
 ["community_audit","Consultar relatório completo da auditoria da submissão própria.",{namespace:text,id}],
 ["community_update","Atualizar metadados e disponibilidade (available, development, soon) da publicação própria; liberação exige auditoria limpa.",{namespace:text,id,changes:basic}],
 ["community_delete","Remover contribuição própria.",{namespace:text,id}],
 ["community_star","Adicionar ou remover estrela de uma publicação.",{namespace:text,submission_id:id,active:{type:"boolean"}}],
 ["community_hype","Adicionar ou remover Hype para ranking Top.",{namespace:text,submission_id:id,active:{type:"boolean"}}],
 ["community_comment","Criar comentário com sentimento positivo, negativo ou neutro.",{namespace:text,submission_id:id,body:text,sentiment:text}],
 ["community_comments","Listar comentários.",{namespace:text,id}],
 ["community_review","Enviar avaliação com evidência de uso e de resultado, imagens/vídeos Base64; exige antivírus ativo.",{namespace:text,submission_id:id,rating:text,task_description:text,commentary:text,before:basic,after:basic}],
 ["community_reviews","Listar avaliações verificadas.",{namespace:text,id}],
 ["community_evidence","Obter URL temporária de evidência verificada.",{namespace:text,id,stage:text}],
 ["community_evidence_precheck","Triagem local de evidências antes/depois; não comprova execução nem autenticidade; exige autenticação.",{namespace:text,before:basic,after:basic}],
 ["community_rankings","Consultar classificação Top baseada em Hypes.",{namespace:text,limit:{type:"integer"}}],
 ["community_profile","Consultar perfil público e trabalhos do autor.",{username:text}],
 ["community_profile_update","Editar perfil próprio autenticado.",{changes:basic}],
 ["community_report","Denunciar contribuição.",{namespace:text,submission_id:id,reason:text}],
 ["community_moderate","Moderação institucional, requer permissão administrativa.",{namespace:text,entity:text,id,decision:text}],
 ["community_follow","Seguir autor e escolher categorias de novas publicações.",{author_id:id,categories:{type:"array",items:text}}],
 ["community_unfollow","Deixar de seguir autor.",{author_id:id}],
 ["community_follows","Listar autores acompanhados.",{}],
 ["community_notifications","Consultar notificações pessoais.",{limit:{type:"integer"}}],
 ["community_notification_read","Marcar notificação como lida.",{id}],
 ["community_notification_read_all","Marcar todas as notificações como lidas.",{}],
 ["community_watch","Acompanhar atualizações de publicação específica.",{namespace:text,submission_id:id,on_release:{type:"boolean"},on_security:{type:"boolean"},on_support:{type:"boolean"},on_discussion:{type:"boolean"},on_request:{type:"boolean"}}],
 ["community_unwatch","Deixar de acompanhar publicação.",{namespace:text,submission_id:id}],
 ["community_watches","Listar publicações acompanhadas.",{namespace:text}],
 ["community_threads","Listar discussões ou pedidos em grupos; pedidos têm estados não visto/visto, analisando/em andamento e finalizados/recusados/duplicados.",{namespace:text,submission_id:id,kind:text,group:text,status:text}],
 ["community_thread_create","Criar discussão ou pedido comunitário.",{namespace:text,submission_id:id,kind:text,title:text,body:text}],
 ["community_thread_detail","Ler tópico e respostas.",{namespace:text,id}],
 ["community_thread_status","Mudar indicador do tópico em sua mesma página.",{namespace:text,id,status:text}],
 ["community_thread_reply","Responder a discussão ou pedido.",{namespace:text,thread_id:id,body:text}],
 ["community_request_seen","Marcar pedido não visto como visto pelo autor da publicação.",{namespace:text,id}],
 ["community_request_vote","Apoiar ou retirar apoio de pedido.",{namespace:text,thread_id:id,active:{type:"boolean"}}],
 ["community_versions","Listar versões auditadas e changelog.",{namespace:text,submission_id:id}],
 ["community_version_upload","Enviar nova versão para auditoria e publicação, sem herdar aprovação anterior.",{namespace:text,submission_id:id,version:text,changelog:text,files:{type:"array",items:basic}}],
 ["community_version_download","Obter URL temporária para arquivo de versão aprovada.",{namespace:text,submission_id:id,version:text,path:text}],
 ["community_support","Declarar status de suporte do próprio pacote.",{namespace:text,id,status:text}]
] as const;

const phase4ToolDefinitions=[
 {
  "name": "community_resource_search",
  "description": "Pesquisar Skills/agents/MCPs/Vaults/assets e publicações",
  "inputSchema": {
   "type": "object",
   "properties": {
    "namespace": {
     "type": "string",
     "enum": [
      "v3",
      "v3.5"
     ]
    },
    "q": {
     "type": "string"
    },
    "limit": {
     "type": "integer"
    }
   },
   "required": [
    "q"
   ],
   "additionalProperties": true
  }
 },
 {
  "name": "community_relations",
  "description": "Consultar requisitos, incompatibilidades e combos de um recurso",
  "inputSchema": {
   "type": "object",
   "properties": {
    "namespace": {
     "type": "string",
     "enum": [
      "v3",
      "v3.5"
     ]
    },
    "resource_key": {
     "type": "string"
    }
   },
   "required": [
    "resource_key"
   ],
   "additionalProperties": true
  }
 },
 {
  "name": "community_dependency_tree",
  "description": "Resolver árvore e ordem teórica de dependências",
  "inputSchema": {
   "type": "object",
   "properties": {
    "namespace": {
     "type": "string",
     "enum": [
      "v3",
      "v3.5"
     ]
    },
    "resource_key": {
     "type": "string"
    }
   },
   "required": [
    "resource_key"
   ],
   "additionalProperties": true
  }
 },
 {
  "name": "community_suggestions",
  "description": "Sugerir recursos semelhantes por metadados",
  "inputSchema": {
   "type": "object",
   "properties": {
    "namespace": {
     "type": "string",
     "enum": [
      "v3",
      "v3.5"
     ]
    },
    "resource_key": {
     "type": "string"
    }
   },
   "required": [
    "resource_key"
   ],
   "additionalProperties": true
  }
 },
 {
  "name": "community_relation_add",
  "description": "Cadastrar requisito, biblioteca externa ou sugestão de combinação",
  "inputSchema": {
   "type": "object",
   "properties": {
    "namespace": {
     "type": "string",
     "enum": [
      "v3",
      "v3.5"
     ]
    },
    "source_key": {
     "type": "string"
    },
    "target_key": {
     "type": "string"
    },
    "relation": {
     "type": "string"
    },
    "version_constraint": {
     "type": "string"
    },
    "notes": {
     "type": "string"
    },
    "target_label": {
     "type": "string"
    },
    "target_url": {
     "type": "string"
    }
   },
   "required": [
    "source_key",
    "target_key",
    "relation"
   ],
   "additionalProperties": true
  }
 },
 {
  "name": "community_relation_moderate",
  "description": "Aprovar ou rejeitar sugestão enviada por terceiros",
  "inputSchema": {
   "type": "object",
   "properties": {
    "namespace": {
     "type": "string",
     "enum": [
      "v3",
      "v3.5"
     ]
    },
    "id": {
     "type": "string"
    },
    "status": {
     "type": "string"
    }
   },
   "required": [
    "id",
    "status"
   ],
   "additionalProperties": true
  }
 },
 {
  "name": "community_relation_remove",
  "description": "Excluir relação de catálogo",
  "inputSchema": {
   "type": "object",
   "properties": {
    "namespace": {
     "type": "string",
     "enum": [
      "v3",
      "v3.5"
     ]
    },
    "id": {
     "type": "string"
    }
   },
   "required": [
    "id"
   ],
   "additionalProperties": true
  }
 },
 {
  "name": "community_collections",
  "description": "Listar coleções públicas, minhas ou seguidas",
  "inputSchema": {
   "type": "object",
   "properties": {
    "namespace": {
     "type": "string",
     "enum": [
      "v3",
      "v3.5"
     ]
    },
    "mode": {
     "type": "string"
    }
   },
   "required": [],
   "additionalProperties": true
  }
 },
 {
  "name": "community_collection_detail",
  "description": "Consultar coleção e recursos relacionados",
  "inputSchema": {
   "type": "object",
   "properties": {
    "namespace": {
     "type": "string",
     "enum": [
      "v3",
      "v3.5"
     ]
    },
    "id": {
     "type": "string"
    }
   },
   "required": [
    "id"
   ],
   "additionalProperties": true
  }
 },
 {
  "name": "community_collection_for_resource",
  "description": "Coleções públicas que incluem este recurso",
  "inputSchema": {
   "type": "object",
   "properties": {
    "namespace": {
     "type": "string",
     "enum": [
      "v3",
      "v3.5"
     ]
    },
    "resource_key": {
     "type": "string"
    }
   },
   "required": [
    "resource_key"
   ],
   "additionalProperties": true
  }
 },
 {
  "name": "community_collection_create",
  "description": "Criar coleção privada, pública ou não listada",
  "inputSchema": {
   "type": "object",
   "properties": {
    "namespace": {
     "type": "string",
     "enum": [
      "v3",
      "v3.5"
     ]
    },
    "slug": {
     "type": "string"
    },
    "title": {
     "type": "string"
    },
    "description": {
     "type": "string"
    },
    "visibility": {
     "type": "string"
    },
    "cover_url": {
     "type": "string"
    }
   },
   "required": [
    "slug",
    "title"
   ],
   "additionalProperties": true
  }
 },
 {
  "name": "community_collection_update",
  "description": "Editar coleção própria",
  "inputSchema": {
   "type": "object",
   "properties": {
    "namespace": {
     "type": "string",
     "enum": [
      "v3",
      "v3.5"
     ]
    },
    "id": {
     "type": "string"
    },
    "changes": {
     "type": "object",
     "additionalProperties": true
    }
   },
   "required": [
    "id",
    "changes"
   ],
   "additionalProperties": true
  }
 },
 {
  "name": "community_collection_delete",
  "description": "Excluir coleção própria",
  "inputSchema": {
   "type": "object",
   "properties": {
    "namespace": {
     "type": "string",
     "enum": [
      "v3",
      "v3.5"
     ]
    },
    "id": {
     "type": "string"
    }
   },
   "required": [
    "id"
   ],
   "additionalProperties": true
  }
 },
 {
  "name": "community_collection_item_add",
  "description": "Adicionar recurso curado à coleção",
  "inputSchema": {
   "type": "object",
   "properties": {
    "namespace": {
     "type": "string",
     "enum": [
      "v3",
      "v3.5"
     ]
    },
    "collection_id": {
     "type": "string"
    },
    "resource_key": {
     "type": "string"
    },
    "position": {
     "type": "integer"
    },
    "notes": {
     "type": "string"
    }
   },
   "required": [
    "collection_id",
    "resource_key"
   ],
   "additionalProperties": true
  }
 },
 {
  "name": "community_collection_item_update",
  "description": "Reordenar item da coleção",
  "inputSchema": {
   "type": "object",
   "properties": {
    "namespace": {
     "type": "string",
     "enum": [
      "v3",
      "v3.5"
     ]
    },
    "id": {
     "type": "string"
    },
    "changes": {
     "type": "object",
     "additionalProperties": true
    }
   },
   "required": [
    "id",
    "changes"
   ],
   "additionalProperties": true
  }
 },
 {
  "name": "community_collection_item_remove",
  "description": "Remover item da coleção",
  "inputSchema": {
   "type": "object",
   "properties": {
    "namespace": {
     "type": "string",
     "enum": [
      "v3",
      "v3.5"
     ]
    },
    "id": {
     "type": "string"
    }
   },
   "required": [
    "id"
   ],
   "additionalProperties": true
  }
 },
 {
  "name": "community_collection_follow",
  "description": "Seguir ou deixar de seguir uma coleção",
  "inputSchema": {
   "type": "object",
   "properties": {
    "namespace": {
     "type": "string",
     "enum": [
      "v3",
      "v3.5"
     ]
    },
    "id": {
     "type": "string"
    },
    "active": {
     "type": "boolean"
    }
   },
   "required": [
    "id"
   ],
   "additionalProperties": true
  }
 },
 {
  "name": "community_roadmap",
  "description": "Consultar roadmap por recurso",
  "inputSchema": {
   "type": "object",
   "properties": {
    "namespace": {
     "type": "string",
     "enum": [
      "v3",
      "v3.5"
     ]
    },
    "resource_key": {
     "type": "string"
    }
   },
   "required": [
    "resource_key"
   ],
   "additionalProperties": true
  }
 },
 {
  "name": "community_roadmap_create",
  "description": "Criar etapa do roadmap",
  "inputSchema": {
   "type": "object",
   "properties": {
    "namespace": {
     "type": "string",
     "enum": [
      "v3",
      "v3.5"
     ]
    },
    "resource_key": {
     "type": "string"
    },
    "title": {
     "type": "string"
    },
    "description": {
     "type": "string"
    },
    "status": {
     "type": "string"
    },
    "target_version": {
     "type": "string"
    },
    "progress": {
     "type": "integer"
    },
    "position": {
     "type": "integer"
    },
    "request_thread_id": {
     "type": "string"
    }
   },
   "required": [
    "resource_key",
    "title"
   ],
   "additionalProperties": true
  }
 },
 {
  "name": "community_roadmap_update",
  "description": "Editar etapa de roadmap",
  "inputSchema": {
   "type": "object",
   "properties": {
    "namespace": {
     "type": "string",
     "enum": [
      "v3",
      "v3.5"
     ]
    },
    "id": {
     "type": "string"
    },
    "changes": {
     "type": "object",
     "additionalProperties": true
    }
   },
   "required": [
    "id",
    "changes"
   ],
   "additionalProperties": true
  }
 },
 {
  "name": "community_roadmap_delete",
  "description": "Remover etapa de roadmap",
  "inputSchema": {
   "type": "object",
   "properties": {
    "namespace": {
     "type": "string",
     "enum": [
      "v3",
      "v3.5"
     ]
    },
    "id": {
     "type": "string"
    }
   },
   "required": [
    "id"
   ],
   "additionalProperties": true
  }
 },
 {
  "name": "community_roadmap_from_request",
  "description": "Converter pedido em item de roadmap",
  "inputSchema": {
   "type": "object",
   "properties": {
    "namespace": {
     "type": "string",
     "enum": [
      "v3",
      "v3.5"
     ]
    },
    "resource_key": {
     "type": "string"
    },
    "thread_id": {
     "type": "string"
    },
    "target_version": {
     "type": "string"
    }
   },
   "required": [
    "resource_key",
    "thread_id"
   ],
   "additionalProperties": true
  }
 },
 {
  "name": "community_faq",
  "description": "Consultar perguntas frequentes de recurso",
  "inputSchema": {
   "type": "object",
   "properties": {
    "namespace": {
     "type": "string",
     "enum": [
      "v3",
      "v3.5"
     ]
    },
    "resource_key": {
     "type": "string"
    }
   },
   "required": [
    "resource_key"
   ],
   "additionalProperties": true
  }
 },
 {
  "name": "community_faq_create",
  "description": "Criar pergunta frequente",
  "inputSchema": {
   "type": "object",
   "properties": {
    "namespace": {
     "type": "string",
     "enum": [
      "v3",
      "v3.5"
     ]
    },
    "resource_key": {
     "type": "string"
    },
    "question": {
     "type": "string"
    },
    "answer": {
     "type": "string"
    },
    "position": {
     "type": "integer"
    }
   },
   "required": [
    "resource_key",
    "question",
    "answer"
   ],
   "additionalProperties": true
  }
 },
 {
  "name": "community_faq_update",
  "description": "Editar FAQ do autor",
  "inputSchema": {
   "type": "object",
   "properties": {
    "namespace": {
     "type": "string",
     "enum": [
      "v3",
      "v3.5"
     ]
    },
    "id": {
     "type": "string"
    },
    "changes": {
     "type": "object",
     "additionalProperties": true
    }
   },
   "required": [
    "id",
    "changes"
   ],
   "additionalProperties": true
  }
 },
 {
  "name": "community_faq_delete",
  "description": "Excluir FAQ",
  "inputSchema": {
   "type": "object",
   "properties": {
    "namespace": {
     "type": "string",
     "enum": [
      "v3",
      "v3.5"
     ]
    },
    "id": {
     "type": "string"
    }
   },
   "required": [
    "id"
   ],
   "additionalProperties": true
  }
 },
 {
  "name": "community_faq_from_discussion",
  "description": "Converter resposta de discussão em FAQ",
  "inputSchema": {
   "type": "object",
   "properties": {
    "namespace": {
     "type": "string",
     "enum": [
      "v3",
      "v3.5"
     ]
    },
    "resource_key": {
     "type": "string"
    },
    "thread_id": {
     "type": "string"
    },
    "reply_id": {
     "type": "string"
    }
   },
   "required": [
    "resource_key",
    "thread_id",
    "reply_id"
   ],
   "additionalProperties": true
  }
 },
 {
  "name": "community_showcases",
  "description": "Listar demonstrações aprovadas ou próprias",
  "inputSchema": {
   "type": "object",
   "properties": {
    "namespace": {
     "type": "string",
     "enum": [
      "v3",
      "v3.5"
     ]
    },
    "resource_key": {
     "type": "string"
    },
    "mode": {
     "type": "string"
    }
   },
   "required": [],
   "additionalProperties": true
  }
 },
 {
  "name": "community_showcase_detail",
  "description": "Consultar demonstração e URLs temporárias de mídia",
  "inputSchema": {
   "type": "object",
   "properties": {
    "namespace": {
     "type": "string",
     "enum": [
      "v3",
      "v3.5"
     ]
    },
    "id": {
     "type": "string"
    }
   },
   "required": [
    "id"
   ],
   "additionalProperties": true
  }
 },
 {
  "name": "community_showcase_create",
  "description": "Enviar demonstração multimídia auditada para moderação",
  "inputSchema": {
   "type": "object",
   "properties": {
    "namespace": {
     "type": "string",
     "enum": [
      "v3",
      "v3.5"
     ]
    },
    "primary_resource_key": {
     "type": "string"
    },
    "title": {
     "type": "string"
    },
    "description": {
     "type": "string"
    },
    "resource_keys": {
     "type": "array",
     "items": {
      "type": "string"
     },
     "minItems": 1,
     "maxItems": 8
    },
    "media": {
     "type": "array",
     "items": {
      "type": "object",
      "properties": {
       "name": {
        "type": "string"
       },
       "mediaType": {
        "type": "string",
        "enum": [
         "image/png",
         "image/jpeg",
         "video/mp4"
        ]
       },
       "content": {
        "type": "string"
       }
      },
      "required": [
       "name",
       "mediaType",
       "content"
      ],
      "additionalProperties": false
     },
     "minItems": 1,
     "maxItems": 4
    },
    "demo_url": {
     "type": "string"
    }
   },
   "required": [
    "primary_resource_key",
    "title",
    "description",
    "resource_keys",
    "media"
   ],
   "additionalProperties": true
  }
 },
 {
  "name": "community_showcase_update",
  "description": "Editar demonstração própria, reenviando-a para moderação",
  "inputSchema": {
   "type": "object",
   "properties": {
    "namespace": {
     "type": "string",
     "enum": [
      "v3",
      "v3.5"
     ]
    },
    "id": {
     "type": "string"
    },
    "changes": {
     "type": "object",
     "additionalProperties": true
    }
   },
   "required": [
    "id",
    "changes"
   ],
   "additionalProperties": true
  }
 },
 {
  "name": "community_showcase_moderate",
  "description": "Aprovar ou recusar showcase, somente moderador",
  "inputSchema": {
   "type": "object",
   "properties": {
    "namespace": {
     "type": "string",
     "enum": [
      "v3",
      "v3.5"
     ]
    },
    "id": {
     "type": "string"
    },
    "status": {
     "type": "string"
    }
   },
   "required": [
    "id",
    "status"
   ],
   "additionalProperties": true
  }
 },
 {
  "name": "community_showcase_delete",
  "description": "Excluir demonstração própria",
  "inputSchema": {
   "type": "object",
   "properties": {
    "namespace": {
     "type": "string",
     "enum": [
      "v3",
      "v3.5"
     ]
    },
    "id": {
     "type": "string"
    }
   },
   "required": [
    "id"
   ],
   "additionalProperties": true
  }
 }
];
const securityToolDefinitions=[
 {
  "name": "community_security_status",
  "description": "Consultar penalidades, avisos, congelamento e recursos próprios.",
  "inputSchema": {
   "type": "object",
   "properties": {},
   "required": [],
   "additionalProperties": false
  }
 },
 {
  "name": "community_security_cases",
  "description": "Listar incidentes para moderação autorizada.",
  "inputSchema": {
   "type": "object",
   "properties": {},
   "required": [],
   "additionalProperties": false
  }
 },
 {
  "name": "community_security_case_decide",
  "description": "Concluir incidente com evidências; somente administração.",
  "inputSchema": {
   "type": "object",
   "properties": {
    "id": {
     "type": "string"
    },
    "decision": {
     "type": "string"
    },
    "notes": {
     "type": "string"
    }
   },
   "required": [
    "id",
    "decision",
    "notes"
   ],
   "additionalProperties": false
  }
 },
 {
  "name": "community_security_appeal",
  "description": "Apresentar recurso contra banimento ou congelamento.",
  "inputSchema": {
   "type": "object",
   "properties": {
    "explanation": {
     "type": "string"
    },
    "case_id": {
     "type": "string"
    },
    "penalty_id": {
     "type": "string"
    }
   },
   "required": [
    "explanation"
   ],
   "additionalProperties": false
  }
 },
 {
  "name": "community_security_appeals",
  "description": "Listar recursos sob análise, somente administração.",
  "inputSchema": {
   "type": "object",
   "properties": {},
   "required": [],
   "additionalProperties": false
  }
 },
 {
  "name": "community_security_appeal_decide",
  "description": "Aceitar ou rejeitar recurso documentado, somente administração.",
  "inputSchema": {
   "type": "object",
   "properties": {
    "id": {
     "type": "string"
    },
    "decision": {
     "type": "string"
    },
    "response": {
     "type": "string"
    }
   },
   "required": [
    "id",
    "decision",
    "response"
   ],
   "additionalProperties": false
  }
 },
 {
  "name": "community_security_report_fraud",
  "description": "Sancionar denúncia comprovadamente abusiva; requer decisão de liberação anterior.",
  "inputSchema": {
   "type": "object",
   "properties": {
    "id": {
     "type": "string"
    },
    "evidence": {
     "type": "string"
    }
   },
   "required": [
    "id",
    "evidence"
   ],
   "additionalProperties": false
  }
 },
 {
  "name": "community_reputation",
  "description": "Consultar reputação e fatores de segurança do autor.",
  "inputSchema": {
   "type": "object",
   "properties": {
    "user_id": {
     "type": "string"
    }
   },
   "required": [
    "user_id"
   ],
   "additionalProperties": false
  }
 },
 {
  "name": "community_usage",
  "description": "Consultar uso autenticado ativo e histórico de um recurso.",
  "inputSchema": {
   "type": "object",
   "properties": {
    "resource_key": {
     "type": "string"
    }
   },
   "required": [
    "resource_key"
   ],
   "additionalProperties": false
  }
 },
 {
  "name": "community_usage_heartbeat",
  "description": "Declarar sessão autenticada de utilização no Roforge.",
  "inputSchema": {
   "type": "object",
   "properties": {
    "resource_key": {
     "type": "string"
    }
   },
   "required": [
    "resource_key"
   ],
   "additionalProperties": false
  }
 },
 {
  "name": "community_privacy_choices",
  "description": "Consultar consentimentos opcionais pessoais.",
  "inputSchema": {
   "type": "object",
   "properties": {},
   "required": [],
   "additionalProperties": false
  }
 },
 {
  "name": "community_privacy_update",
  "description": "Alterar/revogar consentimentos de analytics e personalização.",
  "inputSchema": {
   "type": "object",
   "properties": {
    "analytics": {
     "type": "boolean"
    },
    "personalization": {
     "type": "boolean"
    }
   },
   "required": [
    "analytics",
    "personalization"
   ],
   "additionalProperties": false
  }
 },
 {
  "name": "community_privacy_export",
  "description": "Exportar dados pessoais disponíveis para portabilidade.",
  "inputSchema": {
   "type": "object",
   "properties": {},
   "required": [],
   "additionalProperties": false
  }
 },
 {
  "name": "community_privacy_rights",
  "description": "Consultar solicitação de direitos pessoais.",
  "inputSchema": {
   "type": "object",
   "properties": {},
   "required": [],
   "additionalProperties": false
  }
 },
 {
  "name": "community_privacy_rights_request",
  "description": "Registrar pedido de LGPD ao controlador.",
  "inputSchema": {
   "type": "object",
   "properties": {
    "kind": {
     "type": "string"
    },
    "message": {
     "type": "string"
    }
   },
   "required": [
    "kind",
    "message"
   ],
   "additionalProperties": false
  }
 },
 {
  "name": "community_privacy_delete_challenge",
  "description": "Gerar desafio de confirmação com expiração para exclusão de conta.",
  "inputSchema": {
   "type": "object",
   "properties": {},
   "required": [],
   "additionalProperties": false
  }
 },
 {
  "name": "community_privacy_delete",
  "description": "Excluir a conta e escolher remoção de materiais públicos; irreversível.",
  "inputSchema": {
   "type": "object",
   "properties": {
    "confirmation": {
     "type": "string"
    },
    "challenge": {
     "type": "string"
    },
    "remove_public_content": {
     "type": "boolean"
    }
   },
   "required": [
    "confirmation",
    "challenge",
    "remove_public_content"
   ],
   "additionalProperties": false
  }
 },
 {
  "name": "community_terms_accept",
  "description": "Registrar aceite dos Termos de Uso versão vigente.",
  "inputSchema": {
   "type": "object",
   "properties": {
    "accepted": {
     "type": "boolean"
    }
   },
   "required": [
    "accepted"
   ],
   "additionalProperties": false
  }
 }
];
export const COMMUNITY_WRITE_TOOLS=[
 "community_upload","community_update","community_delete","community_star","community_hype","community_comment",
 "community_review","community_evidence_precheck","community_profile_update","community_report","community_moderate",
 "community_follow","community_unfollow","community_notification_read","community_notification_read_all",
 "community_watch","community_unwatch","community_thread_create","community_thread_status","community_thread_reply","community_request_seen",
 "community_request_vote","community_version_upload","community_support",
 "community_security_case_decide","community_security_appeal","community_security_appeal_decide","community_security_report_fraud","community_usage_heartbeat","community_privacy_update","community_privacy_rights_request","community_privacy_delete_challenge","community_privacy_delete","community_terms_accept",
 "community_relation_add","community_relation_moderate","community_relation_remove","community_collection_create","community_collection_update","community_collection_delete","community_collection_item_add","community_collection_item_update","community_collection_item_remove","community_collection_follow","community_roadmap_create","community_roadmap_update","community_roadmap_delete","community_roadmap_from_request","community_faq_create","community_faq_update","community_faq_delete","community_faq_from_discussion","community_showcase_create","community_showcase_update","community_showcase_moderate","community_showcase_delete"
] as const;
export const COMMUNITY_TOOL_NAMES=[...defs.map(d=>d[0]),...phase4ToolDefinitions.map(d=>d.name),...securityToolDefinitions.map(d=>d.name)];
const optional=new Set(["namespace","sort","q","limit","active","roforge_verified","categories","group","status","on_release","on_security","on_support","on_discussion","on_request","sentiment"]);
export const communityToolDefinitions=[...defs.map(([name,description,props])=>({
 name,description,
 inputSchema:{type:"object",properties:props,required:Object.keys(props).filter(key=>(key!=="slug"||name!=="community_upload")&&(!optional.has(key)||(key==="status"&&["community_thread_status","community_support"].includes(name)))),additionalProperties:true}
})),...phase4ToolDefinitions,...securityToolDefinitions];
const isObj=(value:unknown):value is Obj=>typeof value==="object"&&value!==null&&!Array.isArray(value);
function output(data:unknown,error=false):ResponseText {
 const string=JSON.stringify(data);
 return {content:[{type:"text",text:string.length>700000?JSON.stringify({error:"RESULT_TOO_LARGE"}):string}],...(error||string.length>700000?{isError:true}:{})};
}
export async function callCommunityTool(request:NextRequest,name:string,args:unknown):Promise<ResponseText>{
 if(!isObj(args))return output({error:"INVALID_INPUT"},true);
 const namespace=(args.namespace==="v3.5"||args.namespace==="v4")?"v3.5":"v3";
 const v=(p:string)=>"/api/"+namespace+"/community/"+p;
 const u=(key:string)=>typeof args[key]==="string"?encodeURIComponent(args[key]):"";
 let path="",method="GET",body:Obj|undefined;
 const pick=(...keys:string[]):Obj=>Object.fromEntries(keys.filter(k=>args[k]!==undefined).map(k=>[k,args[k]]));
 switch(name){
  case "community_upload":method="POST";path=v("submissions");body={...args};delete body.namespace;
   // Older clients are allowed to send slug, but the REST route generates it from the title.
   delete body.slug;break;
  case "community_list":path=v("submissions")+"?"+new URLSearchParams({sort:String(args.sort??"hype"),q:String(args.q??""),limit:String(args.limit??20)}).toString();break;
  case "community_status":path=v("submissions/"+u("id"));break;
  case "community_audit":path=v("submissions/"+u("id")+"/audit");break;
  case "community_update":path=v("submissions/"+u("id"));method="PATCH";if(!isObj(args.changes))return output({error:"INVALID_CHANGES"},true);body=args.changes;break;
  case "community_delete":path=v("submissions/"+u("id"));method="DELETE";break;
  case "community_star":case "community_hype":path=v("reactions");method=args.active===false?"DELETE":"PUT";body={submission_id:args.submission_id,kind:name==="community_star"?"star":"hype"};break;
  case "community_comment":path=v("comments");method="POST";body={submission_id:args.submission_id,body:args.body,sentiment:args.sentiment??"neutral"};break;
  case "community_comments":path=v("comments/"+u("id"));break;
  case "community_review":path=v("reviews");method="POST";body={...args};delete body.namespace;break;
  case "community_reviews":path=v("reviews/"+u("id"));break;
  case "community_evidence":path=v("review-evidence/"+u("id"))+"?stage="+u("stage");break;
  case "community_evidence_precheck":path=v("evidence-precheck");method="POST";body={before:args.before,after:args.after};break;
  case "community_rankings":path=v("rankings")+"?limit="+encodeURIComponent(String(args.limit??20));break;
  case "community_profile":path="/api/v1/community/profiles/"+u("username");break;
  case "community_profile_update":path="/api/v1/community/profiles/me";method="PATCH";if(!isObj(args.changes))return output({error:"INVALID_CHANGES"},true);body=args.changes;break;
  case "community_report":path=v("reports");method="POST";body={submission_id:args.submission_id,reason:args.reason};break;
  case "community_moderate":path=v("moderation");method="POST";body={...args};delete body.namespace;break;
  case "community_follow":path="/api/v1/community/follows/"+u("author_id");method="PUT";body={categories:args.categories??[]};break;
  case "community_unfollow":path="/api/v1/community/follows/"+u("author_id");method="DELETE";break;
  case "community_follows":path="/api/v1/community/follows";break;
  case "community_notifications":path="/api/v1/community/notifications?limit="+encodeURIComponent(String(args.limit??30));break;
  case "community_notification_read":path="/api/v1/community/notifications/"+u("id");method="PATCH";break;
  case "community_notification_read_all":path="/api/v1/community/notifications/read-all";method="POST";break;
  case "community_watch":path=v("watches");method="PUT";body={...args};delete body.namespace;break;
  case "community_unwatch":path=v("watches");method="DELETE";body={submission_id:args.submission_id};break;
  case "community_watches":path=v("watches");break;
  case "community_threads":path=v("threads/"+u("submission_id"))+"?"+new URLSearchParams({kind:String(args.kind??"discussion"),...(args.group?{group:String(args.group)}:{}),...(args.status?{status:String(args.status)}:{})});break;
  case "community_thread_create":path=v("threads");method="POST";body={submission_id:args.submission_id,kind:args.kind,title:args.title,body:args.body};break;
  case "community_thread_detail":path=v("thread/"+u("id"));break;
  case "community_thread_status":path=v("thread/"+u("id"));method="PATCH";body={status:args.status};break;
  case "community_request_seen":path=v("thread/"+u("id")+"/seen");method="POST";break;
  case "community_thread_reply":path=v("thread-replies");method="POST";body={thread_id:args.thread_id,body:args.body};break;
  case "community_request_vote":path=v("request-votes");method=args.active===false?"DELETE":"PUT";body={thread_id:args.thread_id};break;
  case "community_versions":path=v("versions/"+u("submission_id"));break;
  case "community_version_upload":path=v("versions");method="POST";body={submission_id:args.submission_id,version:args.version,changelog:args.changelog,files:args.files};break;
  case "community_version_download":path=v("versions/"+u("submission_id")+"/download")+"?"+new URLSearchParams({version:String(args.version??""),path:String(args.path??"")});break;
  case "community_support":path=v("support/"+u("id"));method="PATCH";body={status:args.status};break;
  case "community_resource_search":path=v("resources")+"?"+new URLSearchParams({q:String(args.q??""),limit:String(args.limit??20)});break;
  case "community_relations":path=v("relations/"+u("resource_key"));break;
  case "community_dependency_tree":path=v("dependency-tree/"+u("resource_key"));break;
  case "community_suggestions":path=v("suggestions/"+u("resource_key"));break;
  case "community_relation_add":path=v("relations");method="POST";body=pick("source_key","target_key","relation","version_constraint","notes","target_label","target_url");break;
  case "community_relation_moderate":path=v("relations/"+u("id"));method="PATCH";body=pick("status");break;
  case "community_relation_remove":path=v("relations/"+u("id"));method="DELETE";break;
  case "community_collections":path=v("collections"+(args.mode==="mine"?"/mine":args.mode==="following"?"/following":""));break;
  case "community_collection_detail":path=v("collections/"+u("id"));break;
  case "community_collection_for_resource":path=v("collections/for/"+u("resource_key"));break;
  case "community_collection_create":path=v("collections");method="POST";body=pick("slug","title","description","visibility","cover_url");break;
  case "community_collection_update":path=v("collections/"+u("id"));method="PATCH";if(!isObj(args.changes))return output({error:"INVALID_CHANGES"},true);body=args.changes;break;
  case "community_collection_delete":path=v("collections/"+u("id"));method="DELETE";break;
  case "community_collection_item_add":path=v("collection-items");method="POST";body=pick("collection_id","resource_key","position","notes");break;
  case "community_collection_item_update":path=v("collection-items/"+u("id"));method="PATCH";if(!isObj(args.changes))return output({error:"INVALID_CHANGES"},true);body=args.changes;break;
  case "community_collection_item_remove":path=v("collection-items/"+u("id"));method="DELETE";break;
  case "community_collection_follow":path=v("collection-follows/"+u("id"));method=args.active===false?"DELETE":"PUT";break;
  case "community_roadmap":path=v("roadmap/"+u("resource_key"));break;
  case "community_roadmap_create":path=v("roadmap");method="POST";body=pick("resource_key","title","description","status","target_version","progress","position","request_thread_id");break;
  case "community_roadmap_update":path=v("roadmap/"+u("id"));method="PATCH";if(!isObj(args.changes))return output({error:"INVALID_CHANGES"},true);body=args.changes;break;
  case "community_roadmap_delete":path=v("roadmap/"+u("id"));method="DELETE";break;
  case "community_roadmap_from_request":path=v("roadmap/from-request");method="POST";body=pick("resource_key","thread_id","target_version");break;
  case "community_faq":path=v("faq/"+u("resource_key"));break;
  case "community_faq_create":path=v("faq");method="POST";body=pick("resource_key","question","answer","position");break;
  case "community_faq_update":path=v("faq/"+u("id"));method="PATCH";if(!isObj(args.changes))return output({error:"INVALID_CHANGES"},true);body=args.changes;break;
  case "community_faq_delete":path=v("faq/"+u("id"));method="DELETE";break;
  case "community_faq_from_discussion":path=v("faq/from-discussion");method="POST";body=pick("resource_key","thread_id","reply_id");break;
  case "community_showcases":path=v("showcases"+(args.mode==="mine"?"/mine":""))+(args.resource_key?"?resource_key="+u("resource_key"):"");break;
  case "community_showcase_detail":path=v("showcases/"+u("id"));break;
  case "community_showcase_create":path=v("showcases");method="POST";body=pick("primary_resource_key","title","description","demo_url","resource_keys","media");break;
  case "community_showcase_update":path=v("showcases/"+u("id"));method="PATCH";if(!isObj(args.changes))return output({error:"INVALID_CHANGES"},true);body=args.changes;break;
  case "community_showcase_moderate":path=v("showcases/"+u("id"));method="PATCH";body=pick("status");break;
  case "community_showcase_delete":path=v("showcases/"+u("id"));method="DELETE";break;
  case "community_security_status":path="/api/v1/community/security/me";break;
  case "community_security_cases":path="/api/v1/community/security/cases";break;
  case "community_security_case_decide":path="/api/v1/community/security/cases/"+u("id");method="PATCH";body=pick("decision","notes");break;
  case "community_security_appeal":path="/api/v1/community/security/appeals";method="POST";body=pick("explanation","case_id","penalty_id");break;
  case "community_security_appeals":path="/api/v1/community/security/appeals";break;
  case "community_security_appeal_decide":path="/api/v1/community/security/appeals/"+u("id");method="PATCH";body=pick("decision","response");break;
  case "community_security_report_fraud":path="/api/v1/community/security/report-fraud/"+u("id");method="PATCH";body=pick("evidence");break;
  case "community_reputation":path="/api/v1/community/security/reputation/"+u("user_id");break;
  case "community_usage":path=v("usage/"+u("resource_key"));break;
  case "community_usage_heartbeat":path=v("usage/heartbeat");method="POST";body=pick("resource_key");break;
  case "community_privacy_choices":path="/api/v1/community/privacy/choices";break;
  case "community_privacy_update":path="/api/v1/community/privacy/choices";method="PUT";body=pick("analytics","personalization");break;
  case "community_privacy_export":path="/api/v1/community/privacy/export";break;
  case "community_privacy_rights":path="/api/v1/community/privacy/rights";break;
  case "community_privacy_rights_request":path="/api/v1/community/privacy/rights";method="POST";body=pick("kind","message");break;
  case "community_privacy_delete_challenge":path="/api/v1/community/privacy/delete-challenge";method="POST";body={};break;
  case "community_privacy_delete":path="/api/v1/community/privacy/account";method="DELETE";body=pick("confirmation","challenge","remove_public_content");break;
  case "community_terms_accept":path="/api/v1/community/privacy/terms";method="POST";body={accepted:true};break;
  default:return output({error:"UNKNOWN_TOOL"},true);
 }
 if(!path||path.includes("//")||path.includes("%2F"))return output({error:"INVALID_PATH"},true);
 const next=new NextRequest(new URL(path,request.url),{
  method,headers:{"content-type":"application/json",...(request.headers.get("authorization")?{authorization:request.headers.get("authorization")!}:{})},
  ...(body?{body:JSON.stringify(body)}:{})
 });
 const response=await handleCommunity(next,path.startsWith("/api/v3.5")?"v3.5":path.startsWith("/api/v1")?"v1":"v3",new URL(path,request.url).pathname.split("/").slice(4));
 const result=await response.json() as unknown;
 return output(result,!response.ok);
}
