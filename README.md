# Arca

Inventory and task control for a lab.
Controle de estoque e tarefas para um laboratório.

## English

![Arca dashboard with the inventory and task summary](docs/screenshot.png)

Arca is an inventory and task application. Inventory rows keep a SKU, category, quantity, minimum, location and cost. A task can point at an item. The dashboard summarizes units by category, task status, and anything sitting at or below its minimum.

Access is JWT. Every authenticated user works in the same workspace: one shared stockroom, not a private inventory per person.

André Paulo Dantas de Araújo. PhD in Computer Science, Universidade Federal Fluminense (UFF).

### Diagram

![Architecture: browser, Next.js, FastAPI and SQLite](docs/architecture.svg)

```mermaid
flowchart LR
  browser[Browser]
  web[Next.js]
  api[FastAPI]
  db[(SQLite)]
  browser --> web
  web -->|HTTP JSON and JWT| api
  api --> db
```

The browser talks to Next.js. Next.js calls the REST API. The API checks the JWT and stores data in SQLite through SQLModel. On startup the tables are created and, when the demo user is absent, the demo catalog is loaded. Alembic is there if you want versioned migrations. Interactive docs are at `/docs`.

### Stack

| Layer | Technology | Version used in this repository |
| --- | --- | --- |
| API | Python | 3.12.3 (works on 3.11 or newer) |
| API | FastAPI | 0.166 |
| API | Uvicorn | 0.56 |
| API | SQLModel | 0.0.50 |
| API | SQLAlchemy | 2.1 |
| API | Pydantic | 2.14 |
| API | PyJWT and bcrypt | 2.15 and 5.1 |
| Migrations | Alembic | 1.20, optional |
| Database | SQLite | local file, the default |
| Web | Node.js | 22.23 (works on 20 or newer) |
| Web | Next.js | 15.5 |
| Web | React | 19.3 |
| Web | TypeScript | 5.7 |
| Web | Tailwind CSS | 3.4 |
| Tests | pytest and httpx | 9.2 and 0.29 |
| CI | GitHub Actions | Python 3.12 and Node.js 22 |

### Run it locally

The commands assume bash (Linux or macOS).

Prerequisites:

- Git 2.x
- Python 3.11 or newer. Tested with 3.12.3
- Node.js 20 or newer. Tested with 22.23.5
- npm 10 or newer. Tested with 10.9.9
- Optional: Docker Engine 24 or newer, with Docker Compose v2

1. Clone the repository and enter it.

```bash
git clone https://github.com/andrepaulodantas/portfolio-api-fastapi-react.git
cd portfolio-api-fastapi-react
```

2. Create the env file from the example. There is no production secret in it: `JWT_SECRET` is a local demo value. Change it if the API is reachable beyond your machine.

```bash
cp .env.example .env
```

Variables:

| Variable | Role |
| --- | --- |
| `DATABASE_URL` | SQLAlchemy URL. The default is SQLite at `backend/arca.db` when the API is started from `backend/` |
| `JWT_SECRET` | HMAC key for the token. Change it outside a demo |
| `JWT_ALGORITHM` | `HS256` |
| `JWT_EXPIRE_MINUTES` | Token lifetime. The example uses 720 minutes |
| `CORS_ORIGINS` | Frontend origins, comma-separated |
| `SEED_ON_STARTUP` | `true` loads the demo user and catalog when that user is not in the database yet |
| `NEXT_PUBLIC_API_URL` | API URL the browser calls. The code defaults to `http://localhost:8000` |
| `API_PORT` / `WEB_PORT` | Ports used by `scripts/dev.sh`. 8000 and 3000 |

3. Start both processes with the script. It creates an isolated virtualenv at `.venv`, installs the API and the frontend, and starts both.

```bash
chmod +x scripts/dev.sh
./scripts/dev.sh
```

- UI: http://localhost:3000
- Swagger: http://localhost:8000/docs
- Health: http://localhost:8000/api/health

The virtualenv lives at the repository root and is not committed.

4. To install and start by hand, use two terminals.

```bash
python3 -m venv .venv
source .venv/bin/activate
python -m pip install --upgrade pip
pip install -e "./backend[dev]"

cd frontend
npm ci
cd ..
```

API terminal, from the repository root:

```bash
source .venv/bin/activate
cd backend
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

Frontend terminal:

```bash
cd frontend
npm run dev
```

Next.js calls `http://localhost:8000` when `NEXT_PUBLIC_API_URL` is unset. To point elsewhere, put the variable in `frontend/.env.local` before starting the frontend.

5. Run the tests.

