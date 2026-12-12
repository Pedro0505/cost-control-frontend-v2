"use client";

import { CSSProperties, KeyboardEvent, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Check, ChevronsUpDown, Loader2, Plus } from "lucide-react";
import { cn } from "@/lib/utils";
import {
    CatalogEntry,
    cleanCostDescriptionName,
    filterCostDescriptions,
    findEquivalentCostDescription
} from "@/utils/cost-description-utils";

export interface CatalogSelection {
    id: number | null;
    name: string;
}

export interface CatalogComboboxTexts {
    placeholder: string;
    loading: string;
    empty: string;
    listLabel: string;
    createLabel: (name: string) => string;
    usageLabel?: (count: number) => string;
}

type Option =
    | { kind: "existing"; item: CatalogEntry }
    | { kind: "create"; name: string };

export interface CatalogComboboxBaseProps {
    id?: string;
    value: CatalogSelection;
    onChange: (value: CatalogSelection) => void;
    invalid?: boolean;
    disabled?: boolean;
    placeholder?: string;
    className?: string;
    "aria-label"?: string;
}

interface Props extends CatalogComboboxBaseProps {
    items: CatalogEntry[];
    loading: boolean;
    loaded: boolean;
    texts: CatalogComboboxTexts;
    onCreate?: (name: string) => Promise<CatalogEntry>;
}

const POPUP_MAX_HEIGHT = 288;
const HIDDEN_POPUP: CSSProperties = { position: "fixed", top: 0, left: 0, visibility: "hidden" };

