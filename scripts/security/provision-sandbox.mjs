// Operator-only script. Do not pass user files, shell snippets or secrets.
// Uses authenticated Vercel Sandbox API, without deploying the application.
import {Sandbox} from "@vercel/sandbox";
import {readFileSync} from "node:fs";
const rules=readFileSync(new URL("../../security/yara/roforge.yar",import.meta.url));
let sandbox;
try{
 sandbox=await Sandbox.create({networkPolicy:"allow-all",persistent:false,timeout:900_000});
 const step=async(cmd,args,sudo=false)=>{
  const result=await sandbox.runCommand({cmd,args,sudo});
  if(result.exitCode!==0)throw new Error("Provisioning failed at "+cmd+" (exit "+result.exitCode+")");
 };
 await step("apt-get",["update"],true);
 await step("apt-get",["install","-y","--no-install-recommends","clamav","clamav-freshclam","yara"],true);
 await step("freshclam",["--verbose"],true);
 await step("mkdir",["-p","/vercel/sandbox/security"]);
 await sandbox.writeFiles([{path:"/vercel/sandbox/security/roforge.yar",content:rules}]);
 await step("install",["-d","/opt/roforge"],true);
 await step("install",["-m","0644","/vercel/sandbox/security/roforge.yar","/opt/roforge/rules.yar"],true);
 await step("yara",["/opt/roforge/rules.yar","/vercel/sandbox/security/roforge.yar"]);
 await step("clamscan",["--version"]);
 // ClamAV must actually detect EICAR; a missing signature DB blocks provisioning.
 const eicar=String.raw`X5O!P%@AP[4\PZX54(P^)7CC)7}$EICAR-STANDARD-ANTIVIRUS-TEST-FILE!$H+H*`;
 await sandbox.writeFiles([{path:"/vercel/sandbox/security/eicar.test",content:Buffer.from(eicar,"utf8")}]);
 const verification=await sandbox.runCommand({cmd:"clamscan",args:["--no-summary","/vercel/sandbox/security/eicar.test"]});
 if(verification.exitCode!==1)throw new Error("ClamAV EICAR verification failed");
 await step("rm",["-f","/vercel/sandbox/security/eicar.test"]);
 await sandbox.updateNetworkPolicy("deny-all");
 const snapshot=await sandbox.snapshot({expiration:0});
 console.log("ROFORGE_SANDBOX_SNAPSHOT_ID="+snapshot.snapshotId);
}finally{
 if(sandbox){try{await sandbox.stop();}catch{/* snapshot() also stops it */}}
}
