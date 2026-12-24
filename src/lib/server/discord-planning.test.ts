import { describe,expect,it,vi } from "vitest";
vi.mock("./discord-bridge",()=>({discordDb:()=>({})}));
vi.mock("./engine-api",()=>({engineOperations:()=>{throw new Error("unused");}}));
import { planAccess,planningInput } from "./discord-planning";
import { collaborationInput } from "./discord-collaboration";
describe("permissões de planejamento",()=>{
 it("separa dono, participante e pessoa externa",()=>{
  const plan={owner_id:"111",member_ids:["222"]};
  expect(planAccess(plan,"111")).toEqual({member:true,owner:true});
  expect(planAccess(plan,"222")).toEqual({member:true,owner:false});
  expect(planAccess(plan,"333")).toEqual({member:false,owner:false});
 });
 it("recusa identificadores inválidos e operações não previstas",()=>{
  expect(planningInput.safeParse({op:"members",user:"invalid"}).success).toBe(false);
  expect(collaborationInput.safeParse({op:"approve",user:"123"}).success).toBe(false);
 });
});
