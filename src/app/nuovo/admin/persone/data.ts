import { ROLES } from "../roles";

/** ANTEPRIMA: persone di ESEMPIO (nessun nome vero). Servono a mostrare come si leggono ruoli, squadre ed eccezioni. */
export interface Person {
  id: string;
  label: string;
  roles: string[];
  teams: string[];
  categories: string[];
  exceptions: { res: string; act: string; effect: "concedi" | "nega"; note: string }[];
  migrated?: boolean;
}

export const PEOPLE: Person[] = [
  { id: "1", label: "Persona 1", roles: ["allenatore"], teams: ["U14·U15"], categories: ["U15"], exceptions: [], migrated: true },
  { id: "2", label: "Persona 2", roles: ["allenatore"], teams: ["U14·U15"], categories: ["U14"], exceptions: [{ res: "Test fisici", act: "Vedere", effect: "concedi", note: "Solo per la sua categoria" }] },
  { id: "3", label: "Persona 3", roles: ["viceallenatore"], teams: ["U14·U15"], categories: ["U15"], exceptions: [] },
  { id: "4", label: "Persona 4", roles: ["preparatore", "allenatore"], teams: ["U14·U15"], categories: ["U14", "U15"], exceptions: [{ res: "Scout", act: "Esportare", effect: "nega", note: "Solo vedere, mai esportare" }] },
  { id: "5", label: "Persona 5", roles: ["respmini"], teams: ["Minivolley"], categories: [], exceptions: [] },
  { id: "6", label: "Persona 6", roles: ["segreteria"], teams: ["U14·U15", "Minivolley"], categories: ["U14", "U15"], exceptions: [] },
  { id: "7", label: "Persona 7", roles: ["dirigente"], teams: ["U14·U15", "Minivolley"], categories: ["U14", "U15"], exceptions: [] },
  { id: "8", label: "Persona 8", roles: ["presidente"], teams: ["U14·U15", "Minivolley"], categories: ["U14", "U15"], exceptions: [] },
  { id: "9", label: "Persona 9", roles: ["collaboratore"], teams: ["U14·U15"], categories: ["U15"], exceptions: [] },
  { id: "10", label: "Persona 10", roles: ["allenatore", "respmini"], teams: ["U14·U15", "Minivolley"], categories: ["U15"], exceptions: [] },
];

export const roleName = (id: string) => ROLES.find((r) => r.id === id)?.name ?? id;
export const peopleWith = (roleId: string) => PEOPLE.filter((p) => p.roles.includes(roleId)).length;
