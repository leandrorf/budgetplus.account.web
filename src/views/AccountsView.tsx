import { useEffect, useState } from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Typography from '@mui/material/Typography';
import { accountsApi, profileApi } from '../api/accounts';
import { ApiError } from '../api/client';
import type { Account, Bank, UserProfile } from '../api/types';
import {
  BankSelect,
  bankLabel,
  DateField,
  Field,
  MoneyField,
  Notice,
  RowForm,
  ScopeSelect,
  TableBox,
  TaxIdField,
  TextAction,
  formatMoney,
  maskTaxId,
  parseMoney,
  taxIdLabel,
  taxIdValue,
} from '../ui';
import { todayIso } from '../appDate';

export function AccountsView() {
  const [accounts, setAccounts] = useState<Account[]>([]);
  // PRF-1: moeda padrao das contas novas e o CPF que a conta PF pode usar.
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [name, setName] = useState('');
  const [scope, setScope] = useState<'Personal' | 'Business'>('Personal');
  const [taxId, setTaxId] = useState('');
  // ADR-0004 do budgetplus.account.api: catálogo de bancos do Banco Central e o banco da conta nova (opcional).
  const [banks, setBanks] = useState<Bank[]>([]);
  const [bankCode, setBankCode] = useState('');
  const [submitting, setSubmitting] = useState(false);
  // Uma conta por vez tem o banco em edição, na própria linha.
  const [bankFor, setBankFor] = useState<string | null>(null);
  const [bankEdit, setBankEdit] = useState('');
  // INV-13: uma conta por vez tem o saldo em edicao, na propria linha.
  const [balanceFor, setBalanceFor] = useState<string | null>(null);
  const [balanceAmount, setBalanceAmount] = useState('');
  const [balanceDate, setBalanceDate] = useState(today());

  async function load() {
    setLoading(true);
    setError(null);
    try {
      // So a API de contas (ADR-0001): o saldo do dia, calculado no reporting, fica no budgetplus.web. Sem o perfil,
      // a conta nova sai em BRL, como antes.
      const [list, me] = await Promise.all([accountsApi.list(), profileApi.get().catch(() => null)]);
      setAccounts(list);
      setProfile(me);
    } catch (err) {
      setError(messageOf(err));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
    // O catálogo não muda com as contas: carrega uma vez. Sem ele, a conta é criada sem banco, como antes.
    accountsApi.banks().then(setBanks, () => setBanks([]));
  }, []);

  async function handleCreate() {
    setSubmitting(true);
    setError(null);
    try {
      await accountsApi.create({
        name,
        scope,
        taxId: taxIdValue(taxId) || undefined,
        currency: profile?.defaultCurrency,
        bankCode: bankCode || undefined,
      });
      setName('');
      setTaxId('');
      setBankCode('');
      await load();
    } catch (err) {
      setError(messageOf(err));
    } finally {
      setSubmitting(false);
    }
  }

  function startBalance(a: Account) {
    setBalanceFor(a.id);
    setBalanceAmount(a.openingBalance === null ? '' : formatMoney(a.openingBalance));
    setBalanceDate(a.openingBalanceOn ?? today());
    setError(null);
  }

  async function handleSaveBalance() {
    if (!balanceFor) return;
    setError(null);
    try {
      await accountsApi.setOpeningBalance(balanceFor, parseMoney(balanceAmount), balanceDate);
      setBalanceFor(null);
      await load();
    } catch (err) {
      setError(messageOf(err));
    }
  }

  async function handleClearBalance(id: string) {
    setError(null);
    try {
      await accountsApi.clearOpeningBalance(id);
      setBalanceFor(null);
      await load();
    } catch (err) {
      setError(messageOf(err));
    }
  }

  function startBank(a: Account) {
    setBankFor(a.id);
    setBankEdit(a.bankCode ?? '');
    setError(null);
  }

  async function handleSaveBank() {
    if (!bankFor || !bankEdit) return;
    setError(null);
    try {
      await accountsApi.setBank(bankFor, bankEdit);
      setBankFor(null);
      await load();
    } catch (err) {
      setError(messageOf(err));
    }
  }

  async function handleClearBank(id: string) {
    setError(null);
    try {
      await accountsApi.clearBank(id);
      setBankFor(null);
      await load();
    } catch (err) {
      setError(messageOf(err));
    }
  }

  async function handleRemove(id: string) {
    try {
      await accountsApi.remove(id);
      await load();
    } catch (err) {
      setError(messageOf(err));
    }
  }

  return (
    <section>
      <Typography variant="h2" component="h2" sx={{ mb: 2 }}>
        Contas
      </Typography>

      <RowForm onSubmit={() => void handleCreate()} dataCy="account-form">
        <Field dataCy="account-name" label="Nome da conta" value={name} onChange={setName} required />
        {banks.length > 0 && <BankSelect dataCy="account-bank" banks={banks} value={bankCode} onChange={setBankCode} />}
        <ScopeSelect
          dataCy="account-scope"
          value={scope}
          onChange={(v) => {
            const next = v as 'Personal' | 'Business';
            setScope(next);
            // DT-1: a máscara segue o escopo; um CNPJ não cabe no CPF (fica com os 11 primeiros números, sem as letras).
            setTaxId((current) => maskTaxId(current, next === 'Business' ? 'cnpj' : 'cpf'));
          }}
        />
        <TaxIdField
          dataCy="account-taxid"
          label={scope === 'Business' ? 'CNPJ (opcional)' : 'CPF (opcional)'}
          kind={scope === 'Business' ? 'cnpj' : 'cpf'}
          value={taxId}
          onChange={setTaxId}
        />
        {scope === 'Personal' && profile?.cpf && taxIdValue(taxId) !== profile.cpf && (
          <TextAction data-cy="account-taxid-from-profile" onClick={() => setTaxId(profile.cpf!)}>
            usar o CPF do perfil
          </TextAction>
        )}
        <Button data-cy="account-submit" variant="contained" type="submit" disabled={submitting} sx={{ height: 40 }}>
          {submitting ? 'Criando…' : 'Adicionar'}
        </Button>
      </RowForm>

      {error && <Notice severity="error">{error}</Notice>}
      {loading ? (
        <Typography>Carregando…</Typography>
      ) : accounts.length === 0 ? (
        <Typography color="text.secondary">Nenhuma conta ainda.</Typography>
      ) : (
        <TableBox>
          <Table data-cy="accounts-table" sx={{ minWidth: 760 }}>
            <TableHead>
              <TableRow>
                <TableCell>Nome</TableCell>
                <TableCell>Escopo</TableCell>
                <TableCell>Banco</TableCell>
                <TableCell>Documento</TableCell>
                <TableCell>Moeda</TableCell>
                <TableCell title="Saldo informado no fim de um dia: a partir dele o app soma o que entrou e saiu da conta">
                  Saldo informado
                </TableCell>
                <TableCell />
              </TableRow>
            </TableHead>
            <TableBody>
              {accounts.map((a) => (
                <TableRow key={a.id} data-cy="account-row" sx={{ opacity: a.isActive ? 1 : 0.5 }}>
                  <TableCell>{a.name}</TableCell>
                  <TableCell>{a.scope === 'Business' ? 'PJ' : 'PF'}</TableCell>
                  <TableCell data-cy="account-bank-cell">
                    {bankFor === a.id ? (
                      <Box
                        component="form"
                        data-cy="account-bank-form"
                        onSubmit={(e: React.FormEvent) => {
                          e.preventDefault();
                          void handleSaveBank();
                        }}
                        sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, alignItems: 'center' }}
                      >
                        <BankSelect
                          dataCy="account-bank-edit-input"
                          label="Banco"
                          banks={banks}
                          value={bankEdit}
                          onChange={setBankEdit}
                          sx={{ width: 280 }}
                        />
                        <Button data-cy="account-bank-save" variant="contained" type="submit" disabled={!bankEdit}>
                          Salvar
                        </Button>
                        <Button variant="outlined" color="inherit" type="button" onClick={() => setBankFor(null)}>
                          Cancelar
                        </Button>
                      </Box>
                    ) : (
                      <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 0.5 }}>
                        <AccountBank account={a} />
                        {banks.length > 0 && (
                          <TextAction data-cy="account-bank-edit" onClick={() => startBank(a)}>
                            {a.bankCode === null ? 'informar' : 'alterar'}
                          </TextAction>
                        )}
                        {a.bankCode !== null && (
                          <TextAction danger data-cy="account-bank-clear" onClick={() => void handleClearBank(a.id)}>
                            remover
                          </TextAction>
                        )}
                      </Box>
                    )}
                  </TableCell>
                  <TableCell data-cy="account-taxid-label">{a.taxId ? taxIdLabel(a.taxId) : '—'}</TableCell>
                  <TableCell>{a.currency}</TableCell>
                  <TableCell data-cy="account-balance">
                    {balanceFor === a.id ? (
                      <Box
                        component="form"
                        data-cy="account-balance-form"
                        onSubmit={(e: React.FormEvent) => {
                          e.preventDefault();
                          void handleSaveBalance();
                        }}
                        sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, alignItems: 'center' }}
                      >
                        <MoneyField
                          dataCy="account-balance-amount"
                          label="Saldo"
                          value={balanceAmount}
                          onChange={setBalanceAmount}
                          required
                          allowNegative
                          sx={{ width: 150 }}
                        />
                        <DateField
                          dataCy="account-balance-date"
                          label="No fim do dia"
                          title="Saldo no fim deste dia; o que vier depois entra na projeção"
                          value={balanceDate}
                          onChange={setBalanceDate}
                          required
                          slotProps={{ htmlInput: { max: today() } }}
                          sx={{ width: 160 }}
                        />
                        <Button data-cy="account-balance-save" variant="contained" type="submit">
                          Salvar
                        </Button>
                        <Button variant="outlined" color="inherit" type="button" onClick={() => setBalanceFor(null)}>
                          Cancelar
                        </Button>
                      </Box>
                    ) : (
                      <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 0.5 }}>
                        {a.openingBalance === null ? (
                          <Box component="span" sx={{ color: 'text.secondary' }}>
                            —
                          </Box>
                        ) : (
                          <InformedBalance account={a} />
                        )}
                        <TextAction data-cy="account-balance-edit" onClick={() => startBalance(a)}>
                          {a.openingBalance === null ? 'informar' : 'alterar'}
                        </TextAction>
                        {a.openingBalance !== null && (
                          <TextAction danger data-cy="account-balance-clear" onClick={() => void handleClearBalance(a.id)}>
                            remover
                          </TextAction>
                        )}
                      </Box>
                    )}
                  </TableCell>
                  <TableCell align="right">
                    {a.isActive && (
                      <TextAction danger onClick={() => void handleRemove(a.id)}>
                        desativar
                      </TextAction>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableBox>
      )}
    </section>
  );
}

