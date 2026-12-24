import React from "react";
export const Link=({href,children,...props}:React.AnchorHTMLAttributes<HTMLAnchorElement>&{href:string})=><a href={href} {...props}>{children}</a>;
export const Image=({unoptimized:unused,...props}:React.ImgHTMLAttributes<HTMLImageElement>&{unoptimized?:boolean})=>{void unused;return <img {...props} alt={props.alt??""}/>};
export function useAuthUser(){return {user:{id:"preview-user",email:"criador@example.com"},loading:false};}
export function supabaseBrowser(){return {auth:{getSession:async()=>({data:{session:{access_token:"preview"}}})}};}
export function useSearchParams(){const [,update]=React.useReducer((n:number)=>n+1,0);React.useEffect(()=>{window.addEventListener("popstate",update);return()=>window.removeEventListener("popstate",update);},[]);return new URLSearchParams(location.hash.slice(1));}
export function useRouter(){return {push:(url:string)=>{location.hash=url;},replace:(url:string)=>{history.replaceState(null,"",url.includes("?")?"#"+url.split("?")[1]:location.pathname);window.dispatchEvent(new PopStateEvent("popstate"));}};}
export function CommunityFollow(){const [follow,setFollow]=React.useState(false);return <button onClick={()=>setFollow(v=>!v)}>{follow?"Seguindo":"Seguir"}</button>;}
export function ReputationCard(){return <span className="profile-kicker">Comunidade</span>;}
export function WishList(){return <p>Lista de desejos disponível na conta conectada.</p>;}
export function SecurityCenterPage(){return <p>Segurança da conta disponível na aplicação.</p>;}
export function VisualSettings(){return <p>Preferências visuais disponíveis na aplicação.</p>;}
export function PrivacyDashboard(){return <p>Privacidade disponível na aplicação.</p>;}
