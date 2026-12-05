import { useEffect, useState } from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import { profileApi } from '../api/accounts';
import { ApiError } from '../api/client';
import type { UserProfile } from '../api/types';
import { Field, Notice, Section, SelectField } from '../ui';

/** Moedas mais comuns; uma salva fora da lista (a API aceita qualquer código ISO 4217) aparece também. */
const CURRENCIES = [
  { value: 'BRL', label: 'BRL — Real' },
  { value: 'USD', label: 'USD — Dólar americano' },
  { value: 'EUR', label: 'EUR — Euro' },
];

/** `52998224725` → `529.982.247-25`; outro tamanho fica como está. */
export function cpfLabel(digits: string): string {
  return /^\d{11}$/.test(digits) ? digits.replace(/^(\d{3})(\d{3})(\d{3})(\d{2})$/, '$1.$2.$3-$4') : digits;
}

/**
 * PRF-1 (ADR-0002 do budgetplus.account.api): nome completo, CPF e moeda padrão da pessoa. E-mail, nome de exibição,
 * senha e verificação em duas etapas ficam no provedor de login (botão Segurança).
 */
export function ProfileView() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);

  const [fullName, setFullName] = useState('');
  const [cpf, setCpf] = useState('');
  const [currency, setCurrency] = useState('BRL');

  function fill(p: UserProfile) {
    setFullName(p.fullName ?? '');
    setCpf(p.cpf ? cpfLabel(p.cpf) : '');
    setCurrency(p.defaultCurrency);
  }

  useEffect(() => {
    profileApi
      .get()
      .then(fill)
      .catch((err) => setError(messageOf(err)))
      .finally(() => setLoading(false));
  }, []);

  async function handleSave() {
    setSaving(true);
    setError(null);
    setSaved(false);
    try {
      fill(await profileApi.save({ fullName, cpf, defaultCurrency: currency }));
      setSaved(true);
    } catch (err) {
      setError(messageOf(err));
    } finally {
      setSaving(false);
    }
  }

  const options = CURRENCIES.some((c) => c.value === currency) ? CURRENCIES : [...CURRENCIES, { value: currency, label: currency }];

  return (
    <section>
      <Typography variant="h2" component="h2" sx={{ mb: 2 }}>
        Perfil
      </Typography>

      {error && (
        <Notice severity="error" dataCy="profile-error">
          {error}
        </Notice>
      )}
      {saved && (
        <Notice severity="success" dataCy="profile-saved" onClose={() => setSaved(false)}>
          Perfil salvo.
        </Notice>
      )}

      {loading ? (
        <Typography>Carregando…</Typography>
      ) : (
        <Section>
          <Box
            component="form"
            data-cy="profile-form"
            onSubmit={(e: React.FormEvent) => {
              e.preventDefault();
              void handleSave();
            }}
            sx={{ display: 'grid', gap: 2, maxWidth: 480 }}
          >
            <Field
              dataCy="profile-full-name"
              label="Nome completo"
              helperText="O nome civil, para o arquivo do contador e o imposto de renda."
              value={fullName}
              onChange={setFullName}
              slotProps={{ htmlInput: { maxLength: 200, autoComplete: 'name' } }}
            />
            <Field
              dataCy="profile-cpf"
              label="CPF"
              helperText="Com ou sem pontuação. Preenche o CPF das contas PF novas."
              value={cpf}
              onChange={setCpf}
              slotProps={{ htmlInput: { maxLength: 14, inputMode: 'numeric' } }}
            />
            <SelectField
              dataCy="profile-currency"
              label="Moeda padrão"
              helperText="A moeda das contas novas."
              value={currency}
              onChange={setCurrency}
              options={options}
            />
            <Box>
              <Button data-cy="profile-save" variant="contained" type="submit" disabled={saving}>
                {saving ? 'Salvando…' : 'Salvar'}
              </Button>
            </Box>
          </Box>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 2 }}>
            Todos os campos são opcionais. E-mail, senha, verificação em duas etapas e passkeys ficam em{' '}
            <strong>Segurança</strong>, no topo.
          </Typography>
        </Section>
      )}
    </section>
  );
}

function messageOf(err: unknown): string {
  return err instanceof ApiError ? err.message : err instanceof Error ? err.message : 'Erro inesperado.';
}
