// Original vector illustrations for simulator interfaces. Each drawing uses the
// shared palette and a 128 × 128 viewBox so it remains crisp at export size.
export const iconPalettes = {
  classic: { label: "Clássico", main: "#ffbf35", light: "#fff6ae", dark: "#a94c13", accent: "#ff6240" },
  ice: { label: "Gelo", main: "#37c9ff", light: "#d4faff", dark: "#1762a5", accent: "#7768ff" },
  neon: { label: "Neon", main: "#c45dff", light: "#f6d5ff", dark: "#6320a0", accent: "#ff4d9a" },
  nature: { label: "Natureza", main: "#56d66b", light: "#d7ff9f", dark: "#19784c", accent: "#ffc447" }
} as const;
export type IconPalette = keyof typeof iconPalettes;
const star = '<path d="M64 15 76 43 107 46 84 67 91 99 64 82 36 99 43 67 20 46 51 43Z" fill="url(#gold)"/>';
const drawings = {
  coin: '<ellipse cx="66" cy="69" rx="41" ry="43" fill="var(--dark)"/><circle cx="60" cy="59" r="40" fill="url(#gold)"/><circle cx="60" cy="59" r="29" fill="none" stroke="var(--dark)" stroke-width="4"/><path d="M60 37 73 59 60 81 47 59Z" fill="var(--light)"/>',
  gem: '<path d="M19 46 36 22 91 22 110 46 64 106Z" fill="url(#gem)"/><path d="M19 46H110M36 22 48 46 64 106 80 46 91 22M48 46 64 22 80 46" fill="none" stroke="var(--dark)" stroke-width="3"/><path d="M38 27 49 27 43 39Z" fill="white" stroke="none"/>',
  star,
  heart: '<path d="M64 104 24 65C-1 37 35 9 54 30L64 41 75 29C97 9 129 38 104 65Z" fill="url(#accent)"/><path d="M29 43Q33 28 46 35" fill="none" stroke="white" stroke-width="5"/>',
  egg: '<path d="M64 14C42 14 24 52 24 75a40 40 0 0 0 80 0C104 52 86 14 64 14Z" fill="url(#gold)"/><path d="m28 70 17-11 15 16 16-20 24 13-5 18-20-12-15 20-18-18-14 9Z" fill="url(#accent)"/><path d="M44 38Q49 27 57 25" stroke="white" stroke-width="5" fill="none"/>',
  pet: '<path d="M28 53 23 22 48 36Q64 30 80 36L105 22 100 54Q111 68 101 87 89 108 64 108 35 108 25 87 17 70 28 53Z" fill="url(#gold)"/><path d="M42 59v9m44-9v9" stroke-width="8"/><path d="m56 78 8 7 8-7" fill="url(#accent)"/>',
  rebirth: '<path d="M99 47A39 39 0 0 0 30 39L20 32 20 61 49 56 39 47A26 26 0 0 1 87 53Z" fill="url(#gold)"/><path d="M29 79a39 39 0 0 0 69 8l10 7V65l-29 5 10 9a26 26 0 0 1-48-6Z" fill="url(#accent)"/>',
  shop: '<path d="M26 51H102L97 105H31Z" fill="url(#gold)"/><path d="M18 43 30 21H98L110 43Z" fill="url(#accent)"/><path d="M18 43h92v10q-10 14-22 0-12 14-24 0-12 14-24 0-12 14-22 0Z" fill="url(#gem)"/><path d="M53 105V76h22v29" fill="var(--dark)"/>',
  bag: '<path d="M39 38V30q0-18 25-18t25 18v8" fill="none" stroke-width="9"/><rect x="25" y="35" width="78" height="72" rx="17" fill="url(#gold)"/><rect x="35" y="68" width="58" height="29" rx="8" fill="url(#accent)"/><path d="M40 51h48" stroke="white" stroke-width="4"/>',
  sword: '<path d="m45 77 43-61 23-4-4 24-58 49Z" fill="url(#gem)"/><path d="m49 76 49-49" stroke="white" stroke-width="3"/><path d="m29 69 31 29 8-9-31-29Z" fill="url(#gold)"/><path d="m31 82 13 12-18 22-13-12Z" fill="url(#accent)"/>',
  shield: '<path d="M64 15 105 31 101 68Q95 94 64 110 33 94 27 68L23 31Z" fill="url(#gold)"/><path d="m64 28 28 11-3 25Q85 81 64 94 43 81 39 64l-3-25Z" fill="url(#gem)"/><path d="m64 43 7 13 15 3-11 10 3 15-14-8-14 8 3-15-11-10 15-3Z" fill="var(--light)"/>',
  power: '<path d="M69 11 24 70h32l-5 45 55-69H72l10-35Z" fill="url(#gold)"/><path d="m65 26-25 35h23" fill="none" stroke="white" stroke-width="4"/>',
  flame: '<path d="M67 11q13 22 4 36 15-3 21-20 25 31 13 58-11 24-41 25-41-2-43-36 0-22 23-40-1 20 9 23 16-18 14-46Z" fill="url(#accent)"/><path d="M64 60q24 22 17 35-7 13-20 13-25-6-17-25Z" fill="url(#gold)"/>',
  crown: '<path d="m20 37 24 19 20-34 20 34 24-19-11 57H31Z" fill="url(#gold)"/><path d="M32 93h64v13H32Z" fill="url(#accent)"/><circle cx="64" cy="67" r="8" fill="url(#gem)"/>',
  chest: '<path d="M21 57q0-33 25-34h37q25 1 25 34v39l-43 14-44-14Z" fill="url(#accent)"/><path d="m21 57 44 13 43-13M65 70v40" fill="none"/><path d="m37 26 11-3 14 44v38l-12-4V66Zm41-3 12 3 8 35v39l-12 4V66Z" fill="url(#gold)"/><rect x="56" y="61" width="19" height="21" rx="4" fill="url(#gold)"/>',
  potion: '<path d="M51 15h26v15l-4 7 25 35q13 27-10 35H40q-23-8-10-35l25-35-4-7Z" fill="url(#gem)"/><path d="M36 72q15-8 29 0t28 0q12 23-6 30H41q-16-8-5-30Z" fill="url(#accent)"/><rect x="48" y="13" width="32" height="15" rx="4" fill="url(#gold)"/><path d="m49 49-12 19" stroke="white" stroke-width="4"/>',
  magnet: '<path d="M25 23h24v45q0 19 15 19t15-19V23h24v45q0 43-39 43T25 68Z" fill="url(#accent)"/><path d="M25 23h24v23H25Zm54 0h24v23H79Z" fill="url(#gem)"/>',
  target: '<circle cx="60" cy="67" r="43" fill="url(#accent)"/><circle cx="60" cy="67" r="30" fill="url(#gold)"/><circle cx="60" cy="67" r="15" fill="url(#accent)"/><path d="m61 65 38-38 2-13 8 7 12 1-15 15-12 1-29 32Z" fill="url(#gem)"/>',
  trophy: '<path d="M40 25H20v15q0 22 25 25m43-40h20v15q0 22-25 25" fill="none" stroke="var(--dark)" stroke-width="9"/><path d="M37 17h54v29q0 25-21 31v17h18v13H40V94h18V77Q37 71 37 46Z" fill="url(#gold)"/><path d="m64 30 5 10 11 2-8 8 2 11-10-5-10 5 2-11-8-8 11-2Z" fill="var(--light)"/>',
  clock: '<circle cx="64" cy="65" r="42" fill="url(#gold)"/><circle cx="64" cy="65" r="32" fill="url(#gem)"/><path d="M64 42v24l17 10" fill="none" stroke-width="6"/><path d="M51 13h26" stroke-width="8"/>',
  key: '<path d="M54 22a25 25 0 1 0 13 43l31 31 12-12-11-11 7-7-10-10-7 7-13-13A25 25 0 0 0 54 22Zm-3 14a11 11 0 1 1 0 22 11 11 0 0 1 0-22Z" fill="url(#gold)" fill-rule="evenodd"/>',
  ticket: '<path d="m20 43 75-23 11 26q-14 8 4 16l9 22-77 24-10-24q14-8-3-17Z" fill="url(#accent)"/><path d="m72 31 20 59" stroke="var(--light)" stroke-dasharray="4 5"/><path d="m49 48 6 10 12 1-8 9 2 12-11-5-10 6 2-12-8-7 11-3Z" fill="url(#gold)"/>',
  claw: '<path d="M22 91q-4-42 18-66-6 27 1 48 2-39 26-58-10 30-3 57 6-37 34-50-15 27-13 56 10-19 25-24-2 31-25 48-31 17-63-11Z" fill="url(#gem)"/>',
  rocket: '<path d="M43 78Q51 35 100 16q12 48-28 76Z" fill="url(#gem)"/><circle cx="80" cy="47" r="13" fill="url(#gold)"/><path d="m47 60-19 8-9 23 25-8m26 8-8 24 22-8 10-23" fill="url(#accent)"/><path d="m42 85-16 26 26-17Z" fill="url(#gold)"/>',
  leaf: '<path d="M21 88Q13 30 106 18q0 80-60 83Z" fill="url(#gem)"/><path d="M20 111Q43 66 91 35M43 73l-1-25m16 10 25 2" fill="none" stroke-width="4"/>',
  pickaxe: '<path d="m28 110 64-75-9-8-66 73Z" fill="url(#accent)"/><path d="M26 23q56-16 86 39-29-22-59-24L20 53Z" fill="url(#gem)"/>',
  box: '<path d="m20 40 44-23 44 23v50l-44 23-44-23Z" fill="url(#gold)"/><path d="m20 40 44 25 44-25M64 65v48" fill="none"/><path d="m43 28 45 25v18l-12 7V60L31 35Z" fill="url(#accent)"/>',
  settings: '<path d="m55 16 18 0 3 14 12 6 13-7 12 15-10 11 2 13 13 7-6 18-15-1-10 9-2 12H56l-4-14-13-6-13 7-12-15 10-12-2-12-12-8 6-18 15 1 10-9Z" fill="url(#gem)"/><circle cx="64" cy="64" r="20" fill="url(#gold)"/><circle cx="64" cy="64" r="10" fill="var(--dark)"/>',
  lock: '<path d="M40 52V36q0-24 24-24t24 24v16" fill="none" stroke="var(--dark)" stroke-width="12"/><rect x="25" y="48" width="78" height="59" rx="13" fill="url(#gold)"/><path d="M64 66a8 8 0 0 0-5 14l-3 13h16l-3-13a8 8 0 0 0-5-14Z" fill="var(--dark)"/>',
  trophySmall: '<path d="m64 14 14 30 33 5-24 23 5 34-28-16-29 16 5-34-24-23 33-5Z" fill="url(#accent)"/><circle cx="64" cy="61" r="16" fill="url(#gold)"/>',
  boots: '<path d="M28 23h42v50l27 9q14 4 14 22H26q-7-10-3-28Z" fill="url(#gold)"/><path d="M25 87h83l3 17H26Z" fill="url(#accent)"/><path d="M30 39h40M43 51h24m-24 11h24" fill="none"/>'
} as const;
export type SimulatorIconId = keyof typeof drawings;
export const simulatorIcons = [
  ["coin","Moeda","Economia"],["gem","Gema","Economia"],["star","Estrela","Recompensas"],["heart","Vida","Atributos"],
  ["egg","Ovo","Pets"],["pet","Pet","Pets"],["rebirth","Renascimento","Progressão"],["shop","Loja","Menus"],
  ["bag","Mochila","Menus"],["sword","Espada","Equipamento"],["shield","Escudo","Equipamento"],["power","Energia","Atributos"],
  ["flame","Fogo","Atributos"],["crown","Coroa","Recompensas"],["chest","Baú","Recompensas"],["potion","Poção","Boosts"],
  ["magnet","Ímã","Boosts"],["target","Alvo","Progressão"],["trophy","Troféu","Recompensas"],["clock","Tempo","Menus"],
  ["key","Chave","Progressão"],["ticket","Bilhete","Economia"],["claw","Garra","Equipamento"],["rocket","Foguete","Boosts"],
  ["leaf","Folha","Atributos"],["pickaxe","Picareta","Equipamento"],["box","Caixa","Recompensas"],["settings","Configurações","Menus"],
  ["lock","Cadeado","Menus"],["trophySmall","Distintivo","Recompensas"],["boots","Botas","Equipamento"]
] as const satisfies readonly (readonly [SimulatorIconId, string, string])[];

