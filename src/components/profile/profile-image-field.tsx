import {BannerParticleReveal} from "./banner-particle-reveal";
import type {ProfileImageKind,ImageProgress} from "./profile-image-request";
import {profileImageTypes} from "./profile-image-request";

export type ImageTransfer={
 name:string;preview?:string;progress:ImageProgress|{phase:"saved"|"failed"};
};

export function ProfileImageField({kind,url,transfer,disabled,onSelect}:{
 kind:ProfileImageKind;url:string|undefined;transfer:ImageTransfer|undefined;disabled:boolean;onSelect:(file:File)=>void;
}){
 const label=kind==="avatar"?"Foto de perfil":"Banner";
 const src=transfer?.preview??url;
 const progress=transfer?.progress;
 const sending=progress?.phase==="sending",confirming=progress?.phase==="confirming";
 const percent=sending?progress.percent:null;
 const status=sending?(percent===null?"Enviando…":"Enviando… "+percent+"%"):
  confirming?"Salvando imagem no perfil…":progress?.phase==="saved"?"Salva no perfil.":
  progress?.phase==="failed"?"O envio falhou. A imagem anterior não foi substituída.":"PNG, JPEG ou WebP, até 3 MB.";
 return <div className={"profile-image-field profile-image-field--"+kind}>
  <div className="profile-image-field-preview">
   {src?(kind==="banner"?<BannerParticleReveal src={src} priority alt={transfer?.preview?"Prévia do banner":"Banner atual"}/>:<img src={src} alt={transfer?.preview?"Prévia de "+label.toLowerCase():label+" atual"}/>):<span aria-hidden="true">Sem imagem</span>}
  </div>
  <div className="profile-image-field-info" aria-busy={sending||confirming}>
   <label>{label}<input type="file" accept={profileImageTypes.join(",")} disabled={disabled}
    onChange={event=>{const file=event.currentTarget.files?.[0];event.currentTarget.value="";if(file)onSelect(file);}}/></label>
   {transfer&&<span className="profile-image-filename" title={transfer.name}>{transfer.name}</span>}
   {(sending||confirming)&&<progress aria-label={"Progresso do envio: "+label} max={100}
    value={percent??undefined}/>}
   <small role={progress?"status":undefined} data-phase={progress?.phase}>{status}</small>
  </div>
 </div>;
}
