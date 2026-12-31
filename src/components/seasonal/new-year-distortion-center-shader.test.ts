import {readFileSync} from "node:fs";
import {createRequire} from "node:module";
import {dirname,join} from "node:path";
import {defaultStyle,type WaveRenderer} from "distortion-waves";
import {describe,expect,it,vi} from "vitest";
import {createExactCenterWaveRenderer,specializeNewYearCenterShader,supportsExactCenterShader} from "./new-year-distortion-center-shader";
const require=createRequire(import.meta.url);
const style={...defaultStyle("center"),cornerRadius:0},frame={floor:0,gain:1,same:true,round:true},source={w:18,h:18};
function officialShader(){
  const sourceFile=readFileSync(join(dirname(require.resolve("distortion-waves")),"index.es.js"),"utf8");
  const start=sourceFile.indexOf("#version 300 es\nprecision highp float;\nuniform vec2 uSize;\nuniform vec2 uPx;");
  expect(start).toBeGreaterThan(-1);
  const end=sourceFile.indexOf("`",start);
  return sourceFile.slice(start,end).replaceAll("${Y}","7").replace("${Qt.toFixed(1)}","60.0");
}
describe("exact center shader specialization",()=>{
  it("is limited to the proven square-source center invariants",()=>{
    expect(supportsExactCenterShader(style,frame,source)).toBe(true);
    expect(supportsExactCenterShader(style,frame,{w:18,h:20})).toBe(false);
    expect(supportsExactCenterShader({...style,type:"horizontal"},frame,source)).toBe(false);
    expect(supportsExactCenterShader({...style,aberration:.01},frame,source)).toBe(false);
    expect(supportsExactCenterShader({...style,cornerRadius:1},frame,source)).toBe(false);
    expect(supportsExactCenterShader(style,{...frame,same:false},source)).toBe(false);
    expect(supportsExactCenterShader(style,{...frame,floor:.1},source)).toBe(false);
  });
  it("recognizes the exact installed MIT shader but not an unknown variant",()=>{
    const shader=officialShader();
    expect(shader).toHaveLength(12344);
    const optimized=specializeNewYearCenterShader(shader);
    expect(optimized).not.toBe(shader);
    expect(optimized).toContain("const float uAberration=0.0;");
    expect(optimized).toContain("if (!lateNear) { outColor = vec4(0.0); return; }");
    const unknown=shader.replace("coverZone","CoverZone");
    expect(specializeNewYearCenterShader(unknown)).toBe(unknown);
    expect(specializeNewYearCenterShader(optimized)).toBe(optimized);
  });
  for(const thrown of [false,true])it(`restores original shader and cleans partial allocations when optimized constructor ${thrown?"throws":"returns ok=false"}`,()=>{
    const shader={} as WebGLShader,program={} as WebGLProgram,buffer={} as WebGLBuffer,original=officialShader();
    const originalMethod=vi.fn(),deleteShader=vi.fn(),deleteProgram=vi.fn(),deleteBuffer=vi.fn(),dispose=vi.fn();
    const gl={shaderSource:originalMethod,createShader:vi.fn(()=>shader),createProgram:vi.fn(()=>program),createBuffer:vi.fn(()=>buffer),deleteShader,deleteProgram,deleteBuffer} as unknown as WebGL2RenderingContext;
    let attempts=0;
    const build=()=>{
      attempts++;
      const sh=gl.createShader(0)!;gl.createProgram();gl.createBuffer();gl.shaderSource(sh,original);
      if(attempts===1&&thrown)throw Error("shader failure");
      return {ok:attempts===2,dispose} as unknown as WaveRenderer;
    };
    expect(createExactCenterWaveRenderer({} as HTMLCanvasElement,gl,style,frame,source,build).ok).toBe(true);
    expect(attempts).toBe(2);
    expect(gl.shaderSource).toBe(originalMethod);
    expect(originalMethod.mock.calls[0][1]).toBe(specializeNewYearCenterShader(original));
    expect(originalMethod.mock.calls[1][1]).toBe(original);
    expect(deleteShader).toHaveBeenCalledExactlyOnceWith(shader);
    expect(deleteProgram).toHaveBeenCalledExactlyOnceWith(program);
    expect(deleteBuffer).toHaveBeenCalledExactlyOnceWith(buffer);
    expect(dispose).toHaveBeenCalledTimes(thrown?0:1);
  });
});
