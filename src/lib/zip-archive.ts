import { Buffer } from "node:buffer";

export type ZipEntry = {path:string;content:Buffer};

const CRC_TABLE=Uint32Array.from({length:256},(_,index)=>{
 let value=index;
 for(let bit=0;bit<8;bit++)value=(value&1)?(0xedb88320^(value>>>1)):(value>>>1);
 return value>>>0;
});
function crc32(buffer:Buffer):number{
 let crc=0xffffffff;
 for(const byte of buffer)crc=CRC_TABLE[(crc^byte)&0xff]^(crc>>>8);
 return (crc^0xffffffff)>>>0;
}
function safeZipPath(path:string):string{
 const normalized=path.replace(/\\/g,"/");
 if(!normalized||normalized.startsWith("/")||normalized.split("/").some(part=>!part||part==="."||part==="..")||/^[a-z]:/i.test(normalized))throw new Error("Caminho inválido no pacote ZIP.");
 return normalized;
}

/** Gera um ZIP Store (sem compressão) compatível com ferramentas ZIP comuns. */
export function createZipArchive(entries:ZipEntry[],maxTotalBytes=20_000_000):Buffer{
 if(entries.length===0||entries.length>250)throw new Error("Quantidade de arquivos inválida para o pacote ZIP.");
 const localParts:Buffer[]=[],centralParts:Buffer[]=[];
 let localOffset=0,totalSize=0;
 const seen=new Set<string>();
 for(const entry of entries){
  const path=safeZipPath(entry.path);
  if(seen.has(path))throw new Error("Caminho duplicado no pacote ZIP.");
  seen.add(path);
  const name=Buffer.from(path,"utf8"),content=entry.content,crc=crc32(content);
  totalSize+=content.length;
  if(totalSize>maxTotalBytes)throw new Error("Pacote ZIP excede o limite de tamanho.");
  const local=Buffer.alloc(30+name.length);
  local.writeUInt32LE(0x04034b50,0);local.writeUInt16LE(20,4);local.writeUInt16LE(0x0800,6);
  local.writeUInt16LE(0,8);local.writeUInt16LE(0,10);local.writeUInt16LE(0x21,12);
  local.writeUInt32LE(crc,14);local.writeUInt32LE(content.length,18);local.writeUInt32LE(content.length,22);
  local.writeUInt16LE(name.length,26);local.writeUInt16LE(0,28);name.copy(local,30);
  localParts.push(local,content);
  const central=Buffer.alloc(46+name.length);
  central.writeUInt32LE(0x02014b50,0);central.writeUInt16LE(20,4);central.writeUInt16LE(20,6);
  central.writeUInt16LE(0x0800,8);central.writeUInt16LE(0,10);central.writeUInt16LE(0,12);central.writeUInt16LE(0x21,14);
  central.writeUInt32LE(crc,16);central.writeUInt32LE(content.length,20);central.writeUInt32LE(content.length,24);
  central.writeUInt16LE(name.length,28);central.writeUInt16LE(0,30);central.writeUInt16LE(0,32);
  central.writeUInt16LE(0,34);central.writeUInt16LE(0,36);central.writeUInt32LE(0,38);
  central.writeUInt32LE(localOffset,42);name.copy(central,46);centralParts.push(central);
  localOffset+=local.length+content.length;
 }
 const centralDirectory=Buffer.concat(centralParts),localData=Buffer.concat(localParts);
 const end=Buffer.alloc(22);end.writeUInt32LE(0x06054b50,0);end.writeUInt16LE(0,4);end.writeUInt16LE(0,6);
 end.writeUInt16LE(entries.length,8);end.writeUInt16LE(entries.length,10);end.writeUInt32LE(centralDirectory.length,12);
 end.writeUInt32LE(localData.length,16);end.writeUInt16LE(0,20);
 return Buffer.concat([localData,centralDirectory,end]);
}
