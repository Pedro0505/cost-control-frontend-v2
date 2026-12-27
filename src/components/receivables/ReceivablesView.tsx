"use client";

import { useState } from "react";
import { CheckCircle2, CircleDollarSign, Clock, CreditCard, Loader2, UserIcon, Users } from "lucide-react";
import { SummaryCard } from "@/components/summary/SummaryCards";
import { ReceivablePersonCard } from "@/components/receivables/ReceivablePersonCard";
import { RefundDialog } from "@/components/receivables/RefundDialog";
import { ReceivableItem } from "@/types/cost-share";
import { useReceivables } from "@/hooks/use-receivables";
import { formatBRL } from "@/utils/currency-utils";

type Props = {
    year: number;
    month: number;
};

export function ReceivablesView({ year, month }: Props) {
    const { data, loading, removing, addRefund, removeRefund } = useReceivables(year, month);
    const [refunding, setRefunding] = useState<ReceivableItem | null>(null);

    if (loading || !data) {
        return (
            <div className="flex justify-center py-20">
                <Loader2 className="h-8 w-8 animate-spin text-gray-400" />
            </div>
        );
    }

    return (
        <div className="space-y-8">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
                <SummaryCard title="Total pago" value={formatBRL(data.totalPaid)} color="red" icon={<CreditCard className="h-4 w-4" />} />
                <SummaryCard title="Minha parte" value={formatBRL(data.ownAmount)} color="slate" icon={<UserIcon className="h-4 w-4" />} />
                <SummaryCard title="A receber" value={formatBRL(data.totalShared)} color="blue" icon={<CircleDollarSign className="h-4 w-4" />} />
                <SummaryCard title="Já recebido" value={formatBRL(data.totalReimbursed)} color="green" icon={<CheckCircle2 className="h-4 w-4" />} />
                <SummaryCard title="Pendente" value={formatBRL(data.totalPending)} color="amber" icon={<Clock className="h-4 w-4" />} />
            </div>

            {data.people.length === 0 ? (
                <div className="flex flex-col items-center gap-3 rounded-3xl border border-dashed border-slate-200 bg-card/50 px-6 py-16 text-center dark:border-border">
                    <Users className="h-12 w-12 text-slate-200 dark:text-slate-700" />
                    <p className="font-semibold text-slate-700 dark:text-slate-200">Nenhuma divisão neste mês</p>
                    <p className="max-w-md text-sm text-slate-500 dark:text-slate-400">
                        Ao cadastrar um gasto no Dashboard, abra &quot;Dividir com outras pessoas&quot; para informar quanto é de cada pessoa.
                    </p>
                </div>
            ) : (
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                    {data.people.map(person => (
                        <ReceivablePersonCard
                            key={person.personId}
                            person={person}
                            removing={removing}
                            onRefund={setRefunding}
                            onRemoveRefund={removeRefund}
                        />
                    ))}
                </div>
            )}
            <RefundDialog item={refunding} onClose={() => setRefunding(null)} onSubmit={addRefund} />
        </div>
    );
}
