import { CalendarPlus, MoreHorizontal, Pencil, Trash2 } from "lucide-react";
import { Button } from "@/shadcn/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/shadcn/ui/dropdown-menu";

type Props = {
    onEdit: () => void;
    onExport: () => void;
    onDelete: () => void;
    onDeleteFollowing?: () => void;
};

export function CostRowActions({ onEdit, onExport, onDelete, onDeleteFollowing }: Props) {
    return (
        <div className="inline-flex items-center gap-1">
            <Button size="icon" variant="ghost" className="h-8 w-8" aria-label="Editar" title="Editar" onClick={onEdit}>
                <Pencil className="w-4 h-4" />
            </Button>
            <DropdownMenu>
                <DropdownMenuTrigger asChild>
                    <Button size="icon" variant="ghost" className="h-8 w-8" aria-label="Mais ações" title="Mais ações">
                        <MoreHorizontal className="w-4 h-4" />
                    </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                    <DropdownMenuItem onSelect={onExport} className="gap-2">
                        <CalendarPlus className="w-4 h-4" />
                        Exportar para outros meses
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                        onSelect={onDelete}
                        className="gap-2 text-red-600 focus:text-red-600 dark:text-red-400 dark:focus:text-red-400"
                    >
                        <Trash2 className="w-4 h-4" />
                        {onDeleteFollowing ? "Excluir só esta parcela" : "Excluir"}
                    </DropdownMenuItem>
                    {onDeleteFollowing && (
                        <DropdownMenuItem
                            onSelect={onDeleteFollowing}
                            className="gap-2 text-red-600 focus:text-red-600 dark:text-red-400 dark:focus:text-red-400"
                        >
                            <Trash2 className="w-4 h-4" />
                            Excluir esta e as próximas
                        </DropdownMenuItem>
                    )}
                </DropdownMenuContent>
            </DropdownMenu>
        </div>
    );
}
