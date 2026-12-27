import { ArrowLeftRight, Calculator, CalendarRange, CircleDollarSign, CreditCard, FolderTree, LayoutDashboard, LucideIcon, PieChart, PiggyBank, Tags, UserCircle } from "lucide-react";
import { CATEGORIZATION_RULES_ROUTE } from "@/components/description-mappings/routes";

export interface NavItem {
    href: string;
    label: string;
    shortLabel: string;
    icon: LucideIcon;
    rail?: boolean;
}

export interface NavSection {
    title?: string;
    items: NavItem[];
}

export const NAV_SECTIONS: NavSection[] = [
    {
        items: [
            { href: "/", label: "Dashboard", shortLabel: "Início", icon: LayoutDashboard, rail: true },
            { href: "/receivables", label: "A Receber", shortLabel: "Receber", icon: CircleDollarSign, rail: true },
            { href: "/cost-analytics", label: "Análise de Custos", shortLabel: "Análise", icon: PieChart, rail: true },
            { href: "/cost-categories", label: "Gastos por Categoria", shortLabel: "Categorias", icon: FolderTree, rail: true },
            { href: "/annual-report", label: "Relatório do Ano", shortLabel: "Ano", icon: CalendarRange, rail: true },
            { href: "/goals", label: "Metas", shortLabel: "Metas", icon: PiggyBank, rail: true }
        ]
    },
    {
        title: "Ferramentas",
        items: [
            { href: "/simulator", label: "Simulador CLT × PJ", shortLabel: "CLT×PJ", icon: Calculator, rail: true }
        ]
    },
    {
        title: "Cartão de Crédito",
        items: [
            { href: "/credit-card", label: "Discriminação da Fatura", shortLabel: "Cartão", icon: CreditCard, rail: true },
            { href: CATEGORIZATION_RULES_ROUTE, label: "Categorização", shortLabel: "Regras", icon: Tags, rail: true }
        ]
    },
    {
        title: "Conta",
        items: [
            { href: "/sync", label: "Sincronizar com o celular", shortLabel: "Sync", icon: ArrowLeftRight, rail: true },
            { href: "/profile", label: "Meu Perfil", shortLabel: "Perfil", icon: UserCircle }
        ]
    }
];

export const RAIL_ITEMS = NAV_SECTIONS.flatMap(section => section.items).filter(item => item.rail);

export function isActiveRoute(pathname: string, href: string) {
    return pathname === href;
}
