import { describe, expect, it } from "vitest";
import { robloxRichTextRuns } from "./roblox-rich-text";
describe("Roblox-safe rich text preview", () => {
  it("parses nested markup without injecting markup into the DOM", () => {
    const runs=robloxRichTextRuns('<b>hello <font color="#ff0000">world</font></b>',true);
    expect(runs.map(x=>x.text).join("")).toBe("hello world");
    expect(runs[1].style).toMatchObject({fontWeight:700,color:"#ff0000"});
  });
  it("limits visible user-perceived grapheme clusters, not Unicode units", () => {
    expect(robloxRichTextRuns('<b>A👩‍🚀B</b>',true,2).map(x=>x.text).join("")).toBe("A👩‍🚀");
  });
  it("ignores unsafe font values and refuses HTML interpretation", () => {
    const runs=robloxRichTextRuns('<font face="x;position:fixed" color="red">safe</font><img src=x onerror=alert(1)>',true);
    expect(runs[0].style.fontFamily).toBeUndefined();
    expect(runs[0].style.color).toBeUndefined();
    expect(runs.map(x=>x.text).join("")).toContain("<img src=x");
  });
  it("keeps plain text tags literal when RichText is off", () => {
    expect(robloxRichTextRuns("<b>A</b>",false)).toEqual([{text:"<b>A</b>",style:{}}]);
  });
});