```bash
source .venv/bin/activate
cd backend
pytest
cd ../frontend
npm run typecheck
npm run lint
```

`pytest` covers authentication, CRUD, pagination, filters, the summary and the optional Alembic migration. On the frontend, `typecheck` is `tsc --noEmit` and `lint` is the Next.js ESLint run. GitHub Actions repeats these steps on pull requests and on pushes to `main`.

6. Sign in with the demo account.

| Field | Value |
| --- | --- |
| Email | `demo@arca.local` |
| Password | `arca-demo` |

The login screen has a button that fills these fields. They are demo credentials stored by the seed, not a real account.

### Alembic

By default the API calls `create_all` on startup and does not need Alembic. To apply the versioned migration to an empty SQLite database:

```bash
source .venv/bin/activate
cd backend
alembic upgrade head
```

Do that before the first API start. If the API already created the tables, run `alembic stamp head` to record the revision without creating them again.

### Docker Compose

Optional. It starts the API and a built frontend. The browser still calls the API at `http://localhost:8000`.

```bash
docker compose up --build
```

The SQLite file lives in the `arca-data` volume. The Compose `JWT_SECRET` is the same local placeholder as `.env.example`.

### API

Routes sit under `/api`. Error responses use `detail` with a stable code: `invalid_credentials`, `email_taken`, `sku_taken`, `not_found`, `item_not_found`, `invalid_token`. A bad body returns `422`.

Item list: `page` (from 1), `page_size` (1 to 100), `q` (name, SKU, location or category), `category`, `low_stock` (`true`/`false`) and `sort` (`name`, `-name`, `quantity`, `-quantity`, `updated_at`, `-updated_at`). SKUs are stored uppercased.

Task list: `q` (title or description), `status` (`pending`, `in_progress`, `done`), `priority` (`low`, `medium`, `high`), `item_id`, `page` and `page_size`.

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| GET | `/` | no | Service name and docs link |
| GET | `/api/health` | no | Process health |
| POST | `/api/auth/register` | no | Creates a user and returns a JWT |
| POST | `/api/auth/login` | no | JSON login |
| POST | `/api/auth/token` | no | OAuth2 form login, for the Swagger Authorize button |
| GET | `/api/auth/me` | yes | User for the token |
| GET | `/api/items` | yes | Paginated list with filter and sort |
| POST | `/api/items` | yes | Creates an item |
| GET | `/api/items/categories` | yes | Distinct categories |
| GET | `/api/items/{id}` | yes | Reads one item |
| PATCH | `/api/items/{id}` | yes | Updates the fields that were sent |
| DELETE | `/api/items/{id}` | yes | Deletes the item and unlinks tasks |
| GET | `/api/tasks` | yes | Paginated list with filters |
| POST | `/api/tasks` | yes | Creates a task |
| GET | `/api/tasks/{id}` | yes | Reads one task |
| PATCH | `/api/tasks/{id}` | yes | Updates the fields that were sent |
| DELETE | `/api/tasks/{id}` | yes | Deletes the task |
| GET | `/api/summary` | yes | Totals, categories, low stock and open tasks |
| GET | `/docs` | no | Swagger UI |
| GET | `/redoc` | no | ReDoc |
| GET | `/openapi.json` | no | OpenAPI schema |

Authenticated header: `Authorization: Bearer <token>`.

### Structure

```
.
├── .env.example
├── .github/workflows/ci.yml
├── docker-compose.yml
├── LICENSE
├── docs/
│   ├── architecture.svg
│   └── screenshot.png
├── scripts/dev.sh
├── backend/
│   ├── alembic/
│   ├── alembic.ini
│   ├── app/
│   │   ├── main.py
│   │   ├── config.py
│   │   ├── database.py
│   │   ├── deps.py
│   │   ├── models.py
│   │   ├── schemas.py
│   │   ├── security.py
│   │   ├── seed.py
│   │   └── routers/
│   ├── tests/
│   ├── Dockerfile
│   └── pyproject.toml
└── frontend/
    ├── app/
    ├── components/
    ├── lib/
    ├── Dockerfile
    ├── package.json
    └── package-lock.json
```

The license is MIT. Copyright 2026, André Paulo Dantas de Araújo.

## Português

![Painel do Arca com o resumo do estoque e das tarefas](docs/screenshot.png)

Arca é uma aplicação de estoque e tarefas. O estoque guarda SKU, categoria, quantidade, mínimo, local e custo. As tarefas podem ser ligadas a um item. O painel resume unidades por categoria, situação das tarefas e o que está abaixo do mínimo.

O acesso é por JWT. Todos os usuários autenticados operam o mesmo workspace: a ideia é um almoxarifado compartilhado, não um estoque separado por pessoa.

