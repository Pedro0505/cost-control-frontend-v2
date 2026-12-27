import { api } from "@/services/http";
import {
    Cost,
    UpdateCostInput,
    MutationCostResponse,
    CreateCostInput,
    CreateCostResponse,
    PreviewImportCosts
} from "@/types/cost";
import { ImportCostRecurrentInputDTO } from "@/types/cost-import";
import { CostExportPreview, CostExportResult, ExportCostInput } from "@/types/cost-export";

export async function createCost(
    input: CreateCostInput
): Promise<CreateCostResponse> {
    const { data } = await api.post<CreateCostResponse>("/cost", input, { skipErrorToast: true });
    return data;
}

export async function getCosts(year: number, month: number, options: { skipErrorToast?: boolean } = {}): Promise<Cost[]> {
    const { data } = await api.get<Cost[]>(`/cost?year=${year}&month=${month}`, { skipErrorToast: options.skipErrorToast });
    return data;
}

export async function getCostsByPayment(year: number, month: number, options: { skipErrorToast?: boolean } = {}): Promise<Cost[]> {
    const { data } = await api.get<Cost[]>("/cost/by-payment", { params: { year, month }, skipErrorToast: options.skipErrorToast });
    return data;
}

export async function deleteCost(id: number): Promise<MutationCostResponse> {
    const { data } = await api.delete<MutationCostResponse>(`/cost?id=${id}`);
    return data;
}

export async function deleteInstallmentsFrom(id: number): Promise<MutationCostResponse> {
    const { data } = await api.delete<MutationCostResponse>("/cost/installments", { params: { id } });
    return data;
}

export async function updateCost(id: number, input: UpdateCostInput): Promise<MutationCostResponse> {
    const { data } = await api.put<MutationCostResponse>(`/cost?id=${id}`, input);
    return data;
}

export async function getPreviewRecurrentCostsForImport({
                                                            sourceReferenceYear,
                                                            sourceReferenceMonth,
                                                            targetReferenceYear,
                                                            targetReferenceMonth
                                                        }: ImportCostRecurrentInputDTO): Promise<PreviewImportCosts[]> {
    const { data } = await api.get<PreviewImportCosts[]>("/cost/recurrent/origin-destination", {
        params: {
            sourceReferenceYear,
            sourceReferenceMonth,
            targetReferenceYear,
            targetReferenceMonth
        }
    });

    return data;
}

export async function getCostExportPreview(
    costId: number,
    options: { skipErrorToast?: boolean } = {}
): Promise<CostExportPreview> {
    const { data } = await api.get<CostExportPreview>("/cost/export/preview", {
        params: { costId },
        skipErrorToast: options.skipErrorToast
    });
    return data;
}

export async function exportCost(input: ExportCostInput): Promise<CostExportResult> {
    const { data } = await api.post<CostExportResult>("/cost/export", input);
    return data;
}