export function CatalogCombobox({
    id,
    value,
    onChange,
    invalid,
    disabled,
    placeholder,
    className,
    "aria-label": ariaLabel,
    items,
    loading,
    loaded,
    texts,
    onCreate
}: Props) {
    const listboxId = useId();
    const inputRef = useRef<HTMLInputElement>(null);
    const popupRef = useRef<HTMLDivElement>(null);
    const [open, setOpen] = useState(false);
    const [filtering, setFiltering] = useState(false);
    const [activeIndex, setActiveIndex] = useState(-1);
    const [creating, setCreating] = useState(false);
    const [popupStyle, setPopupStyle] = useState<CSSProperties>({});

    const cleanedText = cleanCostDescriptionName(value.name);

    const options = useMemo<Option[]>(() => {
        const matches = filterCostDescriptions(items, filtering ? value.name : "");
        const result: Option[] = matches.map(item => ({ kind: "existing", item }));
        if (cleanedText && !findEquivalentCostDescription(items, cleanedText)) {
            result.push({ kind: "create", name: cleanedText });
        }
        return result;
    }, [items, filtering, value.name, cleanedText]);

    const active = activeIndex < options.length ? activeIndex : -1;
    const optionId = (index: number) => `${listboxId}-option-${index}`;

    useLayoutEffect(() => {
        if (!open) return;
        const update = () => {
            const input = inputRef.current;
            if (!input) return;
            const rect = input.getBoundingClientRect();
            const spaceBelow = window.innerHeight - rect.bottom;
            const placeAbove = spaceBelow < POPUP_MAX_HEIGHT && rect.top > spaceBelow;
            setPopupStyle({
                position: "fixed",
                visibility: "visible",
                left: rect.left,
                width: Math.max(rect.width, 240),
                ...(placeAbove
                    ? { bottom: window.innerHeight - rect.top + 4 }
                    : { top: rect.bottom + 4 })
            });
        };
        update();
        window.addEventListener("resize", update);
        window.addEventListener("scroll", update, true);
        return () => {
            window.removeEventListener("resize", update);
            window.removeEventListener("scroll", update, true);
        };
    }, [open]);

    useEffect(() => {
        if (!open || active < 0 || popupStyle.position !== "fixed") return;
        const container = popupRef.current;
        const option = document.getElementById(`${listboxId}-option-${active}`);
        if (!container || !option) return;
        const top = option.offsetTop;
        const bottom = top + option.offsetHeight;
        if (top < container.scrollTop) container.scrollTop = top;
        else if (bottom > container.scrollTop + container.clientHeight) container.scrollTop = bottom - container.clientHeight;
    }, [open, active, listboxId, popupStyle]);

    const openList = () => {
        if (disabled || open) return;
        const searching = value.id === null && !!cleanedText;
        setFiltering(searching);
        setActiveIndex(searching ? -1 : items.findIndex(item => item.id === value.id));
        setOpen(true);
    };

    const closeList = () => {
        setOpen(false);
        setPopupStyle({});
        setFiltering(false);
        setActiveIndex(-1);
    };

    const select = async (option: Option) => {
        if (option.kind === "existing") {
            onChange({ id: option.item.id, name: option.item.name });
            closeList();
            return;
        }
        if (!onCreate) {
            onChange({ id: null, name: option.name });
            closeList();
            return;
        }
        if (creating) return;
        setCreating(true);
        try {
            const created = await onCreate(option.name);
            onChange({ id: created.id, name: created.name });
            closeList();
        } catch {
        } finally {
            setCreating(false);
        }
    };

    const move = (delta: number) => {
        if (!open) {
            openList();
            return;
        }
        if (options.length === 0) return;
        setActiveIndex(current => {
            if (current < 0 || current >= options.length) return delta > 0 ? 0 : options.length - 1;
            return (current + delta + options.length) % options.length;
        });
    };

    const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
        switch (event.key) {
            case "ArrowDown":
                event.preventDefault();
                move(1);
                break;
            case "ArrowUp":
                event.preventDefault();
                move(-1);
                break;
            case "Home":
                if (open && options.length) {
                    event.preventDefault();
                    setActiveIndex(0);
                }
                break;
            case "End":
                if (open && options.length) {
                    event.preventDefault();
                    setActiveIndex(options.length - 1);
                }
                break;
            case "Enter":
                if (open && active >= 0) {
                    event.preventDefault();
                    select(options[active]);
                }
                break;
            case "Escape":
                if (open) {
                    event.preventDefault();
                    event.stopPropagation();
                    closeList();
                }
                break;
            case "Tab":
                closeList();
                break;
        }
    };

    const handleBlur = () => {
        if (creating) return;
        if (value.id === null && cleanedText) {
            const equivalent = findEquivalentCostDescription(items, cleanedText);
            if (equivalent) onChange({ id: equivalent.id, name: equivalent.name });
        }
        closeList();
    };

    const showLoading = loading && !loaded;

    return (
        <div className={cn("relative w-full", className)}>
            <input
                ref={inputRef}
                id={id}
                type="text"
                role="combobox"
                autoComplete="off"
                aria-label={ariaLabel}
                aria-autocomplete="list"
                aria-expanded={open}
                aria-controls={listboxId}
                aria-activedescendant={open && active >= 0 ? optionId(active) : undefined}
                aria-invalid={invalid || undefined}
                disabled={disabled}
                placeholder={placeholder ?? texts.placeholder}
                value={value.name}
                onFocus={openList}
                onClick={openList}
                onBlur={handleBlur}
                onKeyDown={handleKeyDown}
                onChange={(event) => {
                    onChange({ id: null, name: event.target.value });
                    setFiltering(true);
                    setActiveIndex(-1);
                    setOpen(true);
                }}
                className={cn(
                    "flex h-9 w-full rounded-md border border-input bg-transparent pl-3 pr-8 py-1 text-base shadow-sm transition-colors placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 md:text-sm",
                    invalid && "border-red-500 focus-visible:ring-red-500"
                )}
            />
            <ChevronsUpDown
                aria-hidden="true"
                className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
            />

            {open && createPortal(
                <div
                    ref={popupRef}
                    style={{ ...(popupStyle.position ? popupStyle : HIDDEN_POPUP), maxHeight: POPUP_MAX_HEIGHT }}
                    className="z-[60] overflow-y-auto rounded-md border bg-popover p-1 text-popover-foreground shadow-md"
                    onMouseDown={(event) => event.preventDefault()}
                >
                    {showLoading && (
                        <div className="flex items-center gap-2 px-2 py-1.5 text-sm text-muted-foreground">
                            <Loader2 className="h-4 w-4 animate-spin" /> {texts.loading}
                        </div>
                    )}
                    {!showLoading && options.length === 0 && (
                        <div className="px-2 py-1.5 text-sm text-muted-foreground">
                            {texts.empty}
                        </div>
                    )}
                    <ul id={listboxId} role="listbox" aria-label={ariaLabel ?? texts.listLabel}>
                        {options.map((option, index) => {
                            const isActive = index === active;
                            if (option.kind === "create") {
                                return (
                                    <li
                                        key="__create"
                                        id={optionId(index)}
                                        role="option"
                                        aria-selected={false}
                                        aria-disabled={creating || undefined}
                                        onMouseEnter={() => setActiveIndex(index)}
                                        onClick={() => select(option)}
                                        className={cn(
                                            "flex cursor-pointer items-center gap-2 rounded-sm px-2 py-1.5 text-sm text-primary",
                                            index > 0 && "mt-1 border-t pt-2",
                                            isActive && "bg-accent"
                                        )}
                                    >
                                        {creating
                                            ? <Loader2 className="h-4 w-4 shrink-0 animate-spin" />
                                            : <Plus className="h-4 w-4 shrink-0" />}
                                        <span className="truncate">{texts.createLabel(option.name)}</span>
                                    </li>
                                );
                            }
                            const selected = option.item.id === value.id;
                            return (
                                <li
                                    key={option.item.id}
                                    id={optionId(index)}
                                    role="option"
                                    aria-selected={selected}
                                    onMouseEnter={() => setActiveIndex(index)}
                                    onClick={() => select(option)}
                                    className={cn(
                                        "flex cursor-pointer items-center gap-2 rounded-sm px-2 py-1.5 text-sm",
                                        isActive && "bg-accent text-accent-foreground"
                                    )}
                                >
                                    <Check className={cn("h-4 w-4 shrink-0", selected ? "opacity-100" : "opacity-0")} />
                                    <span className="flex-1 truncate">{option.item.name}</span>
                                    <span className="shrink-0 text-xs text-muted-foreground">
                                        {texts.usageLabel
                                            ? texts.usageLabel(option.item.usageCount)
                                            : `${option.item.usageCount} ${option.item.usageCount === 1 ? "uso" : "usos"}`}
                                    </span>
                                </li>
                            );
                        })}
                    </ul>
                </div>,
                document.body
            )}
        </div>
    );
}
