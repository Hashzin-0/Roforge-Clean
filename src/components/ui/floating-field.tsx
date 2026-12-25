import {useId,type ComponentPropsWithRef,type ReactNode} from "react";

type Shell={label:ReactNode;shellClassName?:string;leading?:ReactNode;trailing?:ReactNode};
type FloatingFieldProps=ComponentPropsWithRef<"input">&Shell;
type FloatingNoteProps=ComponentPropsWithRef<"textarea">&Shell;

function FieldShell({id,label,leading,trailing,shellClassName="",children}:Shell&{id:string;children:ReactNode}){
 return <div className={"rf-floating-field "+shellClassName} data-field-leading={Boolean(leading)}>
  {leading&&<span className="rf-floating-leading" aria-hidden="true">{leading}</span>}
  {children}
  <label className="rf-floating-label" htmlFor={id}>{label}</label>
  {trailing}
 </div>;
}

/** The real label stays attached to its input, including SSR and autocomplete. */
export function FloatingField({label,shellClassName,leading,trailing,id,ref,placeholder,...input}:FloatingFieldProps){
 const generated=useId(),fieldId=id??generated;
 return <FieldShell id={fieldId} label={label} shellClassName={shellClassName} leading={leading} trailing={trailing}>
  <input {...input} id={fieldId} ref={ref} placeholder={placeholder||" "}/>
 </FieldShell>;
}

export function FloatingNote({label,shellClassName,leading,trailing,id,ref,placeholder,...input}:FloatingNoteProps){
 const generated=useId(),fieldId=id??generated;
 return <FieldShell id={fieldId} label={label} shellClassName={shellClassName} leading={leading} trailing={trailing}>
  <textarea {...input} id={fieldId} ref={ref} placeholder={placeholder||" "}/>
 </FieldShell>;
}
