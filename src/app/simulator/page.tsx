"use client";

import { useEffect, useMemo, useState } from "react";
import { Briefcase, Building2, Calculator, Info, RotateCcw, Scale, Target } from "lucide-react";
import { Button } from "@/shadcn/ui/button";
import { Checkbox } from "@/shadcn/ui/checkbox";
import { Input } from "@/shadcn/ui/input";
import { DecimalInput, Field, OverrideField } from "@/components/simulator/fields";
import { CltGainsEditor, CostsEditor, PjExtrasEditor } from "@/components/simulator/editors";
import { ResultCard } from "@/components/simulator/ResultCard";
import { MonthlySteps } from "@/components/simulator/MonthlySteps";
import { defaultForm, loadForm, saveForm, SimulatorForm, toComparison } from "@/components/simulator/simulator-state";
import { breakEvenCltSalary, breakEvenPjRevenue, cltMonthlySteps, cltResult, pjDetails, pjMonthlySteps, pjResult } from "@/utils/clt-pj-comparison";
import { TAX_YEAR } from "@/utils/clt-pj-simulator";
import { formatBRL } from "@/utils/currency-utils";
import { cn } from "@/lib/utils";

const percent = (value: number) => `${(value * 100).toLocaleString("pt-BR", { maximumFractionDigits: 2 })}`;