André Paulo Dantas de Araújo. Doutor em Ciência da Computação pela Universidade Federal Fluminense (UFF).

### Diagrama

![Arquitetura: navegador, Next.js, FastAPI e SQLite](docs/architecture.svg)

```mermaid
flowchart LR
  browser[Navegador]
  web[Next.js]
  api[FastAPI]
  db[(SQLite)]
  browser --> web
  web -->|HTTP JSON e JWT| api
  api --> db
```

O navegador fala com o Next.js. O Next.js chama a API REST. A API valida o JWT e persiste em SQLite via SQLModel. Na subida, as tabelas são criadas e, se o banco estiver vazio, entram os dados de demonstração. O Alembic fica disponível para quem quiser migrações versionadas. A documentação interativa fica em `/docs`.

### Stack

| Camada | Tecnologia | Versão usada neste repositório |
| --- | --- | --- |
| API | Python | 3.12.3 (funciona em 3.11 ou mais novo) |
| API | FastAPI | 0.166 |
| API | Uvicorn | 0.56 |
| API | SQLModel | 0.0.50 |
| API | SQLAlchemy | 2.1 |
| API | Pydantic | 2.14 |
| API | PyJWT e bcrypt | 2.15 e 5.1 |
| Migrações | Alembic | 1.20, opcional |
| Banco | SQLite | arquivo local, padrão |
| Web | Node.js | 22.23 (funciona em 20 ou mais novo) |
| Web | Next.js | 15.5 |
| Web | React | 19.3 |
| Web | TypeScript | 5.7 |
| Web | Tailwind CSS | 3.4 |
| Testes | pytest e httpx | 9.2 e 0.29 |
| CI | GitHub Actions | Python 3.12 e Node.js 22 |

### Como rodar localmente

Os comandos assumem bash (Linux ou macOS).

Pré-requisitos:

- Git 2.x
- Python 3.11 ou superior. Testado com 3.12.3
- Node.js 20 ou superior. Testado com 22.23.5
- npm 10 ou superior. Testado com 10.9.9
- Opcional: Docker Engine 24 ou superior, com Docker Compose v2

1. Clone o repositório e entre na pasta.

```bash
git clone https://github.com/andrepaulodantas/portfolio-api-fastapi-react.git
cd portfolio-api-fastapi-react
```

2. Crie o arquivo de ambiente a partir do exemplo. Não há segredo de produção neste arquivo: `JWT_SECRET` é um valor só para demonstração local. Troque-o se for expor a API fora da sua máquina.

```bash
cp .env.example .env
```

Variáveis:

| Variável | Função |
| --- | --- |
| `DATABASE_URL` | Conexão SQLAlchemy. O padrão é SQLite em `backend/arca.db` quando a API sobe a partir de `backend/` |
| `JWT_SECRET` | Chave HMAC do token. Troque fora da demonstração |
| `JWT_ALGORITHM` | `HS256` |
| `JWT_EXPIRE_MINUTES` | Validade do token. O exemplo usa 720 minutos |
| `CORS_ORIGINS` | Origens do frontend, separadas por vírgula |
| `SEED_ON_STARTUP` | `true` carrega o usuário e o catálogo de demonstração se o banco ainda não tem esse usuário |
| `NEXT_PUBLIC_API_URL` | URL da API vista pelo navegador. O padrão do código é `http://localhost:8000` |
| `API_PORT` / `WEB_PORT` | Portas usadas por `scripts/dev.sh`. 8000 e 3000 |

3. Suba os dois processos com o script. Ele cria um virtualenv isolado em `.venv`, instala a API e o frontend e inicia os dois.

```bash
chmod +x scripts/dev.sh
./scripts/dev.sh
```

- Interface: http://localhost:3000
- Swagger: http://localhost:8000/docs
- Saúde: http://localhost:8000/api/health

O virtualenv fica na raiz do repositório e não entra no Git.

4. Se preferir instalar e subir na mão, use dois terminais.

```bash
python3 -m venv .venv
source .venv/bin/activate
python -m pip install --upgrade pip
pip install -e "./backend[dev]"

cd frontend
npm ci
cd ..
```

Terminal da API, a partir da raiz do repositório:

```bash
source .venv/bin/activate
cd backend
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

Terminal do frontend:

```bash
cd frontend
npm run dev
```

O Next.js usa `http://localhost:8000` quando `NEXT_PUBLIC_API_URL` não está definido. Para apontar para outro host, grave a variável em `frontend/.env.local` antes de subir o frontend.

5. Rode os testes.

