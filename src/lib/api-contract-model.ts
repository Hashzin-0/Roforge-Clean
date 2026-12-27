type Obj=Record<string,unknown>;
export const record=(value:unknown):Obj=>value!==null&&typeof value==="object"&&!Array.isArray(value)?value as Obj:{};
const text=(value:unknown)=>typeof value==="string"?value:"";
export type ApiField={name:string;type:string;required:boolean;description:string;location?:string};
export type ApiContractPart={title:string;description:string;media:string;fields:ApiField[];raw:unknown;example?:unknown};
export type ApiContract={method:string;endpoint:string;version:string;auth:"required"|"optional"|"none";schemes:string[];parameters:ApiField[];request?:ApiContractPart;responses:ApiContractPart[]};

function localRef(root:Obj,value:unknown):Obj{
 const row=record(value),ref=text(row.$ref);
 if(!ref.startsWith("#/"))return row;
 return record(ref.slice(2).split("/").reduce<unknown>((value,key)=>{
  const clean=key.replace(/~1/g,"/").replace(/~0/g,"~");
  return Object.hasOwn(record(value),clean)?record(value)[clean]:undefined;
 },root));
}
function fieldType(schema:Obj):string{
 if(Object.hasOwn(schema,"const"))return JSON.stringify(schema.const)??"valor fixo";
 if(Array.isArray(schema.enum)&&schema.enum.length)return schema.enum.slice(0,6).map(x=>JSON.stringify(x)).join(" | ");
 if(schema.type==="array"){const item=record(schema.items);return "array"+(text(item.type)?"<"+item.type+">":"");}
 if(Array.isArray(schema.type))return schema.type.map(text).filter(Boolean).join(" | ");
 if(text(schema.type))return text(schema.type);
 if(schema.properties)return "objeto";
 if(Array.isArray(schema.oneOf)||Array.isArray(schema.anyOf))return "união";
 return text(schema.$ref).split("/").at(-1)||"não especificado";
}
function schemaFields(root:Obj,schemaValue:unknown):ApiField[]{
 const schema=localRef(root,schemaValue);
 if(!Object.keys(schema).length)return [];
 const required=Array.isArray(schema.required)?schema.required:[];
 const rows=Object.entries(record(schema.properties));
 return rows.length?rows.map(([name,value])=>{
  const shape=localRef(root,value);
  return {name,type:fieldType(shape),required:required.includes(name),description:text(shape.description)};
 }):[{name:"Corpo",type:fieldType(schema),required:false,description:text(schema.description)}];
}
function part(root:Obj,title:string,value:unknown,allowExample=true):ApiContractPart{
 const backing=localRef(root,value),content=Object.entries(record(backing.content)),media=content.find(([m])=>m==="application/json")??content[0];
 const body=record(media?.[1]);
 const examples=record(body.examples);
 const firstExample=Object.values(examples).map(x=>record(x)).find(x=>Object.hasOwn(x,"value"));
 const example=allowExample?(body.example??firstExample?.value??record(body.schema).example):undefined;
 return {title,description:text(backing.description),media:media?.[0]??"",fields:schemaFields(root,body.schema),raw:value,example};
}
export function makeApiContract(rootValue:unknown,path:string,method:string,endpoint:string,version:string):ApiContract|null{
 const root=record(rootValue);const pathItem=record(record(root.paths)[path]);const operation=record(pathItem[method.toLowerCase()]);
 if(!Object.keys(operation).length)return null;
 const listed=[...(Array.isArray(pathItem.parameters)?pathItem.parameters:[]),...(Array.isArray(operation.parameters)?operation.parameters:[])];
 const parameters=new Map<string,ApiField>();
 for(const value of listed){
  const row=localRef(root,value),name=text(row.name),location=text(row.in);
  if(name&&location)parameters.set(location+":"+name,{
   name,location,type:fieldType(localRef(root,row.schema)),required:row.required===true||location==="path",description:text(row.description)
  });
 }
 const security=operation.security??root.security;
 const securityRows=Array.isArray(security)?security.map(record):[];
 const schemes=[...new Set(securityRows.flatMap(Object.keys))];
 const auth=schemes.length?securityRows.some(x=>!Object.keys(x).length)?"optional":"required":"none";
 return {
  method,endpoint,version,auth,schemes,parameters:[...parameters.values()],
  request:operation.requestBody===undefined?undefined:part(root,"Corpo da requisição",operation.requestBody),
  responses:Object.entries(record(operation.responses)).map(([status,row])=>part(root,status,row))
 };
}
export function apiRouteVersion(endpoint?:string):string{
 return endpoint?.match(/(?:^|\/)api\/(v\d+(?:\.\d+)?)(?:\/|$)/)?.[1]??"Sem versão";
}
