// Endereços do app (ADR-0001): ele vive em /conta/ no mesmo domínio da SPA principal, que fica na raiz. Cada aba tem o
// seu endereço, para a SPA principal abrir direto uma delas (ex.: /conta/cartoes).

/** `/conta/`, o `base` do vite.config.ts. */
export const BASE_PATH: string = import.meta.env.BASE_URL;

/** A SPA principal (budgetplus.web), na raiz do mesmo domínio. */
export const MAIN_APP_PATH = '/';

export type Page = 'profile' | 'accounts' | 'cards';

const SLUGS: Record<Page, string> = {
  profile: 'perfil',
  accounts: 'contas',
  cards: 'cartoes',
};

export const pathOf = (page: Page): string => `${BASE_PATH}${SLUGS[page]}`;

/** A aba de um endereço, ou `null` se ele não for de nenhuma (a raiz /conta/, o callback, um endereço errado). */
export function pageFromPath(path: string): Page | null {
  const slug = path.startsWith(BASE_PATH) ? path.slice(BASE_PATH.length).replace(/\/+$/, '') : null;
  const found = (Object.keys(SLUGS) as Page[]).find((p) => SLUGS[p] === slug);
  return found ?? null;
}
