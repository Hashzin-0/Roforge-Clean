import {beforeEach,describe,expect,it,vi} from "vitest";
import {NextRequest} from "next/server";
const fixtures=vi.hoisted(()=>({actor:vi.fn(),db:vi.fn(),role:vi.fn(),state:vi.fn(),blocked:vi.fn(),limit:vi.fn()}));
vi.mock("@/lib/server/community-phase4-core",()=>({actorFrom:fixtures.actor,adminClient:fixtures.db}));
vi.mock("@/lib/server/team-roles",()=>({staffRole:fixtures.role}));
vi.mock("@/lib/server/security-access",()=>({accountState:fixtures.state,blocked:fixtures.blocked}));
vi.mock("@/lib/server/rate-limit",()=>({checkRateLimit:fixtures.limit}));
import {GET} from "./route";

const request=()=>new NextRequest("https://example.com/api/v1/admin/virada-preview",{headers:{Authorization:"Bearer verified-test"}});
describe("New Year private preview authorization",()=>{
  beforeEach(()=>{
    vi.resetAllMocks();
    fixtures.actor.mockResolvedValue({id:"account",app_metadata:{roforge_role:"admin"}});
    fixtures.db.mockReturnValue({});
    fixtures.role.mockResolvedValue("admin");
    fixtures.state.mockResolvedValue(null);
    fixtures.blocked.mockReturnValue(false);
    fixtures.limit.mockReturnValue({allowed:true});
  });
  for(const role of ["admin","owner"])it(`authorizes verified ${role} without a payload`,async()=>{
    fixtures.role.mockResolvedValue(role);
    const result=await GET(request());
    expect(result.status).toBe(204);
    expect(await result.text()).toBe("");
    expect(result.headers.get("cache-control")).toContain("no-store");
    expect(result.headers.get("vary")).toContain("Authorization");
    expect(fixtures.state).toHaveBeenCalledWith(expect.anything(),"account");
  });
  for(const role of ["reviewer","moderator","user","Admin","",null])it(`rejects ${role} even with claimed admin metadata`,async()=>{
    fixtures.role.mockResolvedValue(role);
    expect((await GET(request())).status).toBe(403);
    expect(fixtures.state).not.toHaveBeenCalled();
  });
  it("denies unverified credentials before reading privileges",async()=>{
    fixtures.actor.mockResolvedValue(null);
    const result=await GET(request());
    expect(result.status).toBe(401);expect(await result.text()).toBe("");
    expect(result.headers.get("cache-control")).toContain("no-store");
    expect(fixtures.role).not.toHaveBeenCalled();
  });
  it("denies blocked verified admins",async()=>{
    fixtures.blocked.mockReturnValue(true);
    expect((await GET(request())).status).toBe(403);
  });
  it("fails closed when access verification is unavailable",async()=>{
    fixtures.db.mockReturnValueOnce(null);
    expect((await GET(request())).status).toBe(503);
    fixtures.role.mockRejectedValueOnce(new Error("role unavailable"));
    expect((await GET(request())).status).toBe(503);
    fixtures.state.mockRejectedValueOnce(new Error("state unavailable"));
    expect((await GET(request())).status).toBe(503);
  });
  it("rechecks role on every request rather than retaining access",async()=>{
    fixtures.role.mockResolvedValueOnce("admin").mockResolvedValueOnce("moderator");
    expect((await GET(request())).status).toBe(204);
    expect((await GET(request())).status).toBe(403);
    expect(fixtures.role).toHaveBeenCalledTimes(2);
  });
  it("limits repeated requests before auth verification",async()=>{
    fixtures.limit.mockReturnValue({allowed:false});
    expect((await GET(request())).status).toBe(429);
    expect(fixtures.actor).not.toHaveBeenCalled();
  });
});

