# AI Automation Platform

Uma plataforma full-stack de automação visual de pipelines integrando modelos **OpenAI** e **HuggingFace**, construída com **Next.js 14**, **React Flow**, **BullMQ** e **TypeScript**.

---

## ✨ Funcionalidades

| Funcionalidade | Detalhes |
|---|---|
| **Editor Visual de Pipelines** | Canvas drag-and-drop com React Flow |
| **6 Tipos de Nó** | Trigger, OpenAI LLM, HuggingFace, Transform, Condition, Output |
| **Integração OpenAI** | GPT-4o-mini (padrão), GPT-4o, GPT-4-turbo, GPT-3.5-turbo |
| **Integração HuggingFace** | Geração de texto, sumarização, classificação, tradução |
| **Fila de Tarefas** | BullMQ + Redis para execução assíncrona/agendada |
| **Histórico de Execuções** | Logs por pipeline com saída e tempo de cada nó |
| **Persistência em arquivo** | Sem banco de dados — arquivos JSON em `.data/` (até 200 runs mantidos) |
| **Queue Dashboard** | Interface Bull Board em `/api/queue-dashboard` (requer Redis) |

---

## 🚀 Quick Start

### 1. Instalar dependências

```bash
npm install
```

### 2. Configurar variáveis de ambiente

```bash
cp .env.example .env.local
```

Edite `.env.local`:

```env
OPENAI_API_KEY=sk-...
HUGGINGFACE_API_KEY=hf_...
REDIS_URL=redis://localhost:6379      # opcional – necessário apenas para modo fila
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

### 3. Iniciar o servidor de desenvolvimento

```bash
npm run dev
```

Acesse [http://localhost:3000](http://localhost:3000)

> **Windows:** use o script `start.bat` para iniciar o servidor diretamente.

### 4. (Opcional) Iniciar o worker BullMQ

Requer Redis rodando localmente (`docker run -p 6379:6379 redis`).

```bash
npm run worker
```

---

## 🏗️ Arquitetura

```
src/
├── app/
│   ├── api/
│   │   ├── pipelines/          # CRUD + trigger de execução
│   │   └── runs/               # histórico de execuções
│   ├── page.tsx                # dashboard principal
│   └── layout.tsx
├── components/
│   ├── PipelineEditor.tsx      # editor React Flow + paleta de nós
│   ├── NodeConfigPanel.tsx     # sidebar de configuração por nó
│   └── RunsPanel.tsx           # histórico de execuções + detalhes
├── lib/
│   ├── types.ts                # tipos TypeScript compartilhados
│   ├── ai/
│   │   └── providers.ts        # adaptadores OpenAI + HuggingFace
│   ├── engine.ts               # motor de execução de pipelines (Kahn's toposort)
│   ├── queue.ts                # configuração da fila BullMQ
│   ├── store.ts                # persistência em arquivos JSON (.data/)
│   └── utils.ts
├── store/
│   └── appStore.ts             # estado client-side com Zustand
└── worker/
    └── index.ts                # processo worker BullMQ
```

---

## 🔧 Tipos de Nó

| Nó | Provedor | Descrição |
|---|---|---|
| **Trigger** | — | Ponto de entrada; passa o input para os nós seguintes |
| **OpenAI LLM** | OpenAI API | Chat completion com templates de prompt (padrão: `gpt-4o-mini`) |
| **HuggingFace** | HF Inference API | Geração de texto, sumarização, classificação, tradução (padrão: `mistralai/Mistral-7B-Instruct-v0.2`) |
| **Transform** | — | Expressão de template usando `{{lastOutput}}` ou `{{nodeId}}` |
| **Condition** | — | Avaliação de branch (eq/neq/contains/gt/lt) — retorna `"true"` ou `"false"` |
| **Output** | — | Captura o resultado final sob uma chave nomeada |

### Expressões de template (Transform)

O nó Transform interpola variáveis no formato `{{variavel}}`. Exemplos:

| Expressão | Resultado |
|---|---|
| `{{lastOutput}}` | Saída do último nó executado |
| `{{nodeId}}` | Saída de um nó específico pelo seu ID |
| `{{input}}` | Valor de entrada original do pipeline |

---

## 📋 Referência da API

| Método | Endpoint | Descrição |
|---|---|---|
| `GET` | `/api/pipelines` | Listar todos os pipelines |
| `POST` | `/api/pipelines` | Criar um pipeline |
| `GET` | `/api/pipelines/:id` | Obter um pipeline |
| `PUT` | `/api/pipelines/:id` | Atualizar um pipeline |
| `DELETE` | `/api/pipelines/:id` | Deletar um pipeline |
| `POST` | `/api/pipelines/:id/run` | Executar um pipeline |
| `GET` | `/api/runs` | Listar todas as execuções (últimas 200) |
| `GET` | `/api/runs/:id` | Obter uma execução específica |

### Opções do corpo de execução

```json
{
  "input": "Qualquer texto ou objeto para alimentar o pipeline",
  "queue": false
}
```

Use `"queue": true` para enfileirar via BullMQ em vez de executar de forma síncrona.

---

## 🗺️ Roadmap

- [ ] Agendamento de pipelines com cron
- [ ] Triggers via webhook
- [ ] Mais provedores de IA (Anthropic Claude, Groq, Ollama)
- [ ] Caminhos de execução com branching baseado em condição
- [ ] Autenticação e suporte multi-usuário
- [ ] Export/import de pipeline em JSON

---

## Licença

MIT
