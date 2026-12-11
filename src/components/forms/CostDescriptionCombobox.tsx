"use client";

import { useCostDescriptions } from "@/hooks/use-cost-descriptions";
import { CatalogCombobox, CatalogComboboxBaseProps, CatalogComboboxTexts } from "@/components/forms/CatalogCombobox";

const TEXTS: CatalogComboboxTexts = {
    placeholder: "Selecione ou digite uma descrição",
    loading: "Carregando descrições...",
    empty: "Nenhuma descrição cadastrada. Digite para criar uma nova.",
    listLabel: "Descrições",
    createLabel: (name) => `Criar "${name}"`
};

export function CostDescriptionCombobox(props: CatalogComboboxBaseProps) {
    const { items, loading, loaded, create } = useCostDescriptions();
    return <CatalogCombobox {...props} items={items} loading={loading} loaded={loaded} texts={TEXTS} onCreate={create} />;
}
