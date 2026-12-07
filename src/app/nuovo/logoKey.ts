/** I loghi veri delle avversarie, per nome: la chiave è `categoria|avversaria`. Solo indirizzi del nostro sito. (File senza dipendenze dal server: lo usano anche i componenti del browser.) */
export type LogoMap = Record<string, string | null>;

export const logoKey = (category: string | null, opponent: string) => `${category ?? ""}|${opponent}`;
