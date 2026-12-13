"use client";

import { useEffect, useState } from "react";
import { ManagerDialogProps } from "@/components/costs/manager-dialog";
import { Check, Loader2, Pencil, Search, Trash2, Users, X } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/shadcn/ui/dialog";
import { Button } from "@/shadcn/ui/button";
import { Input } from "@/shadcn/ui/input";
import { ConfirmDialog } from "@/components/forms/ConfirmDialog";
import { FieldError } from "@/components/forms/FieldError";
import { useCostSharePeople } from "@/hooks/use-cost-share-people";
import { invalidateData } from "@/lib/data-invalidation";
import { CostSharePerson } from "@/types/cost-share";
import { cleanCostDescriptionName, filterCostDescriptions } from "@/utils/cost-description-utils";
import { getApiErrorMessage } from "@/utils/error-handler";

const usageLabel = (count: number) => `${count} ${count === 1 ? "custo" : "custos"}`;

export function CostSharePersonManagerDialog({ open: controlledOpen, onOpenChange }: ManagerDialogProps = {}) {
    const { items, loading, loaded, refresh, rename, remove } = useCostSharePeople();
    const [innerOpen, setInnerOpen] = useState(false);
    const controlled = controlledOpen !== undefined;
    const open = controlled ? controlledOpen : innerOpen;
    const setOpen = (next: boolean) => {
        setInnerOpen(next);
        onOpenChange?.(next);
    };
    const [search, setSearch] = useState("");
    const [editingId, setEditingId] = useState<number | null>(null);
    const [editName, setEditName] = useState("");
    const [editError, setEditError] = useState<string | null>(null);
    const [saving, setSaving] = useState(false);
    const [toDelete, setToDelete] = useState<CostSharePerson | null>(null);

    const visible = filterCostDescriptions(items, search);

    useEffect(() => {
        if (!open) return;
        refresh();
    }, [open, refresh]);

    const handleOpenChange = (next: boolean) => {
        setOpen(next);
        if (!next) {
            setSearch("");
            cancelEdit();
        }
    };

    const startEdit = (item: CostSharePerson) => {
        setEditingId(item.id);
        setEditName(item.name);
        setEditError(null);
    };

    const cancelEdit = () => {
        setEditingId(null);
        setEditName("");
        setEditError(null);
    };

    const saveEdit = async (item: CostSharePerson) => {
        const name = cleanCostDescriptionName(editName);
        if (!name) {
            setEditError("Informe um nome.");
            return;
        }
        if (name === item.name) {
            cancelEdit();
            return;
        }
        setSaving(true);
        try {
            await rename(item.id, name);
            invalidateData("costs", "financial-balance");
            cancelEdit();
        } catch (error) {
            setEditError(getApiErrorMessage(error, "Não foi possível renomear a pessoa."));
        } finally {
            setSaving(false);
        }
    };

    return (
        <Dialog open={open} onOpenChange={handleOpenChange}>
            {!controlled && (
                <DialogTrigger asChild>
                    <Button variant="outline" className="gap-2">
                        <Users className="w-4 h-4" /> Gerenciar Pessoas
                    </Button>
                </DialogTrigger>
            )}
            <DialogContent className="max-w-2xl">
                <DialogHeader>
                    <DialogTitle>Gerenciar Pessoas</DialogTitle>
                    <DialogDescription>
                        Pessoas com quem você divide gastos. Renomear atualiza todas as divisões; só é possível excluir pessoas sem custos vinculados.
                    </DialogDescription>
                </DialogHeader>

                <div className="relative">
                    <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                        aria-label="Buscar pessoa"
                        placeholder="Buscar pessoa"
                        className="pl-8"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                    />
                </div>

                <div className="max-h-96 overflow-y-auto rounded-md border divide-y">
                    {loading && !loaded && (
                        <div className="flex justify-center py-8">
                            <Loader2 className="h-6 w-6 animate-spin text-gray-400" />
                        </div>
                    )}
                    {loaded && visible.length === 0 && (
                        <p className="py-8 text-center text-sm text-muted-foreground">
                            {items.length === 0 ? "Nenhuma pessoa cadastrada. Elas são criadas ao dividir um gasto." : "Nenhuma pessoa encontrada."}
                        </p>
                    )}
                    {visible.map((item) => (
                        <div key={item.id} className="flex items-start gap-3 px-3 py-2">
                            {editingId === item.id ? (
                                <>
                                    <div className="flex-1 space-y-1">
                                        <Input
                                            autoFocus
                                            aria-label={`Novo nome para ${item.name}`}
                                            value={editName}
                                            disabled={saving}
                                            onChange={(e) => { setEditName(e.target.value); setEditError(null); }}
                                            onKeyDown={(e) => {
                                                if (e.key === "Enter") { e.preventDefault(); saveEdit(item); }
                                                if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); cancelEdit(); }
                                            }}
                                        />
                                        <FieldError message={editError} />
                                    </div>
                                    <Button size="icon" variant="ghost" aria-label="Salvar" onClick={() => saveEdit(item)} disabled={saving}>
                                        {saving
                                            ? <Loader2 className="w-4 h-4 animate-spin" />
                                            : <Check className="w-4 h-4 text-green-600 dark:text-green-400" />}
                                    </Button>
                                    <Button size="icon" variant="ghost" aria-label="Cancelar" onClick={cancelEdit} disabled={saving}>
                                        <X className="w-4 h-4 text-red-600 dark:text-red-400" />
                                    </Button>
                                </>
                            ) : (
                                <>
                                    <div className="flex-1 min-w-0 py-1.5">
                                        <p className="truncate text-sm font-medium">{item.name}</p>
                                        <p className="text-xs text-muted-foreground">{usageLabel(item.usageCount)}</p>
                                    </div>
                                    <Button size="icon" variant="ghost" aria-label={`Renomear ${item.name}`} onClick={() => startEdit(item)}>
                                        <Pencil className="w-4 h-4" />
                                    </Button>
                                    <Button size="icon" variant="ghost" aria-label={`Excluir ${item.name}`} onClick={() => setToDelete(item)}>
                                        <Trash2 className="w-4 h-4 text-red-500 dark:text-red-400" />
                                    </Button>
                                </>
                            )}
                        </div>
                    ))}
                </div>

                <ConfirmDialog
                    open={!!toDelete}
                    title={`Excluir "${toDelete?.name ?? ""}"?`}
                    description={toDelete && toDelete.usageCount > 0
                        ? `Esta pessoa está em ${usageLabel(toDelete.usageCount)} e não poderá ser excluída enquanto estiver vinculada.`
                        : "Esta ação não pode ser desfeita."}
                    confirmLabel="Excluir"
                    onCancel={() => setToDelete(null)}
                    onConfirm={async () => {
                        if (toDelete) await remove(toDelete.id);
                    }}
                />
            </DialogContent>
        </Dialog>
    );
}