export default function SimulatorPage() {
    const [form, setForm] = useState<SimulatorForm>(defaultForm);
    const [loaded, setLoaded] = useState(false);

    useEffect(() => {
        const stored = loadForm();
        if (stored) setForm(stored);
        setLoaded(true);
    }, []);

    useEffect(() => {
        if (loaded) saveForm(form);
    }, [form, loaded]);

    const setClt = (patch: Partial<SimulatorForm["clt"]>) => setForm(prev => ({ ...prev, clt: { ...prev.clt, ...patch } }));
    const setPj = (patch: Partial<SimulatorForm["pj"]>) => setForm(prev => ({ ...prev, pj: { ...prev.pj, ...patch } }));

    const result = useMemo(() => {
        const comparison = toComparison(form);
        const clt = cltResult(comparison);
        const pj = pjResult(comparison);
        return {
            comparison,
            clt,
            pj,
            details: pjDetails(comparison.pj),
            cltBreakEven: breakEvenCltSalary(comparison),
            pjBreakEven: breakEvenPjRevenue(comparison)
        };
    }, [form]);

    const difference = result.clt.annual - result.pj.annual;
    const cltWins = difference >= 1;
    const pjWins = difference <= -1;
    const proposal = result.comparison.clt.grossSalary;

    return (
        <main className="min-h-screen bg-page">
            <section className="w-full border-b border-gray-200 dark:border-border">
                <div className="max-w-7xl mx-auto flex flex-col gap-4 px-6 py-8 sm:flex-row sm:items-end sm:justify-between">
                    <div className="space-y-1">
                        <h1 className="text-2xl font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2">
                            <Calculator className="w-6 h-6 text-indigo-500" /> Simulador CLT × PJ
                        </h1>
                        <p className="text-sm text-slate-600 dark:text-slate-400">
                            Anote seu cenário PJ de hoje e a proposta CLT para descobrir qual salário vale a pena. Tabelas de {TAX_YEAR}.
                        </p>
                    </div>
                    <Button variant="outline" className="gap-1.5" onClick={() => setForm(defaultForm())}>
                        <RotateCcw className="h-4 w-4" /> Recomeçar com o exemplo
                    </Button>
                </div>
            </section>

            <div className="max-w-7xl mx-auto grid grid-cols-1 gap-6 px-6 py-8 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
                <div className="space-y-6">
                    <section className="space-y-5 rounded-xl border bg-card p-5 shadow-sm">
                        <h2 className="flex items-center gap-2 font-semibold"><Briefcase className="h-4 w-4 text-violet-500" /> Seu PJ hoje</h2>
                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                            <Field id="pj-revenue" label="Faturamento (R$/mês)">
                                <DecimalInput id="pj-revenue" value={form.pj.monthlyRevenue} onChange={monthlyRevenue => setPj({ monthlyRevenue })} />
                            </Field>
                            <Field id="pj-months" label="Meses faturados no ano" hint="11 se tirar um mês sem receber.">
                                <Input id="pj-months" inputMode="numeric" value={form.pj.monthsBilled} onChange={e => setPj({ monthsBilled: e.target.value.replace(/[^0-9]/g, "") })} />
                            </Field>
                            <Field id="deps" label="Dependentes no IR">
                                <Input id="deps" inputMode="numeric" value={form.dependents} onChange={e => setForm(prev => ({ ...prev, dependents: e.target.value.replace(/[^0-9]/g, "") }))} />
                            </Field>
                        </div>
                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                            <OverrideField
                                id="pj-das"
                                label="Alíquota do DAS"
                                suffix="%"
                                computed={`${percent(result.details.dasRate)}%`}
                                value={form.pj.dasRate}
                                onChange={dasRate => setPj({ dasRate })}
                            />
                            <OverrideField
                                id="pj-prolabore"
                                label="Pró-labore (R$/mês)"
                                computed={formatBRL(result.details.proLabore)}
                                value={form.pj.proLabore}
                                onChange={proLabore => setPj({ proLabore })}
                            />
                            <OverrideField
                                id="pj-inss"
                                label="INSS do pró-labore (R$/mês)"
                                computed={formatBRL(result.details.inssMonthly)}
                                value={form.pj.inssMonthly}
                                onChange={inssMonthly => setPj({ inssMonthly })}
                            />
                            <OverrideField
                                id="pj-irrf"
                                label="IR do pró-labore (R$/mês)"
                                computed={formatBRL(result.details.irrfMonthly)}
                                value={form.pj.irrfMonthly}
                                onChange={irrfMonthly => setPj({ irrfMonthly })}
                            />
                        </div>
                        <MonthlySteps
                            title="Mês típico no PJ"
                            steps={pjMonthlySteps(result.comparison.pj)}
                            note="Sobra antes dos custos anotados. O pró-labore e o lucro distribuído vão para você."
                        />
                        <PjExtrasEditor rows={form.pj.extras} onChange={extras => setPj({ extras })} />
                    </section>

                    <section className="space-y-5 rounded-xl border bg-card p-5 shadow-sm">
                        <h2 className="flex items-center gap-2 font-semibold"><Building2 className="h-4 w-4 text-sky-500" /> Proposta CLT</h2>
                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
                            <Field id="clt-gross" label="Salário bruto proposto (R$/mês)">
                                <DecimalInput id="clt-gross" value={form.clt.grossSalary} onChange={grossSalary => setClt({ grossSalary })} />
                            </Field>
                            <div className="flex flex-col gap-2 pb-1">
                                <label className="flex items-center gap-2 text-sm">
                                    <Checkbox checked={form.clt.includeFgts} onCheckedChange={v => setClt({ includeFgts: !!v })} />
                                    Contar o FGTS como ganho
                                </label>
                                <label className="flex items-center gap-2 text-sm">
                                    <Checkbox checked={form.clt.sellVacation} onCheckedChange={v => setClt({ sellVacation: !!v })} />
                                    Vender 10 dias de férias
                                </label>
                            </div>
                        </div>
                        <MonthlySteps title="Contracheque do mês" steps={cltMonthlySteps(result.comparison.clt)} />
                        <CltGainsEditor rows={form.clt.gains} onChange={gains => setClt({ gains })} />
                    </section>

                    <section className="rounded-xl border bg-card p-5 shadow-sm">
                        <CostsEditor rows={form.costs} onChange={costs => setForm(prev => ({ ...prev, costs }))} />
                    </section>
                </div>

                <aside className="space-y-4 lg:sticky lg:top-6 lg:self-start">
                    <div className="rounded-xl border border-indigo-200 bg-indigo-50 p-5 shadow-sm dark:border-indigo-500/30 dark:bg-indigo-500/10">
                        <p className="flex items-center gap-2 text-sm font-medium text-indigo-700 dark:text-indigo-300"><Target className="h-4 w-4" /> Salário CLT que empata com seu PJ</p>
                        <p className="mt-1 text-3xl font-bold tabular-nums">
                            {result.cltBreakEven !== null ? formatBRL(result.cltBreakEven) : "—"}
                            <span className="text-sm font-normal text-muted-foreground"> bruto/mês</span>
                        </p>
                        <p className="mt-1 text-xs text-muted-foreground">Com os ganhos e custos anotados. Abaixo disso, o CLT rende menos que o PJ de hoje.</p>
                    </div>

                    <div className={cn(
                        "rounded-xl border p-5 shadow-sm",
                        cltWins ? "border-sky-200 bg-sky-50 dark:border-sky-500/30 dark:bg-sky-500/10"
                            : pjWins ? "border-violet-200 bg-violet-50 dark:border-violet-500/30 dark:bg-violet-500/10" : "bg-card"
                    )}>
                        <p className="flex items-center gap-2 text-sm font-medium text-muted-foreground"><Scale className="h-4 w-4" /> Proposta de {formatBRL(proposal)}</p>
                        <p className="mt-1 text-xl font-bold">
                            {cltWins ? `CLT rende ${formatBRL(difference)} a mais no ano`
                                : pjWins ? `PJ rende ${formatBRL(-difference)} a mais no ano` : "Os dois empatam"}
                        </p>
                        {(cltWins || pjWins) && (
                            <p className="mt-1 text-sm text-muted-foreground">Cerca de {formatBRL(Math.abs(difference) / 12)} por mês.</p>
                        )}
                        {result.pjBreakEven !== null && (
                            <p className="mt-3 text-sm">
                                Para o PJ empatar com essa proposta, seria preciso faturar <strong className="tabular-nums">{formatBRL(result.pjBreakEven)}</strong>/mês.
                            </p>
                        )}
                    </div>

                    <ResultCard title="PJ" annual={result.pj.annual} monthly={result.pj.monthlyAverage} lines={result.pj.lines} highlight={pjWins} />
                    <ResultCard title="CLT" annual={result.clt.annual} monthly={result.clt.monthlyAverage} lines={result.clt.lines} highlight={cltWins} />

                    <p className="flex gap-2 text-xs text-muted-foreground">
                        <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                        <span>
                            Estimativa, salva só neste navegador. Valores automáticos do PJ usam Simples Nacional Anexo III com fator R
                            (pró-labore de 28%) e lucro distribuído sem imposto. No CLT entram INSS e IRRF com a redução da Lei 15.270/2025,
                            13º, 1/3 de férias, PLR pela tabela exclusiva e bônus na folha pelo IR marginal. Não entram multa do FGTS,
                            seguro-desemprego nem reajustes. Confirme com seu contador.
                        </span>
                    </p>
                </aside>
            </div>
        </main>
    );
}
