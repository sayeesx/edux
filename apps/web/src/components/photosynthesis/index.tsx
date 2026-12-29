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
import {
  NcertC4KranzLab,
  NcertChloroplastAlignmentLab,
  NcertEarlyExperimentsLab,
  NcertLhcPhotosystemsLab,
  NcertPhotorespirationLab,
  NcertStarchKohLab,
} from "./NcertChapter11Labs";

const PHOTOSYNTHESIS_LAB_IDS = new Set<ApprovedDiagramId>([
  "water-transport-pathway",
  "leaf-cross-section-lab",
  "sunlight-absorption-spectrum",
  "stomata-gas-exchange",
  "light-dependent-reactions",
  "calvin-cycle-stroma",
  "glucose-metabolic-fate",
  "limiting-factors-sim",
  "complete-photosynthesis-journey",
  "ncert-starch-koh-lab",
  "ncert-early-experiments-lab",
  "ncert-chloroplast-alignment-lab",
  "ncert-lhc-photosystems-lab",
  "ncert-c4-kranz-lab",
  "ncert-photorespiration-lab",
]);

export function isPhotosynthesisLabDiagram(id: ApprovedDiagramId | undefined | null): boolean {
  return Boolean(id && PHOTOSYNTHESIS_LAB_IDS.has(id));
}

export function PhotosynthesisLabView({
  diagramId,
  highlightedId,
}: {
  diagramId: ApprovedDiagramId;
  highlightedId?: string | null;
}) {
  switch (diagramId) {
    case "ncert-starch-koh-lab":
      return <NcertStarchKohLab />;
    case "ncert-early-experiments-lab":
      return <NcertEarlyExperimentsLab />;
    case "ncert-chloroplast-alignment-lab":
      return <NcertChloroplastAlignmentLab />;
    case "ncert-lhc-photosystems-lab":
      return <NcertLhcPhotosystemsLab />;
    case "ncert-c4-kranz-lab":
      return <NcertC4KranzLab />;
    case "ncert-photorespiration-lab":
      return <NcertPhotorespirationLab />;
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
