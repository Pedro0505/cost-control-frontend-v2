export interface Holiday {
    date: string;
    name: string;
    onBusinessDay: boolean;
}

export interface BusinessDaysResponse {
    year: number;
    month: number;
    businessDays: number;
    holidays: Holiday[];
}
