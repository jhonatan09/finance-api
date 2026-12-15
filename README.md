# Finance API — Gestão Financeira Corporativa

API REST para uma plataforma de gestão financeira corporativa, desenvolvida como parte do desafio técnico da Teck Soluções.

A aplicação permite que usuários registrem e acompanhem receitas e despesas, organizem movimentações por categorias e consultem indicadores financeiros por meio de um dashboard.

## Tecnologias utilizadas

- **Node.js 24** — ambiente de execução.
- **NestJS 12** — framework para construção da API.
- **TypeScript** — tipagem estática em modo strict.
- **PostgreSQL** — banco de dados relacional.
- **Prisma ORM 7** — acesso ao banco e gerenciamento de migrations.
- **JWT** — autenticação e proteção das rotas.
- **Passport** — estratégia de autenticação JWT.
- **bcrypt** — hash de senhas.
- **class-validator / class-transformer** — validação e transformação dos DTOs.
- **Jest** — testes automatizados.
- **Oxlint** — análise estática do código.

## Funcionalidades

### Autenticação

- Registro de usuários com nome, e-mail e senha.
- Login com autenticação JWT.
- Proteção de rotas por meio de Guards.
- Senhas armazenadas utilizando hash com bcrypt.

### Categorias

- Cadastro de categorias.
- Listagem das categorias do usuário autenticado.
- Consulta individual.
- Atualização e exclusão.
- Descrição opcional.

### Transações financeiras

- Cadastro de receitas e despesas.
- Listagem paginada.
- Filtros por tipo, categoria e período.
- Consulta individual.
- Atualização e exclusão de transações.
- Isolamento dos registros por usuário autenticado.

### Dashboard

- Saldo atual, calculado pela diferença entre receitas e despesas.
- Total de receitas no período.
- Total de despesas no período.
- Três categorias com maior volume de despesas.

Os indicadores financeiros são calculados pela API utilizando consultas e agregações no banco de dados.

## Arquitetura e decisões técnicas

A aplicação utiliza uma arquitetura modular do NestJS, separando as responsabilidades por domínio:

| Módulo             | Responsabilidade                      |
| ------------------ | ------------------------------------- |
| AuthModule         | Registro, login e autenticação JWT    |
| UsersModule        | Operações relacionadas aos usuários   |
| CategoriesModule   | Gerenciamento de categorias           |
| TransactionsModule | Movimentações financeiras e dashboard |
| PrismaModule       | Acesso ao banco de dados              |

**Autorização:** as operações protegidas utilizam JWT e obtêm a identificação do usuário autenticado a partir do token. As consultas e operações de alteração são limitadas aos registros pertencentes a esse usuário.

**Validação:** DTOs utilizam class-validator e class-transformer. A aplicação configura um ValidationPipe global com `whitelist`, `transform` e `forbidNonWhitelisted`.

**Banco de dados:** PostgreSQL com Prisma ORM. As alterações no modelo de dados são controladas por migrations.

**Valores financeiros:** os valores monetários são armazenados utilizando Decimal, com precisão de duas casas decimais.

**Tratamento de erros:** um filtro global padroniza as respostas de exceções HTTP.

## Estrutura do projeto

```text
finance-api/
├── prisma/
│   ├── migrations/
│   ├── schema.prisma
│   └── seed.ts
├── src/
│   ├── auth/
│   ├── categories/
│   ├── common/
│   │   └── filters/
│   ├── generated/
│   ├── prisma/
│   ├── transactions/
│   ├── users/
│   ├── app.module.ts
│   └── main.ts
├── test/
├── prisma7.config.ts
├── .env.example
├── package.json
└── tsconfig.json
```

## Pré-requisitos

- Node.js 24.x.
- npm.
- PostgreSQL.
- Git.

## Configuração local

### 1. Clonar o repositório

```bash
git clone URL_DO_REPOSITORIO_BACKEND
cd finance-api
```

### 2. Instalar dependências

```bash
npm install
```

### 3. Configurar variáveis de ambiente

Crie seu arquivo `.env` a partir do arquivo de exemplo:

```bash
cp .env.example .env
```

Configure as variáveis:

| Variável           | Descrição                                          |
| ------------------ | -------------------------------------------------- |
| DATABASE_URL       | String de conexão com PostgreSQL                   |
| JWT_SECRET         | Chave secreta utilizada para assinar os tokens JWT |
| PORT               | Porta da aplicação. Padrão: 3000                   |
| SEED_USER_PASSWORD | Senha opcional para o usuário de demonstração      |

Exemplo de configuração:

```env
DATABASE_URL="postgresql://USER:PASSWORD@localhost:5432/finance_db?schema=public"
JWT_SECRET="substitua-por-uma-chave-secreta-forte"
PORT=3000

# Opcional
# SEED_USER_PASSWORD="sua-senha-de-demonstracao"
```

Substitua usuário, senha e demais parâmetros de conexão pelos dados do seu PostgreSQL.

