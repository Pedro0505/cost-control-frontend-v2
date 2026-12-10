"use client";

import { ContractPanel } from "@/components/management/ContractPanel";
import { IncomePanel } from "@/components/management/IncomePanel";

export function ManagementSection() {
    return (
        <section className="w-full bg-page pb-10">
            <div className="max-w-7xl mx-auto px-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
                    <ContractPanel />
                    <IncomePanel />
                </div>
            </div>
        </section>
    );
}
