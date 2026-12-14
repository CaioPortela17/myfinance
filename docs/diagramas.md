# MyFinance — Diagramas

## Diagrama Entidade-Relacionamento

```mermaid
erDiagram
    users ||--o{ accounts : possui
    users ||--o{ categories : "cria (personalizadas)"
    users ||--o{ transactions : lança
    users ||--o{ transfers : faz
    users ||--o{ credit_cards : possui
    users ||--o{ purchases : compra
    users ||--o{ financial_goals : define
    users ||--o{ budgets : planeja
    users ||--o{ recurring_expenses : agenda
    users ||--o{ password_resets : solicita
    accounts ||--o{ financial_movements : "altera o saldo"
    accounts ||--o{ transactions : recebe
    categories ||--o{ transactions : classifica
    categories ||--o{ purchases : classifica
    transactions ||--o| financial_movements : "gera ao pagar/receber"
    transfers ||--|{ financial_movements : "gera saída + entrada"
    invoices ||--o| financial_movements : "gera ao pagar"
    credit_cards ||--o{ invoices : fatura
    credit_cards ||--o{ purchases : registra
    accounts ||--o{ credit_cards : "paga a fatura"
    purchases ||--|{ installments : "divide em"
    invoices ||--o{ installments : agrupa
    recurring_expenses ||--o{ transactions : "gera ocorrências"
    financial_goals ||--o{ goal_contributions : "aportes/retiradas"
    budgets ||--|{ budget_categories : "limites"
    categories ||--o{ budget_categories : limita

    users { int id PK string email UK string password_hash string role string status }
    accounts { int id PK int user_id FK string type decimal initial_balance string status }
    categories { int id PK int user_id FK "nulo = padrão" string type boolean is_default }
    transactions { int id PK int account_id FK int category_id FK int recurrence_id FK string type decimal amount string status date payment_date }
    financial_movements { int id PK int transaction_id FK "único" int transfer_id FK int invoice_id FK "único" string type decimal amount }
    transfers { int id PK int source_account_id FK int destination_account_id FK decimal amount }
    credit_cards { int id PK int account_id FK decimal credit_limit int closing_day int due_day }
    invoices { int id PK int credit_card_id FK int reference_month int reference_year string status }
    purchases { int id PK int credit_card_id FK decimal total_amount int installments_count }
    installments { int id PK int purchase_id FK int invoice_id FK decimal amount string status }
    recurring_expenses { int id PK string frequency date start_date date next_occurrence string status }
    financial_goals { int id PK decimal target_amount date deadline string status }
    goal_contributions { int id PK int goal_id FK string type decimal amount }
    budgets { int id PK int month int year }
    budget_categories { int id PK int budget_id FK int category_id FK decimal limit_amount }
    password_resets { int id PK string token_hash date expires_at date used_at }
```

**Regra central:** só `financial_movements` altera saldo. Lançamentos pendentes, compras no cartão ainda não pagas e metas não mexem no saldo; o índice único em `transaction_id` e `invoice_id` impede contar a mesma operação duas vezes.

## Casos de uso

```mermaid
flowchart LR
    U([👤 Usuário])
    A([🛡️ Administrador])
    subgraph MyFinance
      UC1[Cadastrar-se / login / recuperar senha]
      UC2[Gerenciar contas e categorias]
      UC3[Lançar receitas e despesas]
      UC4[Pagar / receber / cancelar lançamento]
      UC5[Transferir entre contas]
      UC6[Gerenciar cartões e compras parceladas]
      UC7[Pagar fatura]
      UC8[Cadastrar despesas recorrentes]
      UC9[Definir orçamento mensal]
      UC10[Criar metas e registrar aportes]
      UC11[Ver dashboard, notificações e relatórios / exportar CSV-PDF]
      UC12[Editar perfil, trocar senha, excluir conta]
      UC13[Ver indicadores da plataforma]
      UC14[Ativar / desativar usuários]
      UC15[Gerenciar categorias padrão]
    end
    U --- UC1 & UC2 & UC3 & UC4 & UC5 & UC6 & UC7 & UC8 & UC9 & UC10 & UC11 & UC12
    A --- UC13 & UC14 & UC15
```

## Arquitetura

```mermaid
flowchart LR
    B[Navegador<br/>React + Vite] -- "HTTPS + JWT" --> API[API Express<br/>Vercel Functions]
    API -- "Sequelize (pooler)" --> DB[(PostgreSQL<br/>Supabase)]
    API -- "e-mail de recuperação" --> R[Resend]
    subgraph API Express
      direction TB
      RT[routes] --> MW[middlewares<br/>auth JWT · validação Zod · admin · rate limit] --> C[controllers] --> S[services<br/>regras de negócio] --> M[models]
    end
```
