# Interface do GuitarDay

O tema escuro está em `theme.ts` e é instalado pelo layout raiz. Use `Box` e `Text` para aplicar os tokens de cor, espaçamento, raio e tipografia. O dourado marca a ação principal e a aba ativa, o azul indica seleção e ações secundárias, e o verde indica conclusão. Os componentes ficam em `components` e usam ícones Feather.

## Composição pelas referências

| Área | Componentes a montar |
| --- | --- |
| Login, cadastro e recuperação | `Screen`, `Brand`, `Header`, `Field`, `PasswordField`, `Checklist`, `Divider`, `AuthMessage`, `Button` |
| Início, treino de hoje e aquecimento | `MainHeader`, `Header`, `ProgressRing`, `SectionTitle`, `PracticeRow`, `Sheet`, `BottomNavigation` |
| Registro, histórico e detalhe de treino | `ChoiceGroup`, `Stepper`, `SelectField`, `Field`, `WeekStrip`, `PracticeRow`, `MetricCard`, `Button` |
| Evolução e metas semanais | `StreakCard`, `GoalCard`, `ProgressBar`, `MetricCard`, `TrendChart` |
| Feed, publicação e comentários | `PostCard`, `PostActions`, `ChoiceGroup`, `SelectField`, `Field`, `RecorderCard`, `AudioPlayer`, `CommentRow`, `CommentComposer` |
| Perfil, conexões e publicações salvas | `Avatar`, `ProfileRow`, `ProfileHeader`, `ConnectionRow`, `ChoiceGroup`, `Badge`, `VipBadge`, `PostCard` |
| Mais, editar perfil, configurações e suporte | `MenuRow`, `ProfileHeader`, `Avatar`, `Field`, `ChoiceGroup`, `SelectField`, `ToggleRow`, `AccordionItem` |
| Assinatura, ofertas e estados | `PlanCard`, `Badge`, `MenuRow`, `StateNotice`, `Button` |

As telas definem textos, opções, dados e limites de acordo com cada contrato. Use `ChoiceGroup<T>`, `SelectField<T>` e `BottomNavigation<T>` com os valores literais do fluxo. As operações ficam no domínio ou na rota, que passa callbacks e os estados de carregamento, erro e sucesso. `AudioPlayer` e `RecorderCard` recebem o estado do player ou gravador. O componente de onda recebe amostras reais quando disponíveis.

Ao combinar `Screen` com `BottomNavigation` no rodapé, use `edges={["top"]}` em `Screen`. A barra cuida da área segura inferior. `Brand` aceita a marca final via `mark`.

Nas telas autenticadas, use `useLocale()` e acrescente os textos aos dois idiomas em `src/locale/messages.ts`. O idioma padrão é inglês dos EUA. A seleção em `MainHeader` é persistida no aparelho. Os textos de autenticação seguem em inglês.
