# AI Automation Platform

A full-stack visual pipeline automation platform integrating **OpenAI** and **HuggingFace** models, built with **Next.js 14**, **React Flow**, **BullMQ**, and **TypeScript**.

---

## ✨ Features

| Feature | Details |
|---|---|
| **Visual Pipeline Editor** | React Flow drag-and-drop canvas |
| **6 Node Types** | Trigger, OpenAI LLM, HuggingFace, Transform, Condition, Output |
| **OpenAI Integration** | GPT-4o, GPT-4-turbo, GPT-3.5-turbo |
| **HuggingFace Integration** | Text generation, summarization, classification, translation |
| **Task Queue** | BullMQ + Redis for async/scheduled execution |
| **Run History** | Per-pipeline run logs with node-level output and timing |
| **File-backed storage** | No database required — JSON files in `.data/` |

---

## 🚀 Quick Start

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment variables

```bash
cp .env.example .env.local
```

Edit `.env.local`:

```env
OPENAI_API_KEY=sk-...
HUGGINGFACE_API_KEY=hf_...
REDIS_URL=redis://localhost:6379   # optional – required only for queue mode
```

### 3. Start the development server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

### 4. (Optional) Start the BullMQ worker

Requires Redis running locally (`docker run -p 6379:6379 redis`).

```bash
npm run worker
```

---

## 🏗️ Architecture

```
src/
├── app/
│   ├── api/
│   │   ├── pipelines/          # CRUD + run trigger
│   │   └── runs/               # run history
│   ├── page.tsx                # main dashboard
│   └── layout.tsx
├── components/
│   ├── PipelineEditor.tsx      # React Flow editor + palette
│   ├── NodeConfigPanel.tsx     # per-node config sidebar
│   └── RunsPanel.tsx           # run history + detail
├── lib/
│   ├── types.ts                # shared TypeScript types
│   ├── ai/
│   │   └── providers.ts        # OpenAI + HuggingFace adapters
│   ├── engine.ts               # pipeline execution engine
│   ├── queue.ts                # BullMQ queue setup
│   ├── store.ts                # JSON file-backed persistence
│   └── utils.ts
├── store/
│   └── appStore.ts             # Zustand client state
└── worker/
    └── index.ts                # BullMQ worker process
```

---

## 🔧 Node Types

| Node | Provider | Description |
|---|---|---|
| **Trigger** | — | Entry point; passes input to downstream nodes |
| **OpenAI LLM** | OpenAI API | GPT chat completion with prompt templates |
| **HuggingFace** | HF Inference API | Text-gen, summarization, classification, translation |
| **Transform** | — | Template expression using `{{lastOutput}}` or `{{nodeId}}` |
| **Condition** | — | Branch evaluation (eq/neq/contains/gt/lt) |
| **Output** | — | Captures final result under a named key |

---

## 📋 API Reference

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/pipelines` | List all pipelines |
| `POST` | `/api/pipelines` | Create a pipeline |
| `GET` | `/api/pipelines/:id` | Get a pipeline |
| `PUT` | `/api/pipelines/:id` | Update a pipeline |
| `DELETE` | `/api/pipelines/:id` | Delete a pipeline |
| `POST` | `/api/pipelines/:id/run` | Execute a pipeline |
| `GET` | `/api/runs` | List all runs (latest 100) |
| `GET` | `/api/runs/:id` | Get a single run |

### Run body options

```json
{
  "input": "Any text or object to seed the pipeline",
  "queue": false
}
```

Set `"queue": true` to enqueue via BullMQ instead of running synchronously.

---

## 🗺️ Roadmap

- [ ] Cron-based pipeline scheduling
- [ ] Webhook triggers
- [ ] More AI providers (Anthropic Claude, Groq, Ollama)
- [ ] Branching execution paths based on condition output
- [ ] Authentication and multi-user support
- [ ] Export/import pipeline JSON

---

## License

MIT
