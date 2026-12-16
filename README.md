
## PREDICTRA

Predictra is an AI-powered system that uses real-time evidence to answer questions about future events, using open betting markets from [Polymarket](https://polymarket.com).

For example, if you ask "Who will win the Ballon d'Or?", Predictra finds up to 5 relevant open markets and replies with a short, direct answer and the market data that supports it.

**Main benefit:** you get a clear answer backed by current market data, in the same language as your question, without having to search and interpret the markets yourself.


## SCHEMA

```text
                         ┌───────────────┐
                         │     USER      │
                         └───────┬───────┘
                                 │
                                 ▼
                  ┌──────────────────────────┐
                  │         NEXT.JS          │
                  │         API Routes       │
                  └────────────┬─────────────┘
                               │
             ┌─────────────────┼─────────────────┐
             │                 │                 │
             ▼                 ▼                 ▼

    ┌────────────────┐ ┌────────────────┐ ┌──────────────────────┐
    │ AUTHENTICATION │ │ AI PROCESSING  │ │ DATA PERSISTENCE     │
    ├────────────────┤ ├────────────────┤ ├──────────────────────┤
    │                │ │                │ │                      │
    │  Better Auth   │ │    AI Agent    │ │    Prisma ORM        │
    │                │ │       │        │ │        │             │
    │ Login          │ │       ▼        │ │        ▼             │
    │ Logout         │ │    AI Model    │ │ Supabase PostgreSQL  │
    │ Sessions       │ │       │        │ │        │             │
    │                │ │       ▼        │ │    ┌───┴────┐        │
    │       │        │ │  AI Response   │ │    ▼        ▼        │
    │       ▼        │ │                │ │ Conversation Message │
    │  User Session  │ │                │ │    Table    Table    │
    │                │ │                │ │                      │
    └────────────────┘ └────────────────┘ └──────────────────────┘


    ┌──────────────────────────────────────────────────────────┐
    │              AI EVALUATION · DEVELOPMENT / CI            │
    ├──────────────────────────────────────────────────────────┤
    │                                                          │
    │   Promptfoo                                              │
    │   ├── Prompt testing                                     │
    │   ├── Response quality                                   │
    │   └── Safety evaluation                                  │
    │                                                          │
    │   Evaluates AI Agent and AI Model                        │
    └──────────────────────────────────────────────────────────┘
```


## AI ANSWER EVALUATION

[Promptfoo](https://www.promptfoo.dev) runs automated test cases and reports which ones pass or fail. Each YAML file in `repo/evals` covers a different area:

| File | What it checks |
| --- | --- |
| `message-evaluation.yml` | The prediction API rejects an empty message with `INVALID_PROMPT_MESSAGE` and accepts a valid question. |
| `testing-evaluation.yml` | The AI model follows the testing rules in `repo/docs/testing.md`, such as writing a test before the code. |

These evaluations do not check yet whether a prediction matches the Polymarket data.

**Run an evaluation:**

```bash
npx promptfoo eval -c repo/evals/message-evaluation.yml
```

`message-evaluation.yml` needs the app running at `http://localhost:3000`. `testing-evaluation.yml` needs Ollama running with the `qwen3:1.7b` model.


## AI ANSWER TRANSLATION

- **Language detection:** the `@prospectbase/lingua` library detects the language of the user's question. It does not translate anything.
- **Translation:** Polymarket data arrives in English. The AI model is told to write the whole answer in the detected language, keeping only proper names (people, parties, teams) unchanged.
- **Supported languages:** English, Spanish, Italian, Greek, German, French, Portuguese, Dutch, Polish, Turkish, Chinese, Japanese, Korean and Hindi.
- **Default language:** if the language cannot be identified with enough confidence, the answer is in English.


## HOW AN ANSWER IS BUILT

Predictra covers three topics: sports, politics and cryptocurrency.

1. **Validate the question** (`prediction.validation.ts`): rejects messages that are shorter than 5 characters, or a single word that contains numbers (e.g. "hellow12").

2. **Search Polymarket** (`polymarket.http.ts`): requests the active events that match the question from the Polymarket API.

3. **Select the markets** (`polymarket.data.ts`): discards closed markets and, when it recognizes the competition, election or crypto price in the question, markets about a different one. It keeps up to 5 markets, each with its outcomes, their probabilities and a link.

4. **Detect the language** (`prediction.agent.ts`): identifies the language of the question and gets the section headings for it from `languages.data.ts`.

5. **Write the answer** (`prediction.agent.ts`): the AI model is told to use only the selected markets and never to invent a probability. The answer has two sections:
   - **Direct Answer**: one or two sentences with the most likely outcome and its probability.
   - **Market Data**: the Polymarket data that supports the direct answer.

**Examples**

The headings and the content of both sections are written in the language of the question:

| Question | Language | Section headings |
| --- | --- | --- |
| "Who will win the Ballon d'Or?" | English | Direct Answer / Market Data |
| "¿Quién ganará el Balón de Oro?" | Spanish | Respuesta directa / Datos del mercado |
| "Chi vincerà il Pallone d'Oro?" | Italian | Risposta diretta / Dati di mercato |
