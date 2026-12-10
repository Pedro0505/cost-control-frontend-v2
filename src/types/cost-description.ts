export interface CostDescription {
    id: number;
    name: string;
    usageCount: number;
}

export interface CostDescriptionInput {
    name: string;
}

export interface CostDescriptionSelection {
    id: number | null;
    name: string;
}
