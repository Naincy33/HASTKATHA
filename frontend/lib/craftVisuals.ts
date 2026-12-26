export type CraftVisual = {
  src: string;
  alt: string;
  caption: string;
  credit: string;
  license: string;
  licenseUrl: string;
  sourceUrl: string;
};

const visuals = {
  agate: {
    src: "https://upload.wikimedia.org/wikipedia/commons/d/dd/Lapidary_Workbench.jpg",
    alt: "Lapidary workbench with equipment used for cutting and polishing gemstones",
    caption: "Stone cutting and polishing workstation",
    credit: "Thomas Farley",
    license: "CC0 1.0",
    licenseUrl: "https://creativecommons.org/publicdomain/zero/1.0/",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Lapidary_Workbench.jpg",
  },
  aipan: {
    src: "https://upload.wikimedia.org/wikipedia/commons/c/c1/Aipan_folk_art.jpg",
    alt: "Traditional Aipan folk art from the Kumaon region of Uttarakhand",
    caption: "Aipan folk art · Kumaon, Uttarakhand",
    credit: "ADITITIWARI 2231119",
    license: "CC BY-SA 4.0",
    licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Aipan_folk_art.jpg",
  },
  ajrak: {
    src: "https://upload.wikimedia.org/wikipedia/commons/2/2a/Ajrak.jpg",
    alt: "Traditional Ajrak textile with geometric block-printed patterns",
    caption: "Ajrak block-printed textile",
    credit: "Ahub1988",
    license: "CC BY-SA 3.0",
    licenseUrl: "https://creativecommons.org/licenses/by-sa/3.0/",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Ajrak.jpg",
  },
  blockPrint: {
    src: "https://upload.wikimedia.org/wikipedia/commons/c/c5/Woman_doing_Block_Printing_at_Halasur_village%2C_Karnataka.jpg",
    alt: "Artisan woman practising hand block printing at Halasur village, Karnataka",
    caption: "Hand block printing · Halasur, Karnataka",
    credit: "Anne Roberts",
    license: "CC BY 2.0",
    licenseUrl: "https://creativecommons.org/licenses/by/2.0/",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Woman_doing_Block_Printing_at_Halasur_village,_Karnataka.jpg",
  },
  handloom: {
    src: "https://upload.wikimedia.org/wikipedia/commons/0/01/Handloom_Weaving.jpg",
    alt: "Weaver working at a traditional handloom in West Bengal",
    caption: "Mulberry-silk handloom weaving · West Bengal",
    credit: "DaredevilP",
    license: "CC BY-SA 4.0",
    licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Handloom_Weaving.jpg",
  },
} satisfies Record<string, CraftVisual>;

export function getCraftVisual(craft: {
  name?: string | null;
  description?: string | null;
  material?: string | null;
  technique?: string | null;
  state?: string | null;
  region?: string | null;
}): CraftVisual | null {
  const text = [
    craft.name,
    craft.description,
    craft.material,
    craft.technique,
    craft.state,
    craft.region,
  ].filter(Boolean).join(" ").toLowerCase();

  if (/\baipan\b|aipan products/.test(text)) return visuals.aipan;
  if (/\bajrak\b|\bajrakh\b/.test(text)) return visuals.ajrak;
  if (/agate|akik|cambay|khambhat|carnelian/.test(text)) return visuals.agate;
  if (/block.?print|printing block|bagh print|ajrakh|sanganeri|kalamkari/.test(text)) return visuals.blockPrint;
  if (/handloom|weav|silk|saree|chanderi|tant\b|jamdani/.test(text)) return visuals.handloom;

  return null;
}
