"use client";

import { useCostSharePeople } from "@/hooks/use-cost-share-people";
import { CatalogCombobox, CatalogComboboxBaseProps, CatalogComboboxTexts } from "@/components/forms/CatalogCombobox";

const TEXTS: CatalogComboboxTexts = {
    placeholder: "Selecione ou digite um nome",
    loading: "Carregando pessoas...",
    empty: "Nenhuma pessoa cadastrada. Digite um nome para adicionar.",
    listLabel: "Pessoas",
    createLabel: (name) => `Adicionar "${name}" como nova pessoa`
};

export function CostSharePersonCombobox(props: CatalogComboboxBaseProps) {
    const { items, loading, loaded } = useCostSharePeople();
    return <CatalogCombobox {...props} items={items} loading={loading} loaded={loaded} texts={TEXTS} />;
}
