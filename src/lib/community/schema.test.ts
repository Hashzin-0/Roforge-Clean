import {describe,it,expect} from "vitest";
import {slugFromTitle,slugCandidate} from "./slug";
import {SubmissionInput,ReviewInput,RatingPoints,communityApproved,efficacyLabel,ProfileInput,ThreadInput,ThreadStatusInput,ThreadReplyInput,FollowInput,WatchInput,VersionUploadInput,SupportStatusInput,CommentInput,reviewPolarity,requestGroup} from "./schema";
describe("community input security",()=>{
 const submission={kind:"skill",title:"Agent Roblox",description:"Criação de interfaces Roblox demonstráveis.",files:[{path:"SKILL.md",content:"# Intro"}]};
 it("accepts safe textual submissions",()=>{expect(SubmissionInput.safeParse(submission).success).toBe(true);});
 it("accepts community plugins through the existing audited pipeline",()=>{
  expect(SubmissionInput.safeParse({...submission,kind:"plugin",files:[{path:"Plugin.lua",content:"return true"}]}).success).toBe(true);
  expect(FollowInput.safeParse({categories:["plugin"]}).success).toBe(true);
 });
 it("generates collision-safe identifiers without user-supplied slugs",()=>{
  expect(slugFromTitle("Criação & Gestão!")).toBe("criacao-gestao");
  expect(slugFromTitle("Coração, ação, versão")).toBe("coracao-acao-versao");
  expect(slugFromTitle("Æther œuvre Straße")).toBe("aether-oeuvre-strasse");
  expect(slugFromTitle("🎮")).toBe("recurso");
  expect(slugCandidate("criacao-gestao",2)).toBe("criacao-gestao-2");
  expect(slugCandidate("a".repeat(120),99)).toHaveLength(100);
  expect(SubmissionInput.safeParse({...submission,slug:"manual"}).success).toBe(false);
 });
 it("rejects traversal and spoofing",()=>{
  expect(SubmissionInput.safeParse({...submission,files:[{path:"../escape.md",content:"x"}]}).success).toBe(false);
  expect(SubmissionInput.safeParse({...submission,status:"approved"}).success).toBe(false);
  expect(SubmissionInput.safeParse({...submission,files:[{path:"/etc/passwd",content:"x"}]}).success).toBe(false);
 });
 it("requires two pieces of proof for reviews",()=>{
  const review={submission_id:"d4b80bf8-9152-47ec-ad7f-a4ff35a7b722",rating:"good",task_description:"A interface deve funcionar no Roblox.",commentary:"O resultado funcionou parcialmente."};
  expect(ReviewInput.safeParse(review).success).toBe(false);
  expect(ReviewInput.safeParse({...review,before:{name:"before.png",mediaType:"image/png",content:"a".repeat(24)},after:{name:"after.mp4",mediaType:"video/mp4",content:"a".repeat(24)}}).success).toBe(true);
 });
 it("calculates quality independently of Hype",()=>{
  expect(RatingPoints.excellent).toBe(100);expect(RatingPoints.good).toBe(80);
  expect(RatingPoints.regular).toBe(50);expect(RatingPoints.bad).toBe(25);expect(RatingPoints.terrible).toBe(0);
  expect(communityApproved(80,5)).toBe(true);expect(communityApproved(99,4)).toBe(false);
  expect(communityApproved(79,500)).toBe(false);
  expect(efficacyLabel(80,5)).toBe("Excelente");expect(efficacyLabel(79,5)).toBe("Ruim");
  expect(efficacyLabel(0,0)).toBe("Não avaliado");
 });
 it("restricts public profile links and usernames",()=>{
  expect(ProfileInput.safeParse({username:"dev-roblox",links:[{label:"GitHub",url:"https://github.com"}]}).success).toBe(true);
  expect(ProfileInput.safeParse({username:"../admin"}).success).toBe(false);
  expect(ProfileInput.safeParse({links:[{label:"A",url:"javascript:alert(1)"}]}).success).toBe(false);
 });
 it("groups request status pairs into three shared pages",()=>{
  expect(requestGroup("unseen")).toBe("pendentes");expect(requestGroup("seen")).toBe("pendentes");
  expect(requestGroup("analyzing")).toBe("andamento");expect(requestGroup("in_progress")).toBe("andamento");
  for(const status of ["completed","rejected","duplicate"])expect(requestGroup(status)).toBe("finalizados");
  expect(ThreadStatusInput.safeParse({status:"in_progress"}).success).toBe(true);
  expect(ThreadStatusInput.safeParse({status:"abandoned"}).success).toBe(false);
 });
 it("validates discussions, requests and replies",()=>{
  const submission_id="d4b80bf8-9152-47ec-ad7f-a4ff35a7b722";
  expect(ThreadInput.safeParse({submission_id,kind:"discussion",title:"Motion Engine",body:"O painel parou de animar."}).success).toBe(true);
  expect(ThreadInput.safeParse({submission_id,kind:"invalid",title:"Motion Engine",body:"O painel parou de animar."}).success).toBe(false);
  expect(ThreadReplyInput.safeParse({thread_id:submission_id,body:"A animação voltou."}).success).toBe(true);
 });
 it("keeps author/category following explicit",()=>{
  expect(FollowInput.parse({categories:[]}).categories).toEqual([]);
  expect(FollowInput.safeParse({categories:["skill","asset"]}).success).toBe(true);
  expect(FollowInput.safeParse({categories:["something_else"]}).success).toBe(false);
  const submission_id="d4b80bf8-9152-47ec-ad7f-a4ff35a7b722";
  expect(WatchInput.parse({submission_id}).on_release).toBe(true);
  expect(WatchInput.parse({submission_id}).on_request).toBe(false);
 });
 it("requires audited version input and explicit support",()=>{
  const submission_id="d4b80bf8-9152-47ec-ad7f-a4ff35a7b722";
  const input={submission_id,version:"2.0.0",changelog:"Correção de interface.",files:[{path:"SKILL.md",content:"Nova versão."}]};
  expect(VersionUploadInput.safeParse(input).success).toBe(true);
  expect(VersionUploadInput.safeParse({...input,files:[]}).success).toBe(false);
  expect(VersionUploadInput.safeParse({...input,changelog:"x"}).success).toBe(false);
  expect(SupportStatusInput.safeParse({status:"one_off"}).success).toBe(true);
  expect(SupportStatusInput.safeParse({status:"unsupported"}).success).toBe(false);
 });
 it("counts positive and negative reviews separately from comments",()=>{
  expect(reviewPolarity(100)).toBe("positive");expect(reviewPolarity(80)).toBe("positive");
  expect(reviewPolarity(50)).toBe("neutral");expect(reviewPolarity(25)).toBe("negative");
  const submission_id="d4b80bf8-9152-47ec-ad7f-a4ff35a7b722";
  expect(CommentInput.parse({submission_id,body:"Funcionou."}).sentiment).toBe("neutral");
  expect(CommentInput.parse({submission_id,body:"Falhou.",sentiment:"negative"}).sentiment).toBe("negative");
 });

});
