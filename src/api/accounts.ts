import { apiFetch } from './client';
import type { Account, Bank, CreditCard, UserProfile } from './types';

interface CreateAccountInput {
  name: string;
  scope: 'Personal' | 'Business';
  taxId?: string;
  currency?: string;
  /** ADR-0004: código COMPE do banco (opcional). */
  bankCode?: string;
}

interface CreateCreditCardInput {
  accountId: string;
  label: string;
  brand?: string;
  lastFourDigits: string;
  creditLimit: number;
  closingDay: number;
  dueDay: number;
}

export const accountsApi = {
  list: () => apiFetch<Account[]>('/api/accounts'),

  create: (input: CreateAccountInput) =>
    apiFetch<Account>('/api/accounts', { method: 'POST', body: JSON.stringify(input) }),

  remove: (id: string) => apiFetch<void>(`/api/accounts/${id}`, { method: 'DELETE' }),

  /** INV-13: saldo da conta no fim do dia `date` (`yyyy-MM-dd`, hoje ou antes). */
  setOpeningBalance: (id: string, amount: number, date: string) =>
    apiFetch<Account>(`/api/accounts/${id}/opening-balance`, { method: 'PUT', body: JSON.stringify({ amount, date }) }),

  clearOpeningBalance: (id: string) =>
    apiFetch<Account>(`/api/accounts/${id}/opening-balance`, { method: 'DELETE' }),

  /** ADR-0004: catálogo de bancos do Banco Central. */
  banks: () => apiFetch<Bank[]>('/api/banks'),

  /** ADR-0004: define ou troca o banco da conta (código COMPE). */
  setBank: (id: string, bankCode: string) =>
    apiFetch<Account>(`/api/accounts/${id}/bank`, { method: 'PUT', body: JSON.stringify({ bankCode }) }),

  clearBank: (id: string) => apiFetch<Account>(`/api/accounts/${id}/bank`, { method: 'DELETE' }),

  listCards: (accountId?: string) =>
    apiFetch<CreditCard[]>(`/api/credit-cards${accountId ? `?accountId=${accountId}` : ''}`),

  createCard: (input: CreateCreditCardInput) =>
    apiFetch<CreditCard>('/api/credit-cards', { method: 'POST', body: JSON.stringify(input) }),

  removeCard: (id: string) => apiFetch<void>(`/api/credit-cards/${id}`, { method: 'DELETE' }),

  /** CYC-2: corrige nome, bandeira, final e limite (a conta e o ciclo não mudam). */
  editCard: (id: string, input: { label: string; brand: string; lastFourDigits: string; creditLimit: number }) =>
    apiFetch<CreditCard>(`/api/credit-cards/${id}`, { method: 'PUT', body: JSON.stringify(input) }),

  /** CYC-3: troca o ciclo a partir da fatura que vence em `fromDueMonth` (`yyyy-MM`). */
  changeCardCycle: (id: string, input: { closingDay: number; dueDay: number; fromDueMonth: string }) =>
    apiFetch<CreditCard>(`/api/credit-cards/${id}/cycle`, { method: 'PUT', body: JSON.stringify(input) }),

  /** CYC-3: desfaz uma troca de ciclo que ainda não começou. */
  undoCardCycle: (id: string, fromDueMonth: string) =>
    apiFetch<CreditCard>(`/api/credit-cards/${id}/cycle/${fromDueMonth}`, { method: 'DELETE' }),
};

/** PRF-1: o perfil de quem esta logado (GET/PUT /profile/me no servico de contas). */
export const profileApi = {
  get: () => apiFetch<UserProfile>('/api/profile/me'),

  /** Substitui os tres campos: vazio limpa; moeda vazia volta a BRL. */
  save: (input: { fullName: string; cpf: string; defaultCurrency: string }) =>
    apiFetch<UserProfile>('/api/profile/me', { method: 'PUT', body: JSON.stringify(input) }),
};
