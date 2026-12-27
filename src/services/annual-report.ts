import { api } from "@/services/http";
import { AnnualReport } from "@/types/annual-report";

export async function getAnnualReport(year: number): Promise<AnnualReport> {
    const { data } = await api.get<AnnualReport>("/reports/annual", { params: { year } });
    return data;
}