```bash
source .venv/bin/activate
cd backend
pytest
cd ../frontend
npm run typecheck
npm run lint
```

`pytest` cobre autenticação, CRUD, paginação, filtros, resumo e a migração opcional do Alembic. No frontend, `typecheck` é o `tsc --noEmit` e `lint` é o ESLint do Next.js. O GitHub Actions repete esses passos em pull requests e em pushes na `main`.

6. Entre com a conta de demonstração.

| Campo | Valor |
| --- | --- |
| E-mail | `demo@arca.local` |
| Senha | `arca-demo` |

A tela de login tem um botão que preenche esses campos. São credenciais de demonstração, gravadas no seed, não uma conta real.

### Alembic

No fluxo padrão a API chama `create_all` na subida e dispensa o Alembic. Para aplicar a migração versionada num banco SQLite vazio:

```bash
source .venv/bin/activate
cd backend
alembic upgrade head
```

Faça isso antes da primeira subida da API. Se a API já criou as tabelas, use `alembic stamp head` para marcar a revisão sem tentar criá-las de novo.

### Docker Compose

Opcional. Sobe a API e o frontend já compilado. O navegador continua chamando a API em `http://localhost:8000`.

```bash
docker compose up --build
```

O arquivo SQLite fica no volume `arca-data`. O `JWT_SECRET` do Compose é o mesmo marcador local do `.env.example`.

### API

Prefixo `/api`. Respostas de erro usam `detail` com um código estável: `invalid_credentials`, `email_taken`, `sku_taken`, `not_found`, `item_not_found`, `invalid_token`. Validação de corpo volta `422`.

Lista de itens: `page` (desde 1), `page_size` (1 a 100), `q` (nome, SKU, local ou categoria), `category`, `low_stock` (`true`/`false`) e `sort` (`name`, `-name`, `quantity`, `-quantity`, `updated_at`, `-updated_at`). O SKU é normalizado em maiúsculas.

Lista de tarefas: `q` (título ou descrição), `status` (`pending`, `in_progress`, `done`), `priority` (`low`, `medium`, `high`), `item_id`, `page` e `page_size`.

| Método | Caminho | Auth | Descrição |
| --- | --- | --- | --- |
| GET | `/` | não | Nome do serviço e link da documentação |
| GET | `/api/health` | não | Saúde do processo |
| POST | `/api/auth/register` | não | Cria usuário e devolve JWT |
| POST | `/api/auth/login` | não | Login com JSON |
| POST | `/api/auth/token` | não | Login OAuth2 em formulário, para o Authorize do Swagger |
| GET | `/api/auth/me` | sim | Usuário do token |
| GET | `/api/items` | sim | Lista paginada com filtro e ordenação |
| POST | `/api/items` | sim | Cria item |
| GET | `/api/items/categories` | sim | Categorias distintas |
| GET | `/api/items/{id}` | sim | Lê um item |
| PATCH | `/api/items/{id}` | sim | Atualiza campos enviados |
| DELETE | `/api/items/{id}` | sim | Remove o item e desvincula tarefas |
| GET | `/api/tasks` | sim | Lista paginada com filtro |
| POST | `/api/tasks` | sim | Cria tarefa |
| GET | `/api/tasks/{id}` | sim | Lê uma tarefa |
| PATCH | `/api/tasks/{id}` | sim | Atualiza campos enviados |
| DELETE | `/api/tasks/{id}` | sim | Remove a tarefa |
| GET | `/api/summary` | sim | Totais, categorias, estoque baixo e tarefas abertas |
| GET | `/docs` | não | Swagger UI |
| GET | `/redoc` | não | ReDoc |
| GET | `/openapi.json` | não | Esquema OpenAPI |

Cabeçalho autenticado: `Authorization: Bearer <token>`.

### Estrutura

```
.
├── .env.example
├── .github/workflows/ci.yml
├── docker-compose.yml
├── LICENSE
├── docs/
│   ├── architecture.svg
│   └── screenshot.png
├── scripts/dev.sh
├── backend/
│   ├── alembic/
│   ├── alembic.ini
│   ├── app/
│   │   ├── main.py
│   │   ├── config.py
│   │   ├── database.py
│   │   ├── deps.py
│   │   ├── models.py
│   │   ├── schemas.py
│   │   ├── security.py
│   │   ├── seed.py
│   │   └── routers/
│   ├── tests/
│   ├── Dockerfile
│   └── pyproject.toml
└── frontend/
    ├── app/
    ├── components/
    ├── lib/
    ├── Dockerfile
    ├── package.json
    └── package-lock.json
```

A licença é MIT. Copyright 2026, André Paulo Dantas de Araújo.
