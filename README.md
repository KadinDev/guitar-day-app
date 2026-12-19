# GuitarDay — app

Projeto mobile independente com Expo, React Native e TypeScript, baseado na organização do Ipueiras+.
Execute os comandos dentro de `C:\guitarday\app`.

## Estrutura

- `app`: rotas Expo Router.
- `src/domains`: operações e hooks.
- `src/repositories`: acesso a dados.
- `src/infra`: autenticação, cache e consultas.
- `tests`: isolamento do cache e compatibilidade de dependências.

## Comandos

Usa Expo SDK 58. A faixa de Node aceita está no `package.json` e inclui Node 26.

```powershell
npm ci
npm start
npm run typecheck
npm test
npx expo install --check
npx expo export --platform android --platform ios
```

Copie `.env.example` para `.env` e configure as chaves públicas do Supabase.
Nunca coloque chaves administrativas no app.

O backend é outro projeto em `C:\guitarday\backend`. Cada pasta possui seu próprio
`package.json`, `package-lock.json` e `node_modules`; não existe instalação na pasta pai.

O workflow `.github/workflows/validate.yml` pressupõe que esta pasta seja a raiz
do repositório mobile. Ele roda a auditoria npm e falha a partir de severidade moderada.

Implementados: telas em inglês para cadastro/login/recuperação, callback PKCE,
sessão em SecureStore, logout e cache por conta. Para links de email, usar um
development build com o scheme guitarday, não Expo Go.
Telas de treino e publicação ainda estão pendentes.
