<div align="center">

# 💰 MyFinance

**Sua vida financeira organizada em um só lugar.**

Sistema web de gestão financeira pessoal: contas, receitas, despesas, transferências, orçamentos, metas e relatórios.
Projeto Full Stack da formação **Digital College (turma FS37)**.

[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=white&labelColor=20232a)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-646CFF?logo=vite&logoColor=white&labelColor=20232a)](https://vite.dev/)
[![Tailwind](https://img.shields.io/badge/Tailwind_CSS-06B6D4?logo=tailwindcss&logoColor=white&labelColor=20232a)](https://tailwindcss.com/)
[![Node.js](https://img.shields.io/badge/Node.js-5FA04E?logo=nodedotjs&logoColor=white&labelColor=20232a)](https://nodejs.org/)
[![Express](https://img.shields.io/badge/Express-000000?logo=express&logoColor=white&labelColor=20232a)](https://expressjs.com/)
[![Sequelize](https://img.shields.io/badge/Sequelize-52B0E7?logo=sequelize&logoColor=white&labelColor=20232a)](https://sequelize.org/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?logo=postgresql&logoColor=white&labelColor=20232a)](https://www.postgresql.org/)
[![JWT](https://img.shields.io/badge/JWT-000000?logo=jsonwebtokens&logoColor=white&labelColor=20232a)](https://jwt.io/)

**🔗 [Acessar o MyFinance](https://myfinance-tawny-beta.vercel.app)** · API: [https://myfinance-api-delta.vercel.app/api/health](https://myfinance-api-delta.vercel.app/api/health)

</div>

---

## ✨ Funcionalidades

| Módulo | O que faz |
|---|---|
| 🔐 **Autenticação** | Cadastro, login com **token JWT**, recuperação de senha por e-mail, senha criptografada com **bcrypt**, perfil, troca de senha e exclusão da conta (LGPD) |
| 📊 **Dashboard** | Saldo total, receitas/despesas do mês, resultado, pendências, 4 gráficos, próximas contas a vencer, alertas de orçamento e metas |
| 🏦 **Contas** | Corrente, poupança, carteira, digital, dinheiro e investimentos, com saldo calculado pelas movimentações e extrato |
| 🏷️ **Categorias** | 17 categorias padrão (protegidas) + categorias personalizadas com cor e ícone |
| ⬆️⬇️ **Receitas e despesas** | Status pendente / pago / recebido / vencido / cancelado, filtros, busca e paginação |
| 💳 **Cartões de crédito** | Limite disponível, faturas por fechamento/vencimento, compras parceladas e pagamento de fatura sem contar a despesa duas vezes |
| 🔂 **Recorrências** | Aluguel, internet, academia... gera os vencimentos sozinho (semanal a anual), com pausa e edição das pendentes |
| 🔔 **Notificações** | Contas vencendo, faturas, orçamento estourando e prazos de metas |
| 🛡️ **Administração** | Indicadores da plataforma, ativar/desativar usuários e categorias padrão (sem acesso aos lançamentos) |
| 🔁 **Transferências** | Entre contas próprias, sem contar como receita ou despesa |
| 🎯 **Metas** | Aportes, retiradas, histórico e conclusão automática |
| 📉 **Orçamentos** | Limite mensal por categoria, alerta em 80% e aviso de estouro, histórico por mês |
| 📑 **Relatórios** | Receitas e despesas (realizado x previsto), fluxo de caixa e metas, com exportação **CSV** e **PDF** (impressão) |
| 🌙 **Extras** | Tema escuro, layout responsivo (celular, tablet e desktop) |

## 🧠 Regras de negócio implementadas

As regras do briefing (RN001–RN078) ficam no **backend**, nos `services`. As principais:

- **Lançamento ≠ movimentação:** uma despesa pendente não mexe no saldo. Ao ser **paga**, gera uma movimentação em `financial_movements`, que é o que realmente altera o saldo (RN027, RN028, RN034, RN035).
- **Nunca contabiliza duas vezes:** índice único em `financial_movements.transaction_id` e *lock* de linha ao pagar (RN039).
- **Transações do banco:** pagar, receber, cancelar, transferir e aportar rodam dentro de `sequelize.transaction()`. Se algo falha, tudo é desfeito (RN061).
- **Cancelar estorna:** cancelar um lançamento pago remove a movimentação e o saldo volta (RN030, RN038).
- **Despesa vencida:** status calculado automaticamente (pendente com vencimento passado, RN037).
- **Dinheiro sem erro de arredondamento:** `DECIMAL(14,2)` no banco e cálculos em **centavos inteiros** no JavaScript.
- **Isolamento por usuário:** toda consulta filtra pelo `user_id` que vem do token. Outro usuário recebe 404 (RN006).
- **Contas e categorias em uso** são desativadas em vez de excluídas, para preservar o histórico (RN016, RN021).

## 🗂️ Estrutura

```
├── backend/                 API REST (Node + Express + Sequelize)
│   ├── api/index.js         entrada serverless (Vercel)
│   ├── src/
│   │   ├── config/          conexão com o banco e variáveis de ambiente
│   │   ├── controllers/     recebem a requisição e devolvem a resposta
│   │   ├── services/        regras de negócio
│   │   ├── models/          entidades do Sequelize e relacionamentos
│   │   ├── migrations/      versionamento do banco
│   │   ├── seeders/         categorias padrão
│   │   ├── middlewares/     autenticação JWT, validação, erros, rate limit
│   │   ├── validators/      schemas Zod
│   │   ├── routes/          endpoints
│   │   ├── app.js           configuração do Express
│   │   └── server.js        inicialização local
│   └── tests/               testes das regras de negócio (node:test + supertest)
└── frontend/                React + Vite + Tailwind + Recharts
    └── src/
        ├── components/ contexts/ hooks/ layouts/ routes/ services/ utils/
        └── pages/           auth, dashboard, accounts, categories, transactions,
                             transfers, goals, budgets, reports, profile
```

### Modelo de dados

`users` · `password_resets` · `accounts` · `categories` · `transactions` · `financial_movements` · `transfers` · `financial_goals` · `goal_contributions` · `budgets` · `budget_categories` · `credit_cards` · `invoices` · `purchases` · `installments` · `recurring_expenses`

## 🚀 Como rodar localmente

Pré-requisitos: **Node 20+** e um **PostgreSQL** (local ou Supabase).

```bash
# 1) Backend
cd backend
npm install
cp .env.example .env        # preencha DATABASE_URL e JWT_SECRET
npm run db:migrate          # cria as tabelas
npm run db:seed             # cria as categorias padrão
npm run dev                 # http://localhost:3000

# 2) Frontend (em outro terminal)
cd frontend
npm install
cp .env.example .env        # VITE_API_URL=http://localhost:3000/api
npm run dev                 # http://localhost:5173
```

Testes do backend (usam o banco do `.env`, criam usuários temporários e os apagam no final):

```bash
cd backend && npm test
```

## 🔌 Principais endpoints

Todas as rotas, menos as de `/auth/register` e `/auth/login`, exigem o header `Authorization: Bearer <token>`.

| Método | Rota | Descrição |
|---|---|---|
| POST | `/api/auth/register` · `/api/auth/login` | Cadastro e login (retornam o token JWT) |
| GET | `/api/auth/me` | Usuário autenticado |
| GET/PUT/DELETE | `/api/users/profile` · `/api/users/password` · `/api/users/account` | Perfil, senha e exclusão da conta |
| GET | `/api/dashboard/summary` · `cash-flow` · `expenses-by-category` · `monthly-comparison` · `recent-transactions` · `upcoming` | Indicadores e gráficos |
| CRUD | `/api/accounts` (+ `/:id/balance`, `/:id/statement`) | Contas |
| CRUD | `/api/categories` | Categorias |
| CRUD | `/api/transactions` (+ `PATCH /:id/pay`, `/:id/receive`, `/:id/unsettle`, `/:id/cancel`) | Receitas e despesas |
| GET/POST/DELETE | `/api/transfers` | Transferências |
| CRUD | `/api/goals` (+ `/:id/contributions`, `/:id/history`, `/:id/archive`) | Metas |
| GET/PUT | `/api/budgets` · `/api/budgets/current` | Orçamentos |
| GET | `/api/reports/transactions` · `income` · `expenses` · `cash-flow` · `export/csv` | Relatórios |

## ☁️ Deploy

- **Banco:** PostgreSQL no **Supabase**, num schema próprio (`myfinance`) acessado por um usuário com permissão só nele
- **API:** **Vercel** (Express como função serverless, em `backend/api/index.js`)
- **Frontend:** **Vercel** (build estático do Vite)

## 📐 Diagramas

Diagrama entidade-relacionamento, casos de uso e arquitetura em [docs/diagramas.md](docs/diagramas.md).

## 🛡️ Tornar um usuário administrador

```bash
cd backend && node scripts/make-admin.js email@exemplo.com
```

---

Feito por **[Caio Portela](https://github.com/CaioPortela17)** durante a formação Full Stack da Digital College.
