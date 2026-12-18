export type AppTab = "summon" | "portrait" | "sheet" | "codex" | "bibori";

export interface TabRoute {
  tab: AppTab;
  /** Sheet section id (overview, physical, lore, ...); only meaningful on sheet tab. */
  section: string;
}

export const SHEET_SECTIONS = [
  { id: "overview", slug: "identity", label: "Identity" },
  { id: "physical", slug: "figure", label: "Figure" },
  { id: "lore", slug: "lore", label: "Lore" },
  { id: "abilities", slug: "abilities", label: "Abilities" },
  { id: "equipment", slug: "equipment", label: "Equipment" },
  { id: "personality", slug: "personality", label: "Personality" },
  { id: "relationships", slug: "bonds", label: "Bonds" },
  { id: "stats", slug: "stats", label: "Stats" },
] as const;

export const APP_TABS: { id: AppTab; label: string }[] = [
  { id: "summon", label: "Summon" },
  { id: "portrait", label: "Portrait" },
  { id: "sheet", label: "Sheet" },
  { id: "codex", label: "Codex" },
  { id: "bibori", label: "Bibori" },
];

const DEFAULT_ROUTE: TabRoute = { tab: "summon", section: "overview" };

export function parseTabHash(hash: string): TabRoute {
  const parts = hash.replace(/^#\/?/, "").split("/").filter(Boolean);
  const [head, sub] = parts;
  if (head === "portrait" || head === "codex" || head === "bibori" || head === "summon") {
    return { tab: head, section: "overview" };
  }
  if (head === "sheet") {
    const found = SHEET_SECTIONS.find((s) => s.slug === sub || s.id === sub);
    return { tab: "sheet", section: found ? found.id : "overview" };
  }
  return DEFAULT_ROUTE;
}

export function formatTabHash(route: TabRoute): string {
  if (route.tab === "sheet") {
    const found = SHEET_SECTIONS.find((s) => s.id === route.section);
    return `#/sheet/${found ? found.slug : "identity"}`;
  }
  return `#/${route.tab}`;
}

/** Flat prev/next order across top tabs, expanding Sheet into its sections. */
export const ROUTE_ORDER: TabRoute[] = [
  { tab: "summon", section: "overview" },
  { tab: "portrait", section: "overview" },
  ...SHEET_SECTIONS.map((s) => ({ tab: "sheet" as AppTab, section: s.id })),
  { tab: "codex", section: "overview" },
  { tab: "bibori", section: "overview" },
];

export function adjacentRoutes(route: TabRoute): { prev: TabRoute | null; next: TabRoute | null } {
  const idx = ROUTE_ORDER.findIndex(
    (r) => r.tab === route.tab && (route.tab !== "sheet" || r.section === route.section),
  );
  if (idx === -1) return { prev: null, next: ROUTE_ORDER[0] };
  return {
    prev: idx > 0 ? ROUTE_ORDER[idx - 1] : null,
    next: idx < ROUTE_ORDER.length - 1 ? ROUTE_ORDER[idx + 1] : null,
  };
}

export function routeLabel(route: TabRoute): string {
  if (route.tab === "sheet") {
    const found = SHEET_SECTIONS.find((s) => s.id === route.section);
    return `Sheet · ${found ? found.label : "Identity"}`;
  }
  return APP_TABS.find((t) => t.id === route.tab)?.label ?? "Summon";
}
