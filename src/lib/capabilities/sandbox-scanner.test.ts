import {afterEach,describe,expect,it,vi} from "vitest";
const mockCreate=vi.hoisted(()=>vi.fn());
vi.mock("@vercel/sandbox",()=>({Sandbox:{create:mockCreate}}));
import {scanInSandbox} from "./sandbox-scanner";
afterEach(()=>{vi.unstubAllEnvs();mockCreate.mockReset();});
describe("disposable sandbox malware scan",()=>{
 it("returns unavailable if not provisioned, without running scanners",async()=>{
  vi.stubEnv("ROFORGE_SANDBOX_SNAPSHOT_ID","");
  expect((await scanInSandbox([{path:"SKILL.md",content:"# harmless"}])).status).toBe("unavailable");
  expect(mockCreate).not.toHaveBeenCalled();
 });
 it("runs only the scanner binaries in a network-denied disposable VM",async()=>{
  vi.stubEnv("ROFORGE_SANDBOX_SNAPSHOT_ID","snap-test");
  const runCommand=vi.fn(async(command:{cmd:string})=>{void command;return {exitCode:0,stdout:async()=>""};});
  const stop=vi.fn(async()=>{});
  mockCreate.mockResolvedValue({runCommand,writeFiles:async()=>{},stop});
  expect((await scanInSandbox([{path:"SKILL.md",content:"untrusted input"}])).status).toBe("clean");
  expect(mockCreate).toHaveBeenCalledWith(expect.objectContaining({networkPolicy:"deny-all",persistent:false}));
  expect(runCommand.mock.calls.map(call=>call[0].cmd)).toEqual(["mkdir","clamscan","yara"]);
  expect(stop).toHaveBeenCalledTimes(1);
 });
 it("fails closed and stops the VM if a scanner fails",async()=>{
  vi.stubEnv("ROFORGE_SANDBOX_SNAPSHOT_ID","snap-test");
  const stop=vi.fn(async()=>{});
  mockCreate.mockResolvedValue({stop,writeFiles:async()=>{},runCommand:async({cmd}:{cmd:string})=>({exitCode:cmd==="clamscan"?2:0,stdout:async()=>""})});
  expect((await scanInSandbox([{path:"SKILL.md",content:"test"}])).status).toBe("error");
  expect(stop).toHaveBeenCalled();
 });
 it("sends a YARA image indicator to review without claiming infection",async()=>{
  vi.stubEnv("ROFORGE_SANDBOX_SNAPSHOT_ID","snap-test");
  mockCreate.mockResolvedValue({stop:async()=>{},writeFiles:async()=>{},runCommand:async({cmd}:{cmd:string})=>({exitCode:0,stdout:async()=>cmd==="yara"?"Roforge_Executable_Embedded_In_Image /vercel/sandbox/quarantine/000\n":""})});
  expect(await scanInSandbox([{path:"image.png",content:"iVBORw0KGgo=",encoding:"base64"}])).toMatchObject({status:"suspicious",detectedFiles:[],signals:[{originalIndex:0,engine:"yara",kind:"review"}]});
 });
 it("distinguishes malware signatures from heuristic and incomplete scans",async()=>{
  vi.stubEnv("ROFORGE_SANDBOX_SNAPSHOT_ID","snap-test");
  const run=async(signature:string)=>{
   mockCreate.mockResolvedValue({stop:async()=>{},writeFiles:async()=>{},runCommand:async({cmd}:{cmd:string})=>({
    exitCode:cmd==="clamscan"?1:0,stdout:async()=>cmd==="clamscan"?"/vercel/sandbox/quarantine/000: "+signature+" FOUND\n":""
   })});
   return scanInSandbox([{path:"file.txt",content:"sample"}]);
  };
  expect(await run("Test.Malware.Signature")).toMatchObject({status:"suspicious",detectedFiles:[]});
  expect(await run("Win.Trojan.TestSignature")).toMatchObject({status:"infected",detectedFiles:[0]});
  expect((await run("Heuristics.Limits.Exceeded.MaxFileSize")).status).toBe("error");
 });
 it("scans decoded sources in addition to the original XML",async()=>{
  vi.stubEnv("ROFORGE_SANDBOX_SNAPSHOT_ID","snap-test");
  const writeFiles=vi.fn(async()=>{});
  mockCreate.mockResolvedValue({stop:async()=>{},writeFiles,runCommand:async()=>({exitCode:0,stdout:async()=>""})});
  const content='<roblox version="4"><Item class="ModuleScript"><Properties><ProtectedString name="Source">return &#52;2</ProtectedString></Properties></Item></roblox>';
  expect((await scanInSandbox([{path:"plugin.rbxmx",content}])).status).toBe("clean");
  const files=writeFiles.mock.calls as unknown as Array<[Array<{path:string;content:Buffer}>]>;
  expect(files[0][0].some(f=>f.content.toString()==="return 42")).toBe(true);
 });
});
