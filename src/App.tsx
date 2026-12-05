import { Suspense, lazy, useEffect, useState, type ReactNode } from 'react';
import AppBar from '@mui/material/AppBar';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Tab from '@mui/material/Tab';
import Tabs from '@mui/material/Tabs';
import Toolbar from '@mui/material/Toolbar';
import Typography from '@mui/material/Typography';
import { Notice } from './ui';
import { ThemeToggle } from './ui/ThemeToggle';
import { accountSecurityUrl, beginLogin, completeLogin, getUserInfo, isAuthenticated, logout } from './auth/oauth';
import { APP_NAME, APP_VERSION } from './appVersion';
import { BASE_PATH, MAIN_APP_PATH, pageFromPath, pathOf, type Page } from './routes';

const ProfileView = lazy(() => import('./views/ProfileView').then((m) => ({ default: m.ProfileView })));
const AccountsView = lazy(() => import('./views/AccountsView').then((m) => ({ default: m.AccountsView })));
const CardsView = lazy(() => import('./views/CardsView').then((m) => ({ default: m.CardsView })));

type Status = 'loading' | 'anonymous' | 'authenticated' | 'error';

/** Abas na ordem da barra; o `data-cy` de cada uma é `tab-<valor>`. Cada uma tem o seu endereço (routes.ts). */
const TABS: { value: Page; label: string }[] = [
  { value: 'profile', label: 'Perfil' },
  { value: 'accounts', label: 'Contas' },
  { value: 'cards', label: 'Cartões' },
];

/** Tela para onde o login volta: guardada antes de ir ao provedor, que só conhece o /conta/callback. */
const RETURN_KEY = 'account-web.return';

/** Tela central (carregando, login): cartão no meio da página. */
function Centered({ children }: { children: ReactNode }) {
  return (
    <Box component="main" sx={{ minHeight: '100vh', display: 'grid', placeItems: 'center', p: 2 }}>
      <Paper elevation={8} sx={{ width: '100%', maxWidth: 420, p: 4, borderRadius: 4 }}>
        {children}
      </Paper>
    </Box>
  );
}

export function App() {
  const [status, setStatus] = useState<Status>('loading');
  const [message, setMessage] = useState<string | null>(null);
  const [page, setPage] = useState<Page>(() => pageFromPath(window.location.pathname) ?? 'profile');

  useEffect(() => {
    void bootstrap();
    // Voltar e avançar do navegador trocam a aba.
    const onPop = () => setPage(pageFromPath(window.location.pathname) ?? 'profile');
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  async function bootstrap() {
    try {
      if (window.location.pathname === `${BASE_PATH}callback`) {
        await completeLogin();
        const back = sessionStorage.getItem(RETURN_KEY);
        sessionStorage.removeItem(RETURN_KEY);
        const target = (back && pageFromPath(back)) || 'profile';
        window.history.replaceState({}, '', pathOf(target));
        setPage(target);
      } else if (pageFromPath(window.location.pathname) === null) {
        // /conta/ ou um endereço desconhecido: a primeira aba.
        window.history.replaceState({}, '', pathOf('profile'));
      }

      if (isAuthenticated()) {
        // Confirma que o token (o mesmo da SPA principal, na mesma origem) ainda vale, renovando se preciso.
        await getUserInfo();
        setStatus('authenticated');
      } else {
        setStatus('anonymous');
      }
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Erro inesperado.');
      setStatus('error');
    }
  }

  function changePage(value: Page) {
    if (value === page) return;
    window.history.pushState({}, '', pathOf(value));
    setPage(value);
  }

  function login() {
    sessionStorage.setItem(RETURN_KEY, window.location.pathname);
    void beginLogin();
  }

  if (status === 'loading') {
    return (
      <Centered>
        <Typography>Carregando…</Typography>
      </Centered>
    );
  }

  if (status !== 'authenticated') {
    return (
      <Centered>
        <Typography variant="h1" component="h1">
          {APP_NAME}
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5, mb: 3 }}>
          Seus dados, contas e cartões
        </Typography>
        {message && (
          <Notice severity="error" dataCy="login-error">
            {message}
          </Notice>
        )}
        <Button data-cy="login" variant="contained" size="large" fullWidth onClick={login}>
          Entrar
        </Button>
        <Button data-cy="main-app" color="inherit" fullWidth href={MAIN_APP_PATH} sx={{ mt: 1 }}>
          Ir para o {APP_NAME}
        </Button>
      </Centered>
    );
  }

  return (
    <Box sx={{ minHeight: '100vh' }}>
      <AppBar position="sticky" color="inherit" elevation={0} sx={{ bgcolor: 'background.paper', borderBottom: 1, borderColor: 'divider' }}>
        <Toolbar variant="dense" sx={{ gap: 2, flexWrap: { xs: 'wrap', md: 'nowrap' }, py: { xs: 0.5, md: 0 } }}>
          <Button
            data-cy="app-name"
            color="inherit"
            href={MAIN_APP_PATH}
            title={`Voltar ao ${APP_NAME} (minha conta ${APP_VERSION})`}
            sx={{ fontWeight: 700, whiteSpace: 'nowrap', order: 0, textTransform: 'none', fontSize: '1rem' }}
          >
            ← {APP_NAME}
          </Button>
          <Tabs
            component="nav"
            value={page}
            onChange={(_, value: Page) => changePage(value)}
            variant="scrollable"
            scrollButtons="auto"
            allowScrollButtonsMobile
            aria-label="Telas"
            sx={{ flex: { xs: '1 1 100%', md: '1 1 0%' }, minWidth: 0, order: { xs: 2, md: 1 } }}
          >
            {TABS.map((t) => (
              <Tab
                key={t.value}
                value={t.value}
                label={t.label}
                data-cy={`tab-${t.value}`}
                component="a"
                href={pathOf(t.value)}
                onClick={(e: React.MouseEvent) => e.preventDefault()}
              />
            ))}
          </Tabs>
          <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center', ml: 'auto', order: { xs: 1, md: 2 }, whiteSpace: 'nowrap' }}>
            <ThemeToggle />
            <Button
              data-cy="account-security"
              color="inherit"
              href={accountSecurityUrl()}
              target="_blank"
              rel="noopener noreferrer"
              title="Senha, verificação em duas etapas e passkeys, no provedor de login"
            >
              Segurança
            </Button>
            <Button data-cy="logout" variant="outlined" color="inherit" onClick={() => void logout()}>
              Sair
            </Button>
          </Stack>
        </Toolbar>
      </AppBar>

      <Box component="main" sx={{ maxWidth: 980, mx: 'auto', px: { xs: 2, sm: 2.5 }, py: 3 }}>
        <Suspense fallback={<Typography data-cy="view-loading" color="text.secondary">Carregando…</Typography>}>
          {page === 'profile' && <ProfileView />}
          {page === 'accounts' && <AccountsView />}
          {page === 'cards' && <CardsView />}
        </Suspense>
      </Box>
    </Box>
  );
}
