export type YaranDoorReference = {
  id: string;
  manufacturer: "Yaran";
  location: "cabin" | "landing";
  series: string;
  model: string;
  opening: "telescopic-left" | "telescopic-right" | "center-opening";
  panelCount: 2 | 3;
  material: "Stainless Steel 304";
  openingWidthMm: { min: 700; max: 1600 };
  openingHeightMm: { min: 2000; max: 2300 };
  heightFootnote: "asterisk-in-source-unresolved";
  source: { document: "Yaran Elevator Catalog"; page: number; telegramMessageId: 47; documentPages: 96 };
  geometryStatus: "reference-data-only";
  motionStatus: "unverified";
  notes: string;
};

const common = {
  manufacturer: "Yaran" as const,
  material: "Stainless Steel 304" as const,
  openingWidthMm: { min: 700 as const, max: 1600 as const },
  openingHeightMm: { min: 2000 as const, max: 2300 as const },
  heightFootnote: "asterisk-in-source-unresolved" as const,
  source: { document: "Yaran Elevator Catalog" as const, telegramMessageId: 47 as const, documentPages: 96 as const },
  geometryStatus: "reference-data-only" as const,
  motionStatus: "unverified" as const,
  notes: "Catalog identifies the door family and shows the general arrangement, but does not dimension individual leaves, track sections, rollers, hangers, brackets, or motion ratio. Do not generate manufacturing B-rep or claim verified kinematics from this record. The asterisk attached to the published height range is retained because its footnote was not resolved.",
};

export const YARAN_DOOR_REFERENCE_CATALOG: readonly YaranDoorReference[] = [
  { ...common, id: "yaran-cabin-h1-1-t2p-l", location: "cabin", series: "H1-1", model: "T2P-L", opening: "telescopic-left", panelCount: 2, source: { ...common.source, page: 90 } },
  { ...common, id: "yaran-cabin-h1-1-t2p-r", location: "cabin", series: "H1-1", model: "T2P-R", opening: "telescopic-right", panelCount: 2, source: { ...common.source, page: 90 } },
  { ...common, id: "yaran-cabin-h1-1-m2p", location: "cabin", series: "H1-1", model: "M2P", opening: "center-opening", panelCount: 2, material: "Stainless Steel 304", source: { ...common.source, page: 91 } },
  { ...common, id: "yaran-cabin-h3-2-t3p-l", location: "cabin", series: "H3-2", model: "T3P-L", opening: "telescopic-left", panelCount: 3, source: { ...common.source, page: 92 } },
  { ...common, id: "yaran-cabin-h3-2-t3p-r", location: "cabin", series: "H3-2", model: "T3P-R", opening: "telescopic-right", panelCount: 3, source: { ...common.source, page: 92 } },
  { ...common, id: "yaran-landing-h1-m2p", location: "landing", series: "H1", model: "M2P", opening: "center-opening", panelCount: 2, source: { ...common.source, page: 93 } },
  { ...common, id: "yaran-landing-h2-t2p-l", location: "landing", series: "H2", model: "T2P-L", opening: "telescopic-left", panelCount: 2, source: { ...common.source, page: 94 } },
  { ...common, id: "yaran-landing-h2-t2p-r", location: "landing", series: "H2", model: "T2P-R", opening: "telescopic-right", panelCount: 2, source: { ...common.source, page: 94 } },
  { ...common, id: "yaran-landing-h3-t3p-l", location: "landing", series: "H3", model: "T3P-L", opening: "telescopic-left", panelCount: 3, source: { ...common.source, page: 95 } },
  { ...common, id: "yaran-landing-h3-t3p-r", location: "landing", series: "H3", model: "T3P-R", opening: "telescopic-right", panelCount: 3, source: { ...common.source, page: 95 } },
] as const;
