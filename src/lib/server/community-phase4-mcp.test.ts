import {describe,it,expect} from "vitest";
import {COMMUNITY_TOOL_NAMES,COMMUNITY_WRITE_TOOLS,communityToolDefinitions} from "./community-mcp";
describe("Phase 4 MCP parity",()=>{
 it("offers all five modules and cross-resource suggestions",()=>{
  for(const name of ["community_relations","community_relation_add","community_suggestions","community_dependency_tree","community_collections","community_collection_create","community_roadmap","community_faq","community_showcases","community_showcase_create"])expect(COMMUNITY_TOOL_NAMES).toContain(name);
 });
 it("marks every new mutation authenticated",()=>{
  const writes=communityToolDefinitions.filter(x=>/^(community_relation_(add|moderate|remove)|community_collection_(create|update|delete|item_add|item_update|item_remove|follow)|community_roadmap_(create|update|delete|from_request)|community_faq_(create|update|delete|from_discussion)|community_showcase_(create|update|moderate|delete))$/.test(x.name));
  for(const write of writes)expect(COMMUNITY_WRITE_TOOLS).toContain(write.name);
 });
});