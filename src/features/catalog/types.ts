export interface ArtificialAnalysisScores {
  intelligenceIndex: number | null;
  codingIndex: number | null;
}

export interface CatalogModel {
  id: string;
  name: string;
  provider: string;
  description: string;
  isOpenWeight: boolean;
  huggingFaceId: string | null;
  artificialAnalysis?: ArtificialAnalysisScores | null;
  contextTokens: number | null;
  inputUsdPerMillion: number | null;
  outputUsdPerMillion: number | null;
  officialUrl: string | null;
  weightsUrl: string | null;
  listingUrl: string;
}

export interface CatalogSnapshot {
  version: 1;
  updatedAt: string;
  source: {
    name: string;
    url: string;
    checkedAt: string;
  };
  models: CatalogModel[];
}
