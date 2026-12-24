import {describe,it,expect} from "vitest";
import {communityToolDefinitions,COMMUNITY_TOOL_NAMES,COMMUNITY_WRITE_TOOLS} from "./community-mcp";
describe("Security Center MCP tool parity",()=>{
 it("exposes security decisions, use metrics and data portability",()=>{
  for(const n of ["community_security_status","community_security_cases","community_security_case_decide","community_security_appeal","community_security_appeal_decide","community_security_report_fraud","community_reputation","community_usage","community_usage_heartbeat","community_privacy_choices","community_privacy_update","community_privacy_export","community_privacy_rights_request","community_privacy_delete_challenge","community_privacy_delete","community_terms_accept"])expect(COMMUNITY_TOOL_NAMES).toContain(n);
 });
 it("gates privacy mutations via existing authenticated MCP tools",()=>{
  for(const n of ["community_security_case_decide","community_security_appeal","community_security_report_fraud","community_usage_heartbeat","community_privacy_update","community_privacy_rights_request","community_privacy_delete_challenge","community_privacy_delete","community_terms_accept"])expect(COMMUNITY_WRITE_TOOLS).toContain(n);
  const deletion=communityToolDefinitions.find(x=>x.name==="community_privacy_delete");
  expect(deletion?.inputSchema.required).toEqual(["confirmation","challenge","remove_public_content"]);
 });
});
