import { Cost } from "@/types/cost";

export type CostExportTargetStatus = "AVAILABLE" | "CREATED" | "DUPLICATE" | "SHARES_EXCEED_AMOUNT";

export interface CostExportPreviewTarget {
    referenceYear: number;
    referenceMonth: number;
    targetIncome: number;
    amount: number;
    sharedAmount: number;
    ownAmount: number;
    status: Extract<CostExportTargetStatus, "AVAILABLE" | "DUPLICATE" | "SHARES_EXCEED_AMOUNT">;
}

export interface CostExportPreview {
    sourceCostId: number;
    sourceReferenceYear: number;
    sourceReferenceMonth: number;
    description: string;
    costDescriptionId: number;
    calculationType: Cost["calculationType"];
    percentage: number;
    sourceAmount: number;
    recurrent: boolean;
    sharedAmount: number;
    targets: CostExportPreviewTarget[];
}

export interface ExportCostTargetInput {
    referenceYear: number;
    referenceMonth: number;
}

export interface ExportCostInput {
    costId: number;
    targets: ExportCostTargetInput[];
}

export interface CostExportResultTarget {
    referenceYear: number;
    referenceMonth: number;
    status: Extract<CostExportTargetStatus, "CREATED" | "DUPLICATE" | "SHARES_EXCEED_AMOUNT">;
    costId: number | null;
    amount: number;
}

export interface CostExportResult {
    sourceCostId: number;
    createdCount: number;
    skippedCount: number;
    targets: CostExportResultTarget[];
}

export const costExportStatusLabels: Record<CostExportTargetStatus, string> = {
    AVAILABLE: "Disponível",
    CREATED: "Criado",
    DUPLICATE: "Já existe no mês",
    SHARES_EXCEED_AMOUNT: "Divisões maiores que o valor",
};
