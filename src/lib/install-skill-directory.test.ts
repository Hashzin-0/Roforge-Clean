import {describe,expect,it,vi} from "vitest";
import {installSkillDirectory} from "./install-skill-directory";
describe("Instalação local",()=>{
 it("rejeita caminhos externos antes de acessar o projeto",async()=>{
  const root={getDirectoryHandle:vi.fn()} as unknown as FileSystemDirectoryHandle;
  await expect(installSkillDirectory(root,"codex","test-skill",[{path:"../escape",content:"x"}])).rejects.toThrow();
  expect(root.getDirectoryHandle).not.toHaveBeenCalled();
 });
 it("preserva uma Skill já instalada",async()=>{
  const root={getDirectoryHandle:vi.fn()} as unknown as FileSystemDirectoryHandle;
  vi.mocked(root.getDirectoryHandle).mockImplementation(async()=>root);
  await expect(installSkillDirectory(root,"codex","test-skill",[{path:"SKILL.md",content:"x"}])).rejects.toThrow("já existe");
 });
});
