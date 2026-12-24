export type RobloxProperty = {
  name: string;
  type: string;
  description: string;
  defaultValue?: string | number | boolean;
  enumOptions?: string[];
};

export type RobloxComponent = {
  className: string;
  category: "container" | "text" | "image" | "layout" | "modifier";
  description: string;
  parentClasses: string[];
  inherits?: string[];
  properties: RobloxProperty[];
  events: string[];
  sourceUrl: string;
};

export type RegistryCategory = RobloxComponent["category"];
