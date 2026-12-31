import {afterEach,describe,expect,it,vi} from "vitest";
import {createNewYearDomDistortion} from "./new-year-distortion-dom";
describe("direct New Year wave compositor",()=>{
  afterEach(()=>vi.unstubAllGlobals());
  it("does not start motion without a browser",()=>{
    const output={style:{},setAttribute(){}} as unknown as HTMLCanvasElement;
    const effect=createNewYearDomDistortion(output);
    expect(effect.start({now:0,x:100,y:100,light:false})).toBe(false);
    expect(effect.active).toBe(false);
    expect(output.style.visibility).toBe("hidden");
  });
  it("never substitutes a different effect when WebGL2 is absent",()=>{
    vi.stubGlobal("window",{matchMedia:()=>({matches:false}),clearTimeout:vi.fn(),setTimeout:vi.fn()});
    vi.stubGlobal("document",{hidden:false,createElement:vi.fn()});
    const output={style:{},width:300,height:150,getContext:vi.fn(()=>null),setAttribute:vi.fn()} as unknown as HTMLCanvasElement;
    const effect=createNewYearDomDistortion(output),ctx={} as CanvasRenderingContext2D,start={now:100,x:75,y:30,light:false};
    expect(effect.prepare(ctx,390,844,false)).toBe(true);
    expect(effect.backend).toBe("unavailable");
    expect(effect.start(start)).toBe(true);
    expect(effect.draw(ctx,390,844,300,false)).toBe(false);
    expect(effect.draw(ctx,390,844,330,false)).toBe(false);
    expect(output.style.visibility).toBe("hidden");
    expect(effect.active).toBe(true);
    effect.dispose();
    expect(effect.active).toBe(false);
  });
  it("does not open a context when reduced motion is enabled",()=>{
    vi.stubGlobal("window",{matchMedia:()=>({matches:true})});
    vi.stubGlobal("document",{hidden:false});
    const output={style:{},getContext:vi.fn(),setAttribute:vi.fn()} as unknown as HTMLCanvasElement;
    const effect=createNewYearDomDistortion(output);
    expect(effect.prepare({} as CanvasRenderingContext2D,390,844,false)).toBe(false);
    expect(effect.start({now:0,x:10,y:10,light:false})).toBe(false);
    expect(output.getContext).not.toHaveBeenCalled();
  });
});
