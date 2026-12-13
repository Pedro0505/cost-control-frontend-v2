"use client";

import { useEffect, useState } from "react";
import { ManagerDialogProps } from "@/components/costs/manager-dialog";
import { Check, FolderTree, Loader2, Pencil, Plus, Search, Trash2, X } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/shadcn/ui/dialog";
import { Button } from "@/shadcn/ui/button";
import { Input } from "@/shadcn/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/shadcn/ui/select";
import { ConfirmDialog } from "@/components/forms/ConfirmDialog";
import { FieldError } from "@/components/forms/FieldError";
import { useCostCategories } from "@/hooks/use-cost-categories";
import { refreshCostDescriptions, useCostDescriptions } from "@/hooks/use-cost-descriptions";
import { invalidateData } from "@/lib/data-invalidation";
import { cn } from "@/lib/utils";
import { costCategoryService } from "@/services/cost-category";
import { CostCategory } from "@/types/cost-category";
import { cleanCostDescriptionName, filterCostDescriptions, findEquivalentCostDescription } from "@/utils/cost-description-utils";
import { costCountLabel, descriptionCountLabel } from "@/utils/cost-category-utils";
import { getApiErrorMessage } from "@/utils/error-handler";

type Tab = "categories" | "descriptions";
const NONE = "__none";

