"use client";

import React from "react";
import type { ApprovedDiagramId } from "@edux/schemas";
import {
  LeafCrossSectionLab,
  StomataGasExchangeLab,
  SunlightAbsorptionLab,
  WaterTransportPathwayLab,
} from "./BotanicalLabsPartA";
import {
  CalvinCycleLab,
  CompleteJourneyLab,
  GlucoseFateLab,
  LightReactionsLab,
  LimitingFactorsLab,
} from "./BotanicalLabsPartB";

export const PHOTOSYNTHESIS_LAB_DIAGRAM_IDS = new Set<ApprovedDiagramId>([
  "water-transport-pathway",
  "leaf-cross-section-lab",
  "sunlight-absorption-spectrum",
  "stomata-gas-exchange",
  "light-dependent-reactions",
  "calvin-cycle-stroma",
  "glucose-metabolic-fate",
  "limiting-factors-sim",
  "complete-photosynthesis-journey",
]);

export function isPhotosynthesisLabDiagram(id: ApprovedDiagramId): boolean {
  return PHOTOSYNTHESIS_LAB_DIAGRAM_IDS.has(id);
}

export function PhotosynthesisLabView({
  diagramId,
  highlightedId,
}: {
  diagramId: ApprovedDiagramId;
  highlightedId?: string | null;
}) {
  switch (diagramId) {
    case "water-transport-pathway":
      return <WaterTransportPathwayLab highlightedId={highlightedId} />;
    case "leaf-cross-section-lab":
      return <LeafCrossSectionLab highlightedId={highlightedId} />;
    case "sunlight-absorption-spectrum":
      return <SunlightAbsorptionLab />;
    case "stomata-gas-exchange":
      return <StomataGasExchangeLab />;
    case "light-dependent-reactions":
      return <LightReactionsLab />;
    case "calvin-cycle-stroma":
      return <CalvinCycleLab />;
    case "glucose-metabolic-fate":
      return <GlucoseFateLab />;
    case "limiting-factors-sim":
      return <LimitingFactorsLab />;
    case "complete-photosynthesis-journey":
      return <CompleteJourneyLab />;
    default:
      return null;
  }
}
