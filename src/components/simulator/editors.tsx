import { Input } from "@/shadcn/ui/input";
import { CltGainKind, CostMode } from "@/utils/clt-pj-comparison";
import { CostRow, ExtraRow, GainRow, newId } from "@/components/simulator/simulator-state";
import { DecimalInput, FrequencySelect, ListSection, RemoveButton, selectClass } from "@/components/simulator/fields";

type ListProps<T> = { rows: T[]; onChange: (rows: T[]) => void };

const update = <T extends { id: string }>(rows: T[], id: string, patch: Partial<T>) =>
    rows.map(row => (row.id === id ? { ...row, ...patch } : row));

const KIND_LABELS: Record<CltGainKind, string> = {
    benefit: "Benefício (sem imposto)",
    plr: "PLR (tabela própria)",
    taxable: "Pago na folha (com IR)"
};

export function CltGainsEditor({ rows, onChange }: ListProps<GainRow>) {
    return (
        <ListSection
            title="Ganhos do CLT"
            description="Benefícios, PLR, bônus e auxílios da proposta."
            addLabel="Ganho"
            empty={rows.length === 0}
            onAdd={() => onChange([...rows, { id: newId(), label: "", amount: "", frequency: "monthly", kind: "benefit" }])}
        >
            <ul className="space-y-2">
                {rows.map(row => (
                    <li key={row.id} className="grid grid-cols-[minmax(0,1fr)_7rem_auto] gap-2 rounded-lg border p-2 sm:grid-cols-[minmax(0,1fr)_7rem_auto_auto_auto]">
                        <Input aria-label="Nome do ganho" placeholder="Ex.: Vale-alimentação" value={row.label} onChange={e => onChange(update(rows, row.id, { label: e.target.value }))} />
                        <DecimalInput aria-label="Valor do ganho" placeholder="0,00" value={row.amount} onChange={amount => onChange(update(rows, row.id, { amount }))} />
                        <RemoveButton label="Remover ganho" onClick={() => onChange(rows.filter(r => r.id !== row.id))} />
                        <FrequencySelect label="Frequência do ganho" value={row.frequency} onChange={frequency => onChange(update(rows, row.id, { frequency }))} />
                        <select
                            aria-label="Tipo do ganho"
                            className={`${selectClass} col-span-2 sm:col-span-1`}
                            value={row.kind}
                            onChange={e => onChange(update(rows, row.id, { kind: e.target.value as CltGainKind }))}
                        >
                            {Object.entries(KIND_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                        </select>
                    </li>
                ))}
            </ul>
        </ListSection>
    );
}

export function PjExtrasEditor({ rows, onChange }: ListProps<ExtraRow>) {
    return (
        <ListSection
            title="Faturamento extra"
            description="Bônus ou 13º negociado com o cliente. Entra no cálculo do DAS."
            addLabel="Extra"
            empty={rows.length === 0}
            onAdd={() => onChange([...rows, { id: newId(), label: "", amount: "", frequency: "annual" }])}
        >
            <ul className="space-y-2">
                {rows.map(row => (
                    <li key={row.id} className="grid grid-cols-[minmax(0,1fr)_7rem_auto_auto] gap-2">
                        <Input aria-label="Nome do extra" placeholder="Ex.: Bônus anual" value={row.label} onChange={e => onChange(update(rows, row.id, { label: e.target.value }))} />
                        <DecimalInput aria-label="Valor do extra" placeholder="0,00" value={row.amount} onChange={amount => onChange(update(rows, row.id, { amount }))} />
                        <FrequencySelect label="Frequência do extra" value={row.frequency} onChange={frequency => onChange(update(rows, row.id, { frequency }))} />
                        <RemoveButton label="Remover extra" onClick={() => onChange(rows.filter(r => r.id !== row.id))} />
                    </li>
                ))}
            </ul>
        </ListSection>
    );
}

const COST_MODES: Record<CostMode, string> = {
    fixed: "Valor (R$)",
    percent: "% do bruto"
};

function CostValueInput({ row, side, onChange }: { row: CostRow; side: "pj" | "clt"; onChange: (value: string) => void }) {
    const percent = row.mode === "percent";
    const where = side === "pj" ? "no PJ" : "no CLT";
    return (
        <div className="relative">
            <DecimalInput
                aria-label={`${row.label || "Custo"} ${where}${percent ? " em porcentagem" : ""}`}
                placeholder={percent ? "0" : "0,00"}
                value={row[side]}
                onChange={onChange}
                className={percent ? "pr-7" : undefined}
            />
            {percent && <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">%</span>}
        </div>
    );
}

export function CostsEditor({ rows, onChange }: ListProps<CostRow>) {
    return (
        <ListSection
            title="Custos em cada cenário"
            description="Anote cada custo com quanto você paga no PJ e quanto pagaria no CLT. Se o CLT cobre, deixe 0 no CLT. Custos em % incidem sobre os ganhos brutos do ano: faturamento no PJ; salário, 13º, 1/3 de férias, PLR e bônus no CLT."
            addLabel="Custo"
            empty={rows.length === 0}
            onAdd={() => onChange([...rows, { id: newId(), label: "", pj: "", clt: "", frequency: "monthly", mode: "fixed" }])}
        >
            <div className="overflow-x-auto">
                <table className="w-full min-w-[40rem] text-sm">
                    <thead>
                        <tr className="text-left text-xs text-muted-foreground">
                            <th className="pb-1 font-medium">Custo</th>
                            <th className="w-28 pb-1 font-medium">Tipo</th>
                            <th className="w-28 pb-1 font-medium">No PJ</th>
                            <th className="w-28 pb-1 font-medium">No CLT</th>
                            <th className="w-28 pb-1 font-medium">Frequência</th>
                            <th className="w-10 pb-1"><span className="sr-only">Remover</span></th>
                        </tr>
                    </thead>
                    <tbody>
                        {rows.map(row => (
                            <tr key={row.id}>
                                <td className="py-1 pr-2">
                                    <Input aria-label="Nome do custo" placeholder="Ex.: Plano de saúde" value={row.label} onChange={e => onChange(update(rows, row.id, { label: e.target.value }))} />
                                </td>
                                <td className="py-1 pr-2">
                                    <select
                                        aria-label="Tipo do custo"
                                        className={`${selectClass} w-full`}
                                        value={row.mode}
                                        onChange={e => onChange(update(rows, row.id, { mode: e.target.value as CostMode }))}
                                    >
                                        {Object.entries(COST_MODES).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                                    </select>
                                </td>
                                <td className="py-1 pr-2">
                                    <CostValueInput row={row} side="pj" onChange={pj => onChange(update(rows, row.id, { pj }))} />
                                </td>
                                <td className="py-1 pr-2">
                                    <CostValueInput row={row} side="clt" onChange={clt => onChange(update(rows, row.id, { clt }))} />
                                </td>
                                <td className="py-1 pr-2">
                                    {row.mode === "percent" ? (
                                        <span className="block px-2 text-xs text-muted-foreground">sobre o bruto do ano</span>
                                    ) : (
                                        <FrequencySelect label="Frequência do custo" value={row.frequency} onChange={frequency => onChange(update(rows, row.id, { frequency }))} />
                                    )}
                                </td>
                                <td className="py-1">
                                    <RemoveButton label="Remover custo" onClick={() => onChange(rows.filter(r => r.id !== row.id))} />
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </ListSection>
    );
}