export function CostCategoryManagerDialog({ open: controlledOpen, onOpenChange }: ManagerDialogProps = {}) {
    const categories = useCostCategories();
    const descriptions = useCostDescriptions();
    const [innerOpen, setInnerOpen] = useState(false);
    const controlled = controlledOpen !== undefined;
    const open = controlled ? controlledOpen : innerOpen;
    const setOpen = (next: boolean) => {
        setInnerOpen(next);
        onOpenChange?.(next);
    };
    const [tab, setTab] = useState<Tab>("categories");
    const [newName, setNewName] = useState("");
    const [creating, setCreating] = useState(false);
    const [createError, setCreateError] = useState<string | null>(null);
    const [editingId, setEditingId] = useState<number | null>(null);
    const [editName, setEditName] = useState("");
    const [editError, setEditError] = useState<string | null>(null);
    const [saving, setSaving] = useState(false);
    const [toDelete, setToDelete] = useState<CostCategory | null>(null);
    const [search, setSearch] = useState("");
    const [onlyUncategorized, setOnlyUncategorized] = useState(false);
    const [assigningId, setAssigningId] = useState<number | null>(null);

    const visibleDescriptions = filterCostDescriptions(descriptions.items, search)
        .filter(item => !onlyUncategorized || item.costCategoryId === null);
    const uncategorizedCount = descriptions.items.filter(item => item.costCategoryId === null).length;

    const afterChange = () => {
        refreshCostDescriptions();
        categories.refresh();
        invalidateData("costs");
    };

    const { refresh: refreshCategories } = categories;
    const { refresh: refreshDescriptions } = descriptions;

    useEffect(() => {
        if (!open) return;
        refreshCategories();
        refreshDescriptions();
    }, [open, refreshCategories, refreshDescriptions]);

    const handleOpenChange = (next: boolean) => {
        setOpen(next);
        if (!next) {
            setSearch("");
            setNewName("");
            setCreateError(null);
            cancelEdit();
        }
    };

    const handleCreate = async () => {
        const name = cleanCostDescriptionName(newName);
        if (!name) return;
        if (findEquivalentCostDescription(categories.items.map(c => ({ ...c, usageCount: 0 })), name)) {
            setCreateError("Já existe uma categoria com esse nome.");
            return;
        }
        setCreating(true);
        try {
            await categories.create(name);
            setNewName("");
            setCreateError(null);
        } catch (error) {
            setCreateError(getApiErrorMessage(error, "Não foi possível criar a categoria."));
        } finally {
            setCreating(false);
        }
    };

    const startEdit = (item: CostCategory) => {
        setEditingId(item.id);
        setEditName(item.name);
        setEditError(null);
    };

    const cancelEdit = () => {
        setEditingId(null);
        setEditName("");
        setEditError(null);
    };

    const saveEdit = async (item: CostCategory) => {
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
            await categories.rename(item.id, name);
            afterChange();
            cancelEdit();
        } catch (error) {
            setEditError(getApiErrorMessage(error, "Não foi possível renomear a categoria."));
        } finally {
            setSaving(false);
        }
    };

    const assign = async (descriptionId: number, value: string) => {
        setAssigningId(descriptionId);
        try {
            await costCategoryService.assignToDescription(descriptionId, value === NONE ? null : Number(value));
            afterChange();
        } catch {
        } finally {
            setAssigningId(null);
        }
    };

    return (
        <Dialog open={open} onOpenChange={handleOpenChange}>
            {!controlled && (
                <DialogTrigger asChild>
                    <Button variant="outline" className="gap-2">
                        <FolderTree className="w-4 h-4" /> Gerenciar Categorias
                    </Button>
                </DialogTrigger>
            )}
            <DialogContent className="max-w-2xl">
                <DialogHeader>
                    <DialogTitle>Gerenciar Categorias</DialogTitle>
                    <DialogDescription>
                        A categoria fica na descrição do custo: todos os meses com a mesma descrição usam a mesma categoria.
                        Excluir uma categoria apenas remove ela dos custos, que ficam sem categoria.
                    </DialogDescription>
                </DialogHeader>

                <div className="inline-flex w-fit rounded-lg border bg-muted/40 p-1 text-sm" role="tablist">
                    {([
                        ["categories", `Categorias (${categories.items.length})`],
                        ["descriptions", `Descrições${uncategorizedCount > 0 ? ` · ${uncategorizedCount} sem categoria` : ""}`]
                    ] as [Tab, string][]).map(([value, label]) => (
                        <button
                            key={value}
                            type="button"
                            role="tab"
                            aria-selected={tab === value}
                            onClick={() => setTab(value)}
                            className={cn(
                                "rounded-md px-3 py-1.5 font-medium transition-colors",
                                tab === value ? "bg-card shadow-sm text-foreground" : "text-muted-foreground hover:text-foreground"
                            )}
                        >
                            {label}
                        </button>
                    ))}
                </div>

                {tab === "categories" ? (
                    <>
                        <div className="space-y-1">
                            <div className="flex gap-2">
                                <Input
                                    aria-label="Nova categoria"
                                    placeholder="Nova categoria"
                                    value={newName}
                                    disabled={creating}
                                    onChange={(e) => { setNewName(e.target.value); setCreateError(null); }}
                                    onKeyDown={(e) => {
                                        if (e.key === "Enter") { e.preventDefault(); handleCreate(); }
                                    }}
                                />
                                <Button onClick={handleCreate} disabled={creating || !newName.trim()} className="gap-2">
                                    {creating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
                                    Criar
                                </Button>
                            </div>
                            <FieldError message={createError} />
                        </div>

                        <div className="max-h-96 overflow-y-auto rounded-md border divide-y">
                            {categories.loading && !categories.loaded && (
                                <div className="flex justify-center py-8">
                                    <Loader2 className="h-6 w-6 animate-spin text-gray-400" />
                                </div>
                            )}
                            {categories.loaded && categories.items.length === 0 && (
                                <p className="py-8 text-center text-sm text-muted-foreground">Nenhuma categoria cadastrada.</p>
                            )}
                            {categories.items.map((item) => (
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
                                                <p className="text-xs text-muted-foreground">
                                                    {descriptionCountLabel(item.descriptionCount)} · {costCountLabel(item.costCount)}
                                                </p>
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
                    </>
                ) : (
                    <>
                        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                            <div className="relative flex-1">
                                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                                <Input
                                    aria-label="Buscar descrição"
                                    placeholder="Buscar descrição"
                                    className="pl-8"
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                />
                            </div>
                            <label className="flex cursor-pointer items-center gap-2 text-sm text-muted-foreground">
                                <input
                                    type="checkbox"
                                    className="h-4 w-4 accent-indigo-600"
                                    checked={onlyUncategorized}
                                    onChange={(e) => setOnlyUncategorized(e.target.checked)}
                                />
                                Só sem categoria
                            </label>
                        </div>

                        <div className="max-h-96 overflow-y-auto rounded-md border divide-y">
                            {descriptions.loaded && visibleDescriptions.length === 0 && (
                                <p className="py-8 text-center text-sm text-muted-foreground">Nenhuma descrição encontrada.</p>
                            )}
                            {visibleDescriptions.map((item) => (
                                <div key={item.id} className="flex items-center gap-3 px-3 py-2">
                                    <div className="flex-1 min-w-0">
                                        <p className="truncate text-sm font-medium">{item.name}</p>
                                        <p className="text-xs text-muted-foreground">{costCountLabel(item.usageCount)}</p>
                                    </div>
                                    {assigningId === item.id && <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />}
                                    <Select
                                        value={item.costCategoryId ? String(item.costCategoryId) : NONE}
                                        disabled={assigningId === item.id}
                                        onValueChange={(value) => assign(item.id, value)}
                                    >
                                        <SelectTrigger className="h-9 w-[200px]" aria-label={`Categoria de ${item.name}`}>
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value={NONE}>Sem categoria</SelectItem>
                                            {categories.items.map(category => (
                                                <SelectItem key={category.id} value={String(category.id)}>{category.name}</SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>
                            ))}
                        </div>
                    </>
                )}

                <ConfirmDialog
                    open={!!toDelete}
                    title={`Excluir "${toDelete?.name ?? ""}"?`}
                    description={toDelete && toDelete.costCount > 0
                        ? `A categoria será removida de ${descriptionCountLabel(toDelete.descriptionCount)} (${costCountLabel(toDelete.costCount)}), que ficarão sem categoria. Os custos não são apagados.`
                        : "Esta ação não pode ser desfeita."}
                    confirmLabel="Excluir"
                    onCancel={() => setToDelete(null)}
                    onConfirm={async () => {
                        if (!toDelete) return;
                        await categories.remove(toDelete.id);
                        afterChange();
                    }}
                />
            </DialogContent>
        </Dialog>
    );
}
