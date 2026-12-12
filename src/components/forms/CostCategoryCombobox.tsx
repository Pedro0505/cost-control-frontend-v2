"use client";

import { useMemo } from "react";
import { X } from "lucide-react";
import { useCostCategories } from "@/hooks/use-cost-categories";
import { CatalogCombobox, CatalogComboboxBaseProps, CatalogComboboxTexts } from "@/components/forms/CatalogCombobox";
import { descriptionCountLabel, EMPTY_COST_CATEGORY, toCategoryCatalogEntries } from "@/utils/cost-category-utils";

const TEXTS: CatalogComboboxTexts = {
    placeholder: "Sem categoria",
    loading: "Carregando categorias...",
    empty: "Nenhuma categoria cadastrada. Digite para criar uma nova.",
    listLabel: "Categorias",
    createLabel: (name) => `Criar categoria "${name}"`,
    usageLabel: descriptionCountLabel
};

export function CostCategoryCombobox(props: CatalogComboboxBaseProps) {
    const { items, loading, loaded, create } = useCostCategories();
    const entries = useMemo(() => toCategoryCatalogEntries(items), [items]);
    const hasValue = !!props.value.name.trim();

    return (
        <div className="relative w-full">
            <CatalogCombobox
                {...props}
                items={entries}
                loading={loading}
                loaded={loaded}
                texts={TEXTS}
                onCreate={async (name) => {
                    const created = await create(name);
                    return { id: created.id, name: created.name, usageCount: created.descriptionCount };
                }}
            />
            {hasValue && !props.disabled && (
                <button
                    type="button"
                    aria-label="Remover categoria"
                    title="Remover categoria"
                    onClick={() => props.onChange(EMPTY_COST_CATEGORY)}
                    className="absolute right-7 top-1/2 -translate-y-1/2 rounded p-0.5 text-muted-foreground hover:text-foreground"
                >
                    <X className="h-3.5 w-3.5" />
                </button>
            )}
        </div>
    );
}
