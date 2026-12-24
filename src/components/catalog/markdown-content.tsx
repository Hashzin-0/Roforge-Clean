import React, {type ReactNode} from "react";
function inlineParts(text:string,prefix:string):ReactNode[]{
 const pattern=/(\*\*[^*]+\*\*|\*[^*]+\*|_[^_]+_|\x60[^\x60]+\x60|\[[^\]]+\]\((?:https?:\/\/|\/catalogo\/vault\/)[^)]+\))/g;
 const result:ReactNode[]=[];let cursor=0,match:RegExpExecArray|null,index=0;
 while((match=pattern.exec(text))!==null){
  if(match.index>cursor)result.push(text.slice(cursor,match.index));
  const token=match[0];
  if(token.startsWith("**"))result.push(<strong key={prefix+index}>{token.slice(2,-2)}</strong>);
  else if(token.startsWith("*")||token.startsWith("_"))result.push(<em key={prefix+index}>{token.slice(1,-1)}</em>);
  else if(token.startsWith("`"))result.push(<code key={prefix+index}>{token.slice(1,-1)}</code>);
  else{const link=token.match(/^\[([^\]]+)\]\(((?:https?:\/\/|\/catalogo\/vault\/)[^)]+)\)$/);if(link)result.push(<a key={prefix+index} href={link[2]} target={link[2].startsWith("https://")||link[2].startsWith("http://")?"_blank":undefined} rel={link[2].startsWith("http")?"noreferrer":undefined}>{link[1]}</a>);}
  cursor=match.index+token.length;index++;
 }
 if(cursor<text.length)result.push(text.slice(cursor));return result;
}
export function MarkdownContent({content}:{content:string}){
 const fence=String.fromCharCode(96).repeat(3),lines=content.replace(/^---\r?\n[\s\S]*?\r?\n---\s*/,"").split(/\r?\n/),blocks:ReactNode[]=[];let i=0;
 while(i<lines.length){
  const line=lines[i].trim();if(!line){i++;continue;}
  if(line.startsWith(fence)){const code:string[]=[];i++;while(i<lines.length&&!lines[i].trim().startsWith(fence)){code.push(lines[i]);i++;}blocks.push(<pre key={"c"+i}><code>{code.join("\n")}</code></pre>);i++;continue;}
  const heading=line.match(/^(#{1,4})\s+(.+)$/);
  if(heading){const level=heading[1].length,text=inlineParts(heading[2],"h"+i);blocks.push(level===1?<h2 key={i}>{text}</h2>:level===2?<h3 key={i}>{text}</h3>:<h4 key={i}>{text}</h4>);i++;continue;}
  if(/^[-*]\s+/.test(line)||/^\d+[.)]\s+/.test(line)){
   const ordered=/^\d+[.)]/.test(line),items:string[]=[],matcher=ordered?/^\d+[.)]\s+/:/^[-*]\s+/,start=ordered?Number(line.match(/^(\d+)/)?.[1]??1):undefined;
   while(i<lines.length&&matcher.test(lines[i].trim())){items.push(lines[i].trim().replace(matcher,"").replace(/^\*\s+/,""));i++;}
   blocks.push(ordered?<ol key={"l"+i} start={start}>{items.map((item,n)=><li key={n}>{inlineParts(item,"li"+i+n)}</li>)}</ol>:<ul key={"l"+i}>{items.map((item,n)=><li key={n}>{inlineParts(item,"li"+i+n)}</li>)}</ul>);continue;
  }
  if(line.startsWith(">")){const quote:string[]=[];while(i<lines.length&&lines[i].trim().startsWith(">")){quote.push(lines[i].trim().replace(/^>\s?/,""));i++;}blocks.push(<blockquote key={"q"+i}>{quote.map((item,n)=><p key={n}>{inlineParts(item,"q"+i+n)}</p>)}</blockquote>);continue;}
  const paragraph=[line];i++;while(i<lines.length&&lines[i].trim()&&!/^(#{1,4}\s|[-*]\s+|\d+[.)]\s+|>)/.test(lines[i].trim())&&!lines[i].trim().startsWith(fence)){paragraph.push(lines[i].trim());i++;}blocks.push(<p key={"p"+i}>{inlineParts(paragraph.join(" "),"p"+i)}</p>);
 }
 return <div className="markdown-content">{blocks}</div>;
}