/** ADR-0004: o banco da conta pelo código e nome; um código que saiu do catálogo aparece só com o código. */
function AccountBank({ account }: { account: Account }) {
  if (account.bankCode === null) {
    return (
      <Box component="span" sx={{ color: 'text.secondary' }}>
        —
      </Box>
    );
  }

  return (
    <span data-cy="account-bank-value" title={account.bankName ?? 'Banco fora do catálogo do Banco Central'}>
      {account.bankName ? bankLabel({ code: account.bankCode, name: account.bankName }) : account.bankCode}
    </span>
  );
}

/** INV-13: o saldo informado e o dia a que ele se refere. O saldo do dia (com o que veio depois) fica no budgetplus.web. */
function InformedBalance({ account }: { account: Account }) {
  const money = (value: number) => value.toLocaleString('pt-BR', { style: 'currency', currency: account.currency });
  return (
    <span data-cy="account-balance-value">
      {money(account.openingBalance!)}
      <Box
        component="span"
        data-cy="account-balance-informed"
        sx={{ display: 'block', fontSize: '0.75rem', color: 'text.secondary' }}
      >
        {`em ${dateLabel(account.openingBalanceOn!)}`}
      </Box>
    </span>
  );
}

/** Hoje no fuso do app, `yyyy-MM-dd`. */
const today = todayIso;

/** `2026-11-10` → `10/11/2026`. */
function dateLabel(iso: string): string {
  const [y, m, d] = iso.split('-');
  return `${d}/${m}/${y}`;
}

function messageOf(err: unknown): string {
  return err instanceof ApiError ? err.message : err instanceof Error ? err.message : 'Erro inesperado.';
}
