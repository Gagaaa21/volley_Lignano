import { SegmentedLinks } from "@/components/ui/Segmented";
import { CATEGORY_LABELS } from "@/lib/category";
import type { Category } from "@/lib/types";

const OPTIONS: { value: "all" | Category; label: string }[] = [
  { value: "all", label: "Tutti" },
  { value: "U14", label: CATEGORY_LABELS.U14 },
  { value: "U15", label: CATEGORY_LABELS.U15 },
];

/** `vista`: la scheda del sito su cui si sta (Classifica, Bilancio); senza, il calendario del mese `month`. */
export function CategoryFilter({ active, month, vista }: { active: "all" | Category; month?: string; vista?: string }) {
  const href = (cat?: Category) => {
    const params = new URLSearchParams();
    if (vista) params.set("vista", vista);
    else if (month) params.set("month", month);
    if (cat) params.set("cat", cat);
    const query = params.toString();
    return query ? `/?${query}` : "/";
  };
  return (
    <SegmentedLinks
      ariaLabel="Filtra per categoria"
      dataTour="public-category-filter"
      stretch
      transitionName="seg-pill"
      items={OPTIONS.map((opt) => ({
        href: opt.value === "all" ? href() : href(opt.value),
        label: opt.label,
        active: active === opt.value,
      }))}
    />
  );
}
