import {getCatalogEntry,getCatalogFile} from "@/lib/catalog";
import {auditCapability,type PackageFile} from "@/lib/capabilities/converter";
import {getDestination,PLATFORM_ADAPTERS,type PlatformId} from "@/lib/capabilities/platforms";
import {createZipArchive} from "@/lib/zip-archive";

export const installerSource = `"""Install the reviewed Skill into a project. Never executes package code."""
import json, pathlib, shutil, sys, tempfile
root = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else ".").resolve()
base = pathlib.Path(__file__).resolve().parent
manifest = json.loads((base / "manifest.json").read_text(encoding="utf-8"))
target = root / manifest["destination"]
if not target.resolve().is_relative_to(root) or target.exists():
    sys.exit("Destino inválido ou já existente. Nenhum arquivo foi substituído.")
source = base / "payload"
if source.is_symlink() or any(p.is_symlink() for p in source.rglob("*")):
    sys.exit("Links simbólicos não são permitidos.")
target.parent.mkdir(parents=True, exist_ok=True)
with tempfile.TemporaryDirectory(dir=target.parent) as tmp:
    staged = pathlib.Path(tmp) / "skill"
    shutil.copytree(source, staged)
    if target.exists():
        sys.exit("Destino já existente.")
    staged.rename(target)
print("Skill instalada em", target)
`;

export function skillBundleDestination(platform:PlatformId,name:string){
 return getDestination(platform,"skill","project",name);
}

export async function prepareSkillBundle(slug:string,platform:PlatformId,reviewed:boolean){
 if(!PLATFORM_ADAPTERS.some(p=>p.id===platform))throw new Error("IDE inválida.");
 const item=await getCatalogEntry("skill",slug);
 if(!item||item.availability!=="available")throw new Error("Skill indisponível.");
 const destination=skillBundleDestination(platform,slug);
 if(!destination)throw new Error("Nome de Skill inválido para instalação.");
 const files:PackageFile[]=[];
 if(item.files?.length){
  if(item.files.length>80||item.files.some(f=>!f.downloadable||f.size>250000))throw new Error("O pacote contém arquivos não suportados pelo instalador. Use o download original.");
  for(const file of item.files){
   const result=await getCatalogFile("skill",slug,file.path);
   if(!result)throw new Error("Não foi possível ler "+file.path);
   files.push({path:file.path,content:result.content});
  }
 }else if(item.content)files.push({path:"SKILL.md",content:item.content});
 else throw new Error("O conteúdo local desta Skill não está disponível.");
 if(!files.some(f=>f.path.toLowerCase()==="skill.md"))throw new Error("O pacote precisa de SKILL.md na raiz.");
 const audit=auditCapability(files);
 if(audit.status==="blocked")return {status:"blocked" as const,audit};
 if(audit.status==="review-required"&&!reviewed)return {status:"review" as const,audit};
 const zip=createZipArchive([
  {path:"install.py",content:Buffer.from(installerSource)},
  {path:"manifest.json",content:Buffer.from(JSON.stringify({destination:destination.directory}))},
  ...files.map(f=>({path:"payload/"+f.path,content:Buffer.from(f.content)}))
 ]);
 return {status:"ready" as const,audit,files,base64:zip.toString("base64"),destination:destination.directory};
}