Para gerar uma chave JWT aleatória, pode ser utilizado:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Não compartilhe o arquivo `.env` nem publique chaves ou credenciais reais no GitHub.

### 4. Criar o banco de dados

Crie um banco PostgreSQL chamado `finance_db` ou ajuste a variável `DATABASE_URL` para apontar para outro banco existente.

### 5. Executar migrations

Para aplicar as migrations existentes no repositório:

```bash
npx prisma migrate deploy --config prisma7.config.ts
```

Para gerar o Prisma Client:

```bash
npx prisma generate --config prisma7.config.ts
```

Caso o schema seja alterado durante o desenvolvimento, crie e aplique uma nova migration:

```bash
npx prisma migrate dev --name nome_da_migration --config prisma7.config.ts
```

Após a criação da migration, gere novamente o Prisma Client.

### 6. Popular o banco de dados

O projeto disponibiliza um seed para criar um usuário de demonstração, categorias e transações iniciais.

Execute:

```bash
npx prisma db seed --config prisma7.config.ts
```

O seed cria ou atualiza:

- 1 usuário de demonstração.
- 7 categorias financeiras.
- 9 transações de exemplo.

O comando utiliza operações `upsert`, permitindo sua execução novamente sem duplicar os registros de demonstração.

### 7. Iniciar a aplicação

Modo desenvolvimento:

```bash
npm run start:dev
```

A API estará disponível, por padrão, em:

```text
http://localhost:3000
```

Modo produção:

```bash
npm run build
npm run start:prod
```

## Endpoints da API

### Autenticação

| Método | Endpoint         | Descrição          |
| ------ | ---------------- | ------------------ |
| POST   | `/auth/register` | Registrar usuário  |
| POST   | `/auth/login`    | Autenticar usuário |

### Categorias

Rotas protegidas por autenticação JWT.

| Método | Endpoint          | Descrição           |
| ------ | ----------------- | ------------------- |
| POST   | `/categories`     | Criar categoria     |
| GET    | `/categories`     | Listar categorias   |
| GET    | `/categories/:id` | Consultar categoria |
| PATCH  | `/categories/:id` | Atualizar categoria |
| DELETE | `/categories/:id` | Excluir categoria   |

### Transações

Rotas protegidas por autenticação JWT.

| Método | Endpoint                  | Descrição                         |
| ------ | ------------------------- | --------------------------------- |
| POST   | `/transactions`           | Criar transação                   |
| GET    | `/transactions`           | Listar transações                 |
| GET    | `/transactions/:id`       | Consultar transação               |
| PATCH  | `/transactions/:id`       | Atualizar transação               |
| DELETE | `/transactions/:id`       | Excluir transação                 |
| GET    | `/transactions/dashboard` | Consultar indicadores financeiros |

**Filtros disponíveis em `GET /transactions`:**

- `page`: página desejada.
- `limit`: quantidade de registros por página (máximo 100).
- `type`: `INCOME` ou `EXPENSE`.
- `categoryId`: identificador da categoria.
- `startDate`: data inicial do período.
- `endDate`: data final do período.

A paginação retorna os registros em `data` e as informações de paginação em `meta`.

**Filtros do Dashboard:**

- `startDate`: data inicial.
- `endDate`: data final.

## Testes automatizados

O projeto utiliza Jest para testes unitários e de controladores.

Executar todos os testes:

```bash
npm test -- --runInBand
```

Executar em modo watch:

```bash
npm run test:watch
```

Executar testes E2E:

```bash
npm run test:e2e
```

Gerar relatório de cobertura:

```bash
npm run test:cov
```

### Qualidade do código

Executar análise estática:

```bash
npm run lint
```

Gerar build de produção:

```bash
npm run build
```

**Resultado da validação:** 41 testes automatizados aprovados em 8 suítes, Oxlint sem warnings ou erros e build concluído com sucesso.

## Deploy

O deploy público da API será disponibilizado nesta seção após a publicação.

**URL da API:** Pendente de publicação.

**Repositório do frontend:** URL_DO_REPOSITORIO_FRONTEND.

Antes da publicação:

- Configurar as variáveis de ambiente no serviço de hospedagem.
- Utilizar um banco PostgreSQL de produção.
- Aplicar as migrations com `prisma migrate deploy`.
- Configurar o CORS para permitir a origem pública do frontend.

## Credenciais de demonstração

O seed disponibiliza um usuário para avaliação da aplicação.

| Campo        | Credencial                |
| ------------ | ------------------------- |
| E-mail       | `demo@financecontrol.com` |
| Senha padrão | `FinanceDemo2026!`        |

Caso a variável `SEED_USER_PASSWORD` seja configurada antes da execução do seed, a senha definida nessa variável será utilizada no lugar da senha padrão.

Essa conta é destinada exclusivamente à demonstração e avaliação do projeto.

## Licença

Projeto desenvolvido para fins de avaliação técnica no desafio da Teck Soluções.
