import Autocomplete, { createFilterOptions } from '@mui/material/Autocomplete';
import TextField from '@mui/material/TextField';
import type { Bank } from '../api/types';

/** Busca pelo código ("341", "77"), pelo nome oficial ou pelo nome curto, sem diferença de acento e maiúscula. */
const filter = createFilterOptions<Bank>({
  stringify: (bank) => `${bank.code} ${Number(bank.code)} ${bank.name} ${bank.shortName}`,
  limit: 50,
});

/** `341 · ITAÚ UNIBANCO S.A.` */
export function bankLabel(bank: Pick<Bank, 'code' | 'name'>): string {
  return `${bank.code} · ${bank.name}`;
}

/**
 * ADR-0004 do budgetplus.account.api: banco da conta, do catálogo do Banco Central (`GET /banks`). O valor é o
 * código COMPE (vazio = sem banco). O `dataCy` vai no `<input>` e cada opção da lista tem `data-cy="bank-option"`.
 */
export function BankSelect({
  banks,
  value,
  onChange,
  label = 'Banco (opcional)',
  dataCy,
  sx,
}: {
  banks: Bank[];
  value: string;
  onChange: (code: string) => void;
  label?: string;
  dataCy?: string;
  sx?: object;
}) {
  const selected = banks.find((bank) => bank.code === value) ?? null;
  return (
    <Autocomplete
      options={banks}
      value={selected}
      onChange={(_, bank) => onChange(bank?.code ?? '')}
      filterOptions={filter}
      getOptionLabel={bankLabel}
      isOptionEqualToValue={(option, chosen) => option.code === chosen.code}
      noOptionsText="Nenhum banco com esse código ou nome"
      renderOption={({ key, ...props }, bank) => (
        <li key={key} {...props} data-cy="bank-option">
          {bankLabel(bank)}
        </li>
      )}
      renderInput={(params) => (
        <TextField
          {...params}
          label={label}
          placeholder="Código ou nome"
          slotProps={{ ...params.slotProps, htmlInput: { ...params.slotProps.htmlInput, 'data-cy': dataCy } }}
        />
      )}
      sx={{ width: 320, ...sx }}
    />
  );
}
