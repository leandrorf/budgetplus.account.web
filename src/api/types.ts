export interface Account {
  id: string;
  name: string;
  scope: 'Personal' | 'Business';
  taxId: string | null;
  currency: string;
  isActive: boolean;
  createdAtUtc: string;
  /** INV-13: saldo informado no fim do dia `openingBalanceOn` (`yyyy-MM-dd`); nulo = sem saldo. */
  openingBalance: number | null;
  openingBalanceOn: string | null;
  /** ADR-0004 do budgetplus.account.api: código COMPE do banco; nulo = sem banco. */
  bankCode: string | null;
  /** Nome oficial do banco; nulo sem banco ou com um código que saiu do catálogo. */
  bankName: string | null;
}

/** ADR-0004: um banco do catálogo do Banco Central (`GET /banks`). */
export interface Bank {
  /** Código COMPE, 3 dígitos. */
  code: string;
  ispb: string;
  name: string;
  shortName: string;
}

export interface CreditCard {
  id: string;
  accountId: string;
  label: string;
  brand: string;
  lastFourDigits: string;
  creditLimit: number;
  /** CYC-3: fechamento e vencimento do ciclo de hoje. */
  closingDay: number;
  dueDay: number;
  isActive: boolean;
  createdAtUtc: string;
  /** CYC-3: todos os ciclos, com vigência (`fromDueMonth` nulo = o da criação, desde sempre). */
  cycles?: CardCycle[];
}

/** CYC-3 (ADR-0012): um ciclo do cartão valendo a partir da fatura que vence em `fromDueMonth` (`yyyy-MM`). */
export interface CardCycle {
  fromDueMonth: string | null;
  closingDay: number;
  dueDay: number;
}

/** PRF-1 (ADR-0002 do budgetplus.account.api): perfil da pessoa; `updatedAtUtc` nulo = ainda nao salvo. */
export interface UserProfile {
  fullName: string | null;
  /** Os 11 digitos, sem mascara. */
  cpf: string | null;
  /** ISO 4217, padrao BRL. */
  defaultCurrency: string;
  updatedAtUtc: string | null;
}
