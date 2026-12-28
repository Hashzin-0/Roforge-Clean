"use client";

import {useVisualExperience} from "@/lib/use-visual-experience";
import {useLazyVisualModule} from "@/lib/use-lazy-visual-module";

const loadPet=()=>import("./cursor-pet").then(mod=>mod.CursorPetEffect);

export function CursorPetGate(){
 const {cursorPet}=useVisualExperience(),pet=cursorPet!=="off";
 const Effect=useLazyVisualModule(pet,loadPet);
 return Effect&&pet?<Effect pet={cursorPet}/>:null;
}
