export interface CostDescription {
    id: number;
    name: string;
    usageCount: number;
    costCategoryId: number | null;
    costCategoryName: string | null;
}

export interface CostDescriptionInput {
    name: string;
}

export interface CostDescriptionSelection {
    id: number | null;
    name: string;
}
