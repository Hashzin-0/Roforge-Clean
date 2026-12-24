"use client";

import { useEffect, useRef, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { supabaseBrowser } from "@/lib/supabase/client";
import { UiDocumentSchema, type UiDocument } from "@/lib/ui/schema";
import { UiApiOperationSchema, applyApiOperations } from "@/lib/ui/api-operations";
import { exportRbxmx } from "@/lib/ui/rbxmx-export";
import { z } from "zod";

type EditKind = "2d" | "3d";
type SessionStatus = "offline" | "connecting" | "connected" | "error";
type QueuedTask = { id:string; kind:"edit"|"undo"|"save"|"test"|"export"; status:string; project_id:string|null; payload:Record<string,unknown> };
const operations = z.array(UiApiOperationSchema).min(1).max(100);

export function useMcpEditorBridge({
  user, projectId, document: editorDocument, selectedIds, dimension, applyDocument, undoDocument, saveProject
}:{
  user:User|null;
  projectId:string|null;
  document:UiDocument;
  selectedIds:string[];
  dimension:EditKind;
  applyDocument:(next:UiDocument)=>void;
  undoDocument:()=>boolean;
  saveProject:(doc:UiDocument)=>Promise<boolean>;
}) {
  const [status,setStatus]=useState<SessionStatus>("offline");
  const [sessionId,setSessionId]=useState<string|null>(null);
  const [message,setMessage]=useState<string|null>(null);
  const workRef=useRef(false);
  const presenceRef=useRef({projectId,selectedIds,dimension});
  useEffect(()=>{presenceRef.current={projectId,selectedIds,dimension};},[projectId,selectedIds,dimension]);
  const syncedRef=useRef({document:editorDocument,applyDocument,undoDocument,saveProject});
  useEffect(()=>{syncedRef.current={document:editorDocument,applyDocument,undoDocument,saveProject};},[editorDocument,applyDocument,undoDocument,saveProject]);
  // Share the existing validated engine operations with the speech-only agent.
  // The local event bridge does not expose database credentials or arbitrary JavaScript.
  useEffect(()=>{
    type VoiceRequest = {action:"inspect"|"apply"|"undo"|"save";operations?:unknown;respond:(result:unknown)=>void};
    const onVoiceRequest=(event:Event)=>{
      const detail=(event as CustomEvent<VoiceRequest>).detail;
      if(!detail||typeof detail.respond!=="function")return;
      void (async():Promise<unknown>=>{
        try{
          const current=syncedRef.current;
          const dimension=presenceRef.current.dimension;
          if(detail.action==="inspect"){
            const nodes=(node:UiDocument["root"],limit=30):Array<{id:string;className:string;name:string}>=>{
              const result:Array<{id:string;className:string;name:string}>=[];
              const visit=(item:UiDocument["root"])=>{
                if(result.length>=limit)return;
                result.push({id:item.id,className:item.className,name:item.name});
                for(const child of item.children)visit(child);
              };
              visit(node);
              return result;
            };
            return {ok:true,document_name:current.document.name,root_id:current.document.root.id,
              dimension,selected_ids:presenceRef.current.selectedIds,
              nodes:nodes(current.document.root),node_list_truncated:countNodes(current.document.root)>30,
              motion_presets:(current.document.motion??[]).length};
          }
          if(detail.action==="apply"){
            const parsed=z.array(UiApiOperationSchema).min(1).max(12).parse(detail.operations);
            // No voice-triggered deletion, substitution or arbitrary code injection.
            const approved=new Set(["addNode","setProperty","renameNode","addMotionPreset","setName","setVectorPoint"]);
            if(parsed.some(operation=>!approved.has(operation.op)))throw new Error("Operação não autorizada por voz.");
            if(dimension==="2d"&&(current.document.spatial3d||current.document.spatialParts?.length))throw new Error("Este documento exige o motor 3D.");
            const next=UiDocumentSchema.parse(applyApiOperations(current.document,parsed,dimension));
            if(JSON.stringify(next).length>2000000)throw new Error("O documento excedeu o limite do agente.");
            current.applyDocument(next);
            syncedRef.current={...current,document:next};
            return {ok:true,operations_applied:parsed.length,document_name:next.name};
          }
          if(detail.action==="undo")return {ok:current.undoDocument()};
          if(detail.action==="save"){
            if(!user||!presenceRef.current.projectId)return {error:"Faça login e salve o projeto uma vez antes de salvar por voz."};
            return {ok:await current.saveProject(current.document)};
          }
          return {error:"Ação de voz não reconhecida."};
        }catch(error){return {error:error instanceof Error?error.message:"Falha na operação do editor."};}
      })().then(detail.respond);
    };
    window.addEventListener("roforge:voice-editor",onVoiceRequest);
    return ()=>window.removeEventListener("roforge:voice-editor",onVoiceRequest);
  },[user]);

  useEffect(()=>{
    if(!user){setStatus("offline");setSessionId(null);return;}
    const client=supabaseBrowser();
    let active=true;
    const sessionKey="roforge-mcp-tab-id-"+user.id;
    const id=window.sessionStorage.getItem(sessionKey)||crypto.randomUUID();
    window.sessionStorage.setItem(sessionKey,id);
    setSessionId(id);
    setStatus("connecting");
    const updatePresence=async()=>{
      if(!active)return;
      const focused=window.document.hasFocus()&&window.document.visibilityState==="visible";
      const presence=presenceRef.current;
      const {error}=await client.from("mcp_editor_sessions").upsert({
        id,owner_id:user.id,project_id:presence.projectId,engine:presence.dimension,selected_ids:presence.selectedIds,
        is_focused:focused,last_seen_at:new Date().toISOString(),
        ...(focused?{last_focused_at:new Date().toISOString()}:{})
      },{onConflict:"id"});
      if(!active)return;
      if(error){setStatus("error");setMessage(error.message);}else{setStatus("connected");setMessage(null);}
    };
    const runOne=async(task:QueuedTask)=>{
      const {data:claimed,error:claimError}=await client.from("mcp_tasks")
        .update({status:"running",started_at:new Date().toISOString()})
        .eq("id",task.id).eq("session_id",id).eq("status","queued")
        .eq("pause_requested",false).eq("cancel_requested",false).select("id").maybeSingle();
      if(claimError||!claimed)return;
      if(task.project_id!==presenceRef.current.projectId){
        await client.from("mcp_tasks").update({status:"paused",error_message:"Projeto ativo mudou. Abra o projeto original e retome esta tarefa."}).eq("id",task.id).eq("status","running");
        return;
      }
      try{
        const {data:control,error:controlError}=await client.from("mcp_tasks").select("pause_requested,cancel_requested").eq("id",task.id).single();
        if(controlError)throw controlError;
        if(control.cancel_requested){
          await client.from("mcp_tasks").update({status:"cancelled",completed_at:new Date().toISOString()}).eq("id",task.id).eq("status","running");
          return;
        }
        if(control.pause_requested){
          await client.from("mcp_tasks").update({status:"paused",pause_requested:false}).eq("id",task.id).eq("status","running");
          return;
        }
        let result:unknown;
        const current=syncedRef.current;
        if(task.kind==="edit"){
          const parsed=operations.parse(task.payload.operations);
          const dim=task.payload.dimension==="3d"?"3d":task.payload.dimension==="2d"?"2d":presenceRef.current.dimension;
          if(dim==="2d"&&(current.document.spatial3d||current.document.spatialParts?.length))throw new Error("Documento contém recursos 3D; use dimension=3d.");
          const next=applyApiOperations(current.document,parsed,dim);
          if(JSON.stringify(next).length>14000000)throw new Error("Documento alterado excede limite do editor.");
          current.applyDocument(next);
          syncedRef.current={...current,document:next};
          result={operations_applied:parsed.length,document_name:next.name,root_id:next.root.id,document_updated:true};
        }else if(task.kind==="undo"){
          if(!current.undoDocument())throw new Error("Sem histórico de alterações para desfazer.");
          result={undone:true};
        }else if(task.kind==="save"){
          if(!await current.saveProject(current.document))throw new Error("Não foi possível salvar projeto no Supabase.");
          result={saved:true};
        }else if(task.kind==="test"){
          const parsed=UiDocumentSchema.safeParse(current.document);
          if(!parsed.success)throw new Error("Documento inválido: "+parsed.error.message);
          result={status:"schema-valid",runtimeVerified:false,nodeCount:countNodes(parsed.data.root),motions:parsed.data.motion?.length??0,interactions:parsed.data.interactions?.length??0};
        }else if(task.kind==="export"){
          const mode=task.payload.mode==="scripted"?"scripted":"static";
          const exported=exportRbxmx(current.document,mode);
          result={format:"rbxmx",mode,warnings:exported.warnings,xml:exported.xml};
          if(JSON.stringify(result).length>1700000) result={format:"rbxmx",mode,warnings:exported.warnings,error:"Arquivo grande demais para resposta MCP; exporte pela interface do editor.",too_large:true};
        }else throw new Error("Tipo de tarefa não suportado pelo editor.");
        const {data:lateControl}=await client.from("mcp_tasks")
          .select("pause_requested,cancel_requested").eq("id",task.id).single();
        const finalResult=lateControl?.pause_requested||lateControl?.cancel_requested
          ? {result,notice:"A etapa já havia sido executada quando a pausa/cancelamento chegou. O efeito não foi revertido."}
          : result;
        const {error:doneError}=await client.from("mcp_tasks").update({
          status:"completed",result_json:finalResult,completed_at:new Date().toISOString(),
          pause_requested:false,cancel_requested:false
        }).eq("id",task.id).eq("status","running");
        if(doneError)throw doneError;
      }catch(error){
        await client.from("mcp_tasks").update({
          status:"failed",error_message:(error instanceof Error?error.message:"Falha desconhecida").slice(0,1800),completed_at:new Date().toISOString()
        }).eq("id",task.id).eq("status","running");
      }
    };
    const poll=async()=>{
      if(!active||workRef.current)return;
      workRef.current=true;
      try{
        const {data,error}=await client.from("mcp_tasks").select("id,kind,status,project_id,payload")
          .eq("session_id",id).eq("owner_id",user.id).eq("lane","main").eq("status","queued")
          .order("created_at",{ascending:true}).limit(8);
        if(error)throw error;
        const tasks=(data??[]) as QueuedTask[];
        for(const task of tasks){
          if(!active)break;
          await runOne(task);
        }
      }catch(error){if(active){setMessage(error instanceof Error?error.message:"Falha de sincronização");setStatus("error");}}
      finally{workRef.current=false;}
    };
    void updatePresence().then(()=>{if(active)void poll();});
    const taskChannel=client.channel("roforge-editor-mcp-"+id)
      .on("postgres_changes",{event:"INSERT",schema:"public",table:"mcp_tasks",filter:"session_id=eq."+id},()=>void poll()).subscribe();
    const heartbeat=window.setInterval(()=>void updatePresence(),10000);
    const polling=window.setInterval(()=>void poll(),1600);
    const onFocus=()=>{void updatePresence();void poll();};
    const onBlur=()=>{void updatePresence();};
    window.addEventListener("focus",onFocus);
    window.addEventListener("blur",onBlur);
    window.document.addEventListener("visibilitychange",onFocus);
    return()=>{
      active=false;
      window.clearInterval(heartbeat);window.clearInterval(polling);
      window.removeEventListener("focus",onFocus);
      window.removeEventListener("blur",onBlur);
      window.document.removeEventListener("visibilitychange",onFocus);
      void client.removeChannel(taskChannel);
    };
  },[user]);
  return {status,sessionId,message};
}
function countNodes(node:{children:Array<{children:unknown[]}>}):number {
  let result=1;
  for(const child of node.children)result+=countNodes(child as {children:Array<{children:unknown[]}>});
  return result;
}