export function simulatorIconSvg(id: SimulatorIconId, palette: IconPalette = "classic", outline = 4) {
  const p = iconPalettes[palette];
  const width = Math.max(1, Math.min(7, Number.isFinite(outline) ? outline : 4));
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128" width="512" height="512">
  <defs>
    <linearGradient id="gold" x2=".3" y2="1"><stop stop-color="${p.light}"/><stop offset=".45" stop-color="${p.main}"/><stop offset="1" stop-color="${p.dark}"/></linearGradient>
    <linearGradient id="gem" x2=".65" y2="1"><stop stop-color="#fff"/><stop offset=".28" stop-color="${p.light}"/><stop offset=".6" stop-color="${p.main}"/><stop offset="1" stop-color="${p.dark}"/></linearGradient>
    <linearGradient id="accent" x2=".25" y2="1"><stop stop-color="#fff1ca"/><stop offset=".34" stop-color="${p.accent}"/><stop offset="1" stop-color="${p.dark}"/></linearGradient>
  </defs>
  <g fill="none" stroke="#322138" stroke-width="${width}" stroke-linejoin="round" stroke-linecap="round"
    style="--dark:${p.dark};--light:${p.light}">
    ${drawings[id]}
  </g>
  <path d="m17 17 2.5 6.5L26 26l-6.5 2.5L17 35l-2.5-6.5L8 26l6.5-2.5Z" fill="${p.light}" stroke="${p.dark}" stroke-width="1.5"/>
  </svg>`;
}

export async function simulatorIconFile(id: SimulatorIconId, palette: IconPalette, outline: number, size: number): Promise<File> {
  const resolution = [128, 256, 512, 1024].includes(size) ? size : 512;
  const url = URL.createObjectURL(new Blob([simulatorIconSvg(id, palette, outline)], { type: "image/svg+xml" }));
  try {
    const image = new Image();
    await new Promise<void>((resolve, reject) => { image.onload = () => resolve(); image.onerror = () => reject(new Error("Falha ao renderizar o ícone.")); image.src = url; });
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = resolution;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas indisponível.");
    ctx.drawImage(image, 0, 0, resolution, resolution);
    const blob = await new Promise<Blob>((resolve, reject) => canvas.toBlob(value => value ? resolve(value) : reject(new Error("Falha ao gerar PNG.")), "image/png"));
    return new File([blob], `${id}-${palette}.png`, { type: "image/png" });
  } finally { URL.revokeObjectURL(url); }
}
