import {RefreshCw} from "lucide-react";

export function ResourceSyncPanel({kind,slug}:{kind:"vault"|"skill";slug:string}){
 const root="obsidian://roforge-sync?kind="+kind+"&slug="+encodeURIComponent(slug)+"&op=";
 return <details className="vault-import-guide">
  <summary><RefreshCw size={15}/>Atualização automática no Obsidian</summary>
  <p>Desligada até você autorizar este recurso no plugin local do Roforge. O navegador não acessa sua pasta do Obsidian.</p>
  <p>{kind==="vault"?"Quando houver uma versão nova disponível, o plugin acrescenta conteúdo ao cofre escolhido.":"O plugin salva somente a documentação como referência no Obsidian. A Skill ativa da sua IDE não é instalada nem substituída."} Suas notas existentes continuam no lugar. Se uma sumir, ela aguarda sua decisão no Obsidian; só volta se você confirmar.</p>
  <p><a href="/downloads/obsidian/roforge-offline-sync.zip" download>Baixar plugin para Obsidian Desktop</a>. Instale no cofre que deseja manter atualizado e habilite nas configurações do Obsidian.</p>
  <div className="resource-actions">
   <a className="button-secondary" href={root+"enable"}>Ativar no Obsidian</a>
   <a className="button-secondary" href={root+"disable"}>Desativar no Obsidian</a>
  </div>
 </details>;
}
