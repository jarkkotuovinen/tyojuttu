# AWS Bedrock Integration for TaskFlow

## Overview

This document describes the integration of AWS Bedrock (Generative AI) into the TaskFlow project management platform. A dedicated Service C provides AI/ML capabilities to both Service A and Service B.

---

## Updated High-Level Architecture

```
┌──────────────────────────────────────────────────────────────────────┐
│                          AWS Cloud                                    │
├──────────────────────────────────────────────────────────────────────┤
│                                                                        │
│  ┌──────────────┐              ┌──────────────┐                      │
│  │   Route 53   │              │  CloudFront  │                      │
│  │     DNS      │              │     CDN      │                      │
│  └──────┬───────┘              └──────┬───────┘                      │
│         │                             │                               │
│  ┌──────▼──────────────────────────────▼──────┐                      │
│  │     Application Load Balancer (ALB)        │                      │
│  └──────┬──────────────┬─────────────┬────────┘                      │
│         │              │             │                                │
│  ┌──────▼────────┐ ┌──▼──────────┐ ┌▼─────────────┐                 │
│  │   Service A   │ │  Service B  │ │  Service C   │                 │
│  │   (Python)    │ │  (Node.js)  │ │  (Python)    │                 │
│  │               │ │             │ │              │                 │
│  │  FastAPI      │ │  NestJS     │ │  FastAPI     │                 │
│  │  PostgreSQL   │ │  DynamoDB   │ │  + Bedrock   │                 │
│  │  + MobX       │ │  + Zustand  │ │  AI Service  │                 │
│  └───────┬───────┘ └──────┬──────┘ └──────┬───────┘                 │
│          │                │               │                          │
│          │     Internal API Calls        │                          │
│          └────────────────┼───────────────┘                          │
│                           │                                           │
│                    ┌──────▼───────┐                                  │
│                    │  AWS Bedrock │                                  │
│                    │  Foundation   │                                  │
│                    │  Models       │                                  │
│                    ├──────────────┤                                  │
│                    │ • Claude 3.5 │                                  │
│                    │ • Claude 3   │                                  │
│                    │ • Titan      │                                  │
│                    │ • Llama 3    │                                  │
│                    └──────────────┘                                  │
│                                                                        │
│  ┌────────────────────────────────────────────────────┐              │
│  │              Shared AWS Services                    │              │
│  ├────────────────────────────────────────────────────┤              │
│  │  • Cognito • S3 • SES • CloudWatch                 │              │
│  │  • Sentry • Grafana                                │              │
│  │  • Vector Store (pgvector in PostgreSQL)           │              │
│  │  • ElastiCache Redis (AI response caching)         │              │
│  └────────────────────────────────────────────────────┘              │
│                                                                        │
└────────────────────────────────────────────────────────────────────────┘
```

---

## AI Use Cases

### 1. Intelligent Task Generation
- **Input**: Project description
- **Output**: Structured task breakdown with estimates
- **Model**: Claude 3.5 Sonnet
- **Example**: "Build a mobile app" → 15 specific tasks with dependencies

### 2. Smart Summarization
- **Input**: Long-form content (comments, updates, documents)
- **Output**: Concise summaries
- **Model**: Claude 3 Haiku (fast & cost-effective)
- **Example**: 50 comments → 3-sentence summary of key points

### 3. Natural Language Search
- **Input**: Natural language query
- **Output**: Relevant projects/tasks using semantic search
- **Model**: Titan Embeddings + Vector Search
- **Example**: "urgent backend issues" → tasks matching semantic meaning

### 4. AI Assistant/Chatbot
- **Input**: User questions about projects
- **Output**: Contextual answers using RAG
- **Model**: Claude 3.5 Sonnet with context
- **Example**: "What's blocking the mobile team?" → AI analyzes data and responds

### 5. Automated Report Generation
- **Input**: Project ID + time period
- **Output**: Natural language project report
- **Model**: Claude 3.5 Sonnet
- **Example**: Generate weekly status reports automatically

### 6. Document Analysis
- **Input**: Uploaded files (requirements, specs)
- **Output**: Extracted insights and action items
- **Model**: Claude 3.5 Sonnet
- **Example**: Meeting notes → list of action items

### 7. Smart Suggestions
- **Input**: Task details
- **Output**: Priority, assignee, and deadline suggestions
- **Model**: Claude 3 Haiku
- **Example**: Analyze task and suggest "High priority, assign to backend team"

### 8. Meeting Notes Processing
- **Input**: Meeting transcript
- **Output**: Summary + action items
- **Model**: Claude 3.5 Sonnet
- **Example**: Convert 1-hour meeting transcript to actionable tasks

---

## Service C: AI/ML Service Architecture

```
┌──────────────────────────────────────────────────────────────────┐
│                    Service C - AI/ML Service                      │
├──────────────────────────────────────────────────────────────────┤
│                                                                    │
│  Frontend (Optional - AI Chat Interface)                          │
│  ┌─────────────────────────────────────────────────────────────┐ │
│  │  Next.js + Zustand                                           │ │
│  │  Pages:                                                       │ │
│  │  • /ai-assistant - Chat interface                            │ │
│  │  • /ai/insights - AI-generated insights dashboard            │ │
│  │  • Embedded components in Service A & B                      │ │
│  └────────────────────────┬─────────────────────────────────────┘ │
│                           │                                        │
│                           │ REST API                               │
│                           ▼                                        │
│  Backend (FastAPI on Lambda)                                      │
│  ┌─────────────────────────────────────────────────────────────┐ │
│  │  AI Endpoints:                                               │ │
│  │                                                               │ │
│  │  POST /api/ai/generate-tasks                                 │ │
│  │       Input: project description                             │ │
│  │       Output: suggested task breakdown                       │ │
│  │                                                               │ │
│  │  POST /api/ai/summarize                                      │ │
│  │       Input: text/document                                   │ │
│  │       Output: summary                                        │ │
│  │                                                               │ │
│  │  POST /api/ai/chat                                           │ │
│  │       Input: user query + context                            │ │
│  │       Output: AI response                                    │ │
│  │                                                               │ │
│  │  POST /api/ai/analyze-document                               │ │
│  │       Input: S3 file key                                     │ │
│  │       Output: extracted insights                             │ │
│  │                                                               │ │
│  │  POST /api/ai/search                                         │ │
│  │       Input: natural language query                          │ │
│  │       Output: relevant projects/tasks                        │ │
│  │                                                               │ │
│  │  POST /api/ai/suggest-priority                               │ │
│  │       Input: task details                                    │ │
│  │       Output: priority suggestion + reasoning                │ │
│  │                                                               │ │
│  │  Modules:                                                     │ │
│  │  • BedrockService - Core Bedrock integration                 │ │
│  │  • PromptManager - Prompt templates & versioning             │ │
│  │  • ContextBuilder - RAG context preparation                  │ │
│  │  • CacheService - Response caching                           │ │
│  │  • VectorStore - Embeddings storage                          │ │
│  └────────────────────────┬─────────────────────────────────────┘ │
│                           │                                        │
│                           ▼                                        │
│  ┌─────────────────────────────────────────────────────────────┐ │
│  │                    AWS Bedrock                               │ │
│  │                                                               │ │
│  │  Models:                                                      │ │
│  │  • Claude 3.5 Sonnet - Main reasoning & generation           │ │
│  │  • Claude 3 Haiku - Fast responses, summaries                │ │
│  │  • Titan Embeddings - Vector embeddings for search           │ │
│  │  • Llama 3 - Alternative model option                        │ │
│  │                                                               │ │
│  │  Features:                                                    │ │
│  │  • Streaming responses                                        │ │
│  │  • Model switching based on use case                         │ │
│  │  • Token usage tracking                                       │ │
│  └─────────────────────────────────────────────────────────────┘ │
│                           │                                        │
│                           ▼                                        │
│  ┌─────────────────────────────────────────────────────────────┐ │
│  │  Vector Store (pgvector in PostgreSQL)                       │ │
│  │                                                               │ │
│  │  Collections:                                                 │ │
│  │  • project_embeddings                                         │ │
│  │  • task_embeddings                                            │ │
│  │  • document_embeddings                                        │ │
│  │  • conversation_history                                       │ │
│  │                                                               │ │
│  │  Purpose: RAG (Retrieval Augmented Generation)               │ │
│  └─────────────────────────────────────────────────────────────┘ │
│                                                                    │
└────────────────────────────────────────────────────────────────────┘
```

---

## RAG (Retrieval Augmented Generation) Architecture

```
┌────────────────────────────────────────────────────────────┐
│                    RAG Implementation                       │
├────────────────────────────────────────────────────────────┤
│                                                             │
│  User Query: "What are the blockers in the mobile project?"│
│      │                                                      │
│      ▼                                                      │
│  ┌──────────────────────────────────────────────────────┐ │
│  │  1. Query Embedding (Titan Embeddings)               │ │
│  │     Convert query to vector                           │ │
│  └──────────────────┬───────────────────────────────────┘ │
│                     │                                      │
│                     ▼                                      │
│  ┌──────────────────────────────────────────────────────┐ │
│  │  2. Vector Search (pgvector)                         │ │
│  │     Find similar projects, tasks, comments           │ │
│  └──────────────────┬───────────────────────────────────┘ │
│                     │                                      │
│                     ▼                                      │
│  ┌──────────────────────────────────────────────────────┐ │
│  │  3. Context Assembly                                  │ │
│  │     - Top 5 relevant tasks                            │ │
│  │     - Recent comments                                 │ │
│  │     - Project metadata                                │ │
│  └──────────────────┬───────────────────────────────────┘ │
│                     │                                      │
│                     ▼                                      │
│  ┌──────────────────────────────────────────────────────┐ │
│  │  4. Prompt Construction                               │ │
│  │     System: You are a project assistant...            │ │
│  │     Context: [Retrieved information]                  │ │
│  │     Query: What are the blockers...                   │ │
│  └──────────────────┬───────────────────────────────────┘ │
│                     │                                      │
│                     ▼                                      │
│  ┌──────────────────────────────────────────────────────┐ │
│  │  5. Bedrock Claude 3.5                                │ │
│  │     Generate contextual response                      │ │
│  └──────────────────┬───────────────────────────────────┘ │
│                     │                                      │
│                     ▼                                      │
│  Response: "Based on recent updates, there are 3 blockers:│
│   1. API integration delayed (Task #245)                  │
│   2. Waiting for design approval (Task #289)             │
│   3. Database migration issues (Task #301)"              │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

---

## AI Service Integration Flow

```
┌────────────┐         ┌────────────┐         ┌────────────┐
│ Service A  │         │ Service C  │         │  Bedrock   │
│  (REST)    │         │  (AI API)  │         │  (Models)  │
└─────┬──────┘         └─────┬──────┘         └─────┬──────┘
      │                      │                       │
      │  1. User creates     │                       │
      │     new project      │                       │
      │     "Build mobile    │                       │
      │      app"            │                       │
      │                      │                       │
      │  2. POST /api/ai/    │                       │
      │     generate-tasks   │                       │
      ├─────────────────────>│                       │
      │                      │                       │
      │                      │  3. Build context     │
      │                      │     + prompt          │
      │                      │                       │
      │                      │  4. Call Bedrock      │
      │                      │     with Claude 3.5   │
      │                      ├──────────────────────>│
      │                      │                       │
      │                      │  5. Generate tasks    │
      │                      │<──────────────────────┤
      │                      │                       │
      │                      │  6. Parse & validate  │
      │                      │     response          │
      │                      │                       │
      │  7. Return suggested │                       │
      │     task list        │                       │
      │<─────────────────────┤                       │
      │                      │                       │
      │  8. User approves    │                       │
      │     & creates tasks  │                       │
      │                      │                       │
```

---

## Project Structure

```
service-c/
├── backend/
│   ├── app/
│   │   ├── api/
│   │   │   ├── ai_chat.py
│   │   │   ├── ai_generation.py
│   │   │   ├── ai_analysis.py
│   │   │   └── ai_search.py
│   │   ├── services/
│   │   │   ├── bedrock_service.py        # Core Bedrock client
│   │   │   ├── embedding_service.py       # Titan embeddings
│   │   │   ├── prompt_manager.py          # Prompt templates
│   │   │   ├── context_builder.py         # RAG context
│   │   │   ├── vector_store.py            # pgvector integration
│   │   │   └── cache_service.py           # Redis/ElastiCache
│   │   ├── models/
│   │   │   ├── ai_request.py
│   │   │   ├── ai_response.py
│   │   │   └── conversation.py
│   │   ├── core/
│   │   │   ├── config.py
│   │   │   ├── auth.py
│   │   │   └── clients.py                 # Service A/B clients
│   │   └── main.py
│   ├── prompts/
│   │   ├── task_generation.txt
│   │   ├── summarization.txt
│   │   ├── analysis.txt
│   │   └── chat_system.txt
│   ├── requirements.txt
│   └── lambda_handler.py
│
└── frontend/
    ├── src/
    │   ├── app/
    │   │   ├── ai-assistant/
    │   │   │   └── page.tsx
    │   │   └── ai-insights/
    │   │       └── page.tsx
    │   ├── components/
    │   │   ├── AIChat.tsx
    │   │   ├── TaskGenerator.tsx
    │   │   ├── DocumentAnalyzer.tsx
    │   │   └── InsightsDashboard.tsx
    │   ├── stores/
    │   │   └── aiStore.ts
    │   └── lib/
    │       └── ai-api-client.ts
    └── package.json
```

---

## Implementation Examples

### 1. Bedrock Service Core

```python
# app/services/bedrock_service.py
import boto3
import json
from typing import AsyncIterator, Dict, Any
from botocore.config import Config

class BedrockService:
    def __init__(self):
        self.config = Config(
            region_name='us-east-1',
            retries={'max_attempts': 3, 'mode': 'adaptive'}
        )
        self.client = boto3.client('bedrock-runtime', config=self.config)

        self.models = {
            'claude-3.5': 'anthropic.claude-3-5-sonnet-20241022-v2:0',
            'claude-3-haiku': 'anthropic.claude-3-haiku-20240307-v1:0',
            'titan-embed': 'amazon.titan-embed-text-v2:0',
            'llama-3': 'meta.llama3-70b-instruct-v1:0'
        }

    async def generate(
        self,
        prompt: str,
        system_prompt: str = "",
        model: str = "claude-3.5",
        max_tokens: int = 2000,
        temperature: float = 0.7,
        stream: bool = False
    ) -> str | AsyncIterator[str]:
        """Generate text using Bedrock models"""

        model_id = self.models.get(model, self.models['claude-3.5'])

        # Claude-specific format
        if 'claude' in model:
            body = {
                "anthropic_version": "bedrock-2023-05-31",
                "max_tokens": max_tokens,
                "temperature": temperature,
                "messages": [
                    {"role": "user", "content": prompt}
                ]
            }

            if system_prompt:
                body["system"] = system_prompt

            if stream:
                return self._stream_claude(model_id, body)
            else:
                response = self.client.invoke_model(
                    modelId=model_id,
                    body=json.dumps(body)
                )
                result = json.loads(response['body'].read())
                return result['content'][0]['text']

    async def _stream_claude(
        self,
        model_id: str,
        body: Dict[str, Any]
    ) -> AsyncIterator[str]:
        """Stream responses from Claude"""
        response = self.client.invoke_model_with_response_stream(
            modelId=model_id,
            body=json.dumps(body)
        )

        for event in response['body']:
            chunk = json.loads(event['chunk']['bytes'])
            if chunk['type'] == 'content_block_delta':
                if 'delta' in chunk and 'text' in chunk['delta']:
                    yield chunk['delta']['text']

    async def generate_embeddings(self, texts: list[str]) -> list[list[float]]:
        """Generate embeddings using Titan"""
        embeddings = []

        for text in texts:
            body = json.dumps({
                "inputText": text,
                "dimensions": 1024,
                "normalize": True
            })

            response = self.client.invoke_model(
                modelId=self.models['titan-embed'],
                body=body
            )

            result = json.loads(response['body'].read())
            embeddings.append(result['embedding'])

        return embeddings
```

### 2. Task Generation Endpoint

```python
# app/api/ai_generation.py
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from ..services.bedrock_service import BedrockService
from ..services.prompt_manager import PromptManager

router = APIRouter()

class TaskGenerationRequest(BaseModel):
    project_name: str
    project_description: str
    duration_weeks: int = 4
    team_size: int = 3

class GeneratedTask(BaseModel):
    title: str
    description: str
    estimated_hours: int
    priority: str
    dependencies: list[str] = []

class TaskGenerationResponse(BaseModel):
    tasks: list[GeneratedTask]
    reasoning: str

@router.post("/api/ai/generate-tasks", response_model=TaskGenerationResponse)
async def generate_tasks(
    request: TaskGenerationRequest,
    bedrock: BedrockService = Depends()
):
    """Generate task breakdown from project description"""

    # Load prompt template
    prompt_manager = PromptManager()
    system_prompt = prompt_manager.get_template("task_generation_system")

    user_prompt = f"""
Project Name: {request.project_name}

Project Description:
{request.project_description}

Duration: {request.duration_weeks} weeks
Team Size: {request.team_size} people

Please generate a comprehensive task breakdown for this project.
Include task titles, descriptions, time estimates, priorities, and dependencies.
Return the response as a JSON array of tasks.
"""

    try:
        # Generate with Claude 3.5
        response = await bedrock.generate(
            prompt=user_prompt,
            system_prompt=system_prompt,
            model="claude-3.5",
            temperature=0.7,
            max_tokens=3000
        )

        # Parse response (assuming JSON format)
        import json
        result = json.loads(response)

        return TaskGenerationResponse(
            tasks=[GeneratedTask(**task) for task in result['tasks']],
            reasoning=result.get('reasoning', '')
        )

    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Failed to generate tasks: {str(e)}"
        )
```

### 3. Vector Store with pgvector

```python
# app/services/vector_store.py
from typing import List, Tuple
import asyncpg
from .embedding_service import EmbeddingService

class VectorStore:
    def __init__(self, db_connection_string: str):
        self.connection_string = db_connection_string
        self.embedding_service = EmbeddingService()

    async def init_db(self):
        """Initialize pgvector extension and tables"""
        conn = await asyncpg.connect(self.connection_string)

        await conn.execute('CREATE EXTENSION IF NOT EXISTS vector')

        await conn.execute('''
            CREATE TABLE IF NOT EXISTS embeddings (
                id SERIAL PRIMARY KEY,
                entity_type VARCHAR(50),
                entity_id INTEGER,
                text TEXT,
                embedding vector(1024),
                metadata JSONB,
                created_at TIMESTAMP DEFAULT NOW()
            )
        ''')

        await conn.execute('''
            CREATE INDEX IF NOT EXISTS embeddings_vector_idx
            ON embeddings
            USING ivfflat (embedding vector_cosine_ops)
            WITH (lists = 100)
        ''')

        await conn.close()

    async def add_embedding(
        self,
        entity_type: str,
        entity_id: int,
        text: str,
        metadata: dict = None
    ):
        """Add text and its embedding to the vector store"""
        embedding = await self.embedding_service.generate_embedding(text)

        conn = await asyncpg.connect(self.connection_string)

        await conn.execute('''
            INSERT INTO embeddings (entity_type, entity_id, text, embedding, metadata)
            VALUES ($1, $2, $3, $4, $5)
        ''', entity_type, entity_id, text, embedding, metadata or {})

        await conn.close()

    async def search(
        self,
        query: str,
        entity_type: str = None,
        limit: int = 5
    ) -> List[Tuple[int, str, float, dict]]:
        """Search for similar embeddings"""
        query_embedding = await self.embedding_service.generate_embedding(query)

        conn = await asyncpg.connect(self.connection_string)

        where_clause = ""
        if entity_type:
            where_clause = f"WHERE entity_type = '{entity_type}'"

        results = await conn.fetch(f'''
            SELECT entity_id, text, 1 - (embedding <=> $1) AS similarity, metadata
            FROM embeddings
            {where_clause}
            ORDER BY embedding <=> $1
            LIMIT $2
        ''', query_embedding, limit)

        await conn.close()

        return [(r['entity_id'], r['text'], r['similarity'], r['metadata'])
                for r in results]
```

### 4. Frontend AI Chat Component

```tsx
// src/components/AIChat.tsx
'use client';

import { useState } from 'react';
import { useAIStore } from '@/stores/aiStore';

interface Message {
  role: 'user' | 'assistant';
  content: string;
}

export default function AIChat() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);

  const sendMessage = async () => {
    if (!input.trim()) return;

    const userMessage = { role: 'user' as const, content: input };
    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setLoading(true);

    try {
      const response = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: input,
          history: messages.slice(-5), // Last 5 messages for context
        }),
      });

      const data = await response.json();

      setMessages(prev => [...prev, {
        role: 'assistant',
        content: data.response,
      }]);
    } catch (error) {
      console.error('Failed to send message:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-full">
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.map((msg, idx) => (
          <div
            key={idx}
            className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            <div
              className={`max-w-[70%] rounded-lg p-3 ${
                msg.role === 'user'
                  ? 'bg-blue-500 text-white'
                  : 'bg-gray-200 text-gray-900'
              }`}
            >
              {msg.content}
            </div>
          </div>
        ))}
        {loading && (
          <div className="flex justify-start">
            <div className="bg-gray-200 rounded-lg p-3">
              <div className="animate-pulse">Thinking...</div>
            </div>
          </div>
        )}
      </div>

      <div className="border-t p-4">
        <div className="flex gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && sendMessage()}
            placeholder="Ask about your projects..."
            className="flex-1 border rounded-lg px-4 py-2"
            disabled={loading}
          />
          <button
            onClick={sendMessage}
            disabled={loading}
            className="bg-blue-500 text-white px-6 py-2 rounded-lg hover:bg-blue-600 disabled:opacity-50"
          >
            Send
          </button>
        </div>
      </div>
    </div>
  );
}
```

---

## CDK Infrastructure

```typescript
// lib/bedrock-stack.ts
import * as cdk from 'aws-cdk-lib';
import * as iam from 'aws-cdk-lib/aws-iam';
import * as lambda from 'aws-cdk-lib/aws-lambda';
import * as elasticache from 'aws-cdk-lib/aws-elasticache';
import { Construct } from 'constructs';

export interface BedrockStackProps extends cdk.StackProps {
  vpc: ec2.IVpc;
}

export class BedrockStack extends cdk.Stack {
  public readonly bedrockRole: iam.Role;
  public readonly aiLambda: lambda.Function;

  constructor(scope: Construct, id: string, props: BedrockStackProps) {
    super(scope, id, props);

    // IAM Role for Bedrock access
    this.bedrockRole = new iam.Role(this, 'BedrockExecutionRole', {
      assumedBy: new iam.ServicePrincipal('lambda.amazonaws.com'),
      managedPolicies: [
        iam.ManagedPolicy.fromAwsManagedPolicyName(
          'service-role/AWSLambdaBasicExecutionRole'
        ),
        iam.ManagedPolicy.fromAwsManagedPolicyName(
          'service-role/AWSLambdaVPCAccessExecutionRole'
        ),
      ],
    });

    // Add Bedrock permissions
    this.bedrockRole.addToPolicy(new iam.PolicyStatement({
      actions: [
        'bedrock:InvokeModel',
        'bedrock:InvokeModelWithResponseStream',
      ],
      resources: [
        `arn:aws:bedrock:${this.region}::foundation-model/anthropic.claude-3-5-sonnet-20241022-v2:0`,
        `arn:aws:bedrock:${this.region}::foundation-model/anthropic.claude-3-haiku-20240307-v1:0`,
        `arn:aws:bedrock:${this.region}::foundation-model/amazon.titan-embed-text-v2:0`,
        `arn:aws:bedrock:${this.region}::foundation-model/meta.llama3-70b-instruct-v1:0`,
      ],
    }));

    // ElastiCache Redis for caching AI responses
    const cacheSecurityGroup = new ec2.SecurityGroup(this, 'CacheSecurityGroup', {
      vpc: props.vpc,
      description: 'Security group for AI cache',
    });

    const cacheSubnetGroup = new elasticache.CfnSubnetGroup(
      this,
      'CacheSubnetGroup',
      {
        description: 'Subnet group for AI response cache',
        subnetIds: props.vpc.privateSubnets.map(subnet => subnet.subnetId),
      }
    );

    const cacheCluster = new elasticache.CfnCacheCluster(
      this,
      'AICacheCluster',
      {
        cacheNodeType: 'cache.t3.micro',
        engine: 'redis',
        numCacheNodes: 1,
        cacheSubnetGroupName: cacheSubnetGroup.ref,
        vpcSecurityGroupIds: [cacheSecurityGroup.securityGroupId],
      }
    );

    // Lambda function for AI service
    this.aiLambda = new lambda.Function(this, 'AIServiceLambda', {
      runtime: lambda.Runtime.PYTHON_3_11,
      handler: 'lambda_handler.handler',
      code: lambda.Code.fromAsset('service-c/backend'),
      role: this.bedrockRole,
      timeout: cdk.Duration.seconds(60),
      memorySize: 1024,
      vpc: props.vpc,
      vpcSubnets: { subnetType: ec2.SubnetType.PRIVATE_WITH_EGRESS },
      environment: {
        REDIS_HOST: cacheCluster.attrRedisEndpointAddress,
        REDIS_PORT: cacheCluster.attrRedisEndpointPort,
        REGION: this.region,
      },
    });

    // Allow Lambda to access Redis
    cacheSecurityGroup.addIngressRule(
      ec2.Peer.securityGroupId(this.aiLambda.connections.securityGroups[0].securityGroupId),
      ec2.Port.tcp(6379),
      'Allow Lambda to access Redis'
    );

    // Outputs
    new cdk.CfnOutput(this, 'AILambdaArn', {
      value: this.aiLambda.functionArn,
      description: 'AI Service Lambda Function ARN',
    });

    new cdk.CfnOutput(this, 'RedisEndpoint', {
      value: `${cacheCluster.attrRedisEndpointAddress}:${cacheCluster.attrRedisEndpointPort}`,
      description: 'Redis cache endpoint',
    });
  }
}
```

---

## Implementation Roadmap

### Phase 6: AI/ML Service Setup (Week 9-10)

```
Service C Development
├── Infrastructure
│   ├── Enable Bedrock in AWS account
│   ├── Request model access (Claude, Titan, Llama)
│   ├── Add pgvector extension to PostgreSQL
│   ├── Configure IAM roles for Bedrock access
│   └── Set up ElastiCache Redis for caching
│
├── Backend Core
│   ├── FastAPI project structure
│   ├── Bedrock client wrapper
│   │   ├── Model selection logic
│   │   ├── Streaming support
│   │   ├── Error handling & retries
│   │   └── Token usage tracking
│   ├── Embedding service
│   │   ├── Generate embeddings with Titan
│   │   └── Batch processing
│   └── Vector store integration
│       ├── pgvector setup
│       ├── Index management
│       └── Similarity search
│
├── AI Features - Phase 1
│   ├── Task Generation
│   │   ├── Prompt engineering
│   │   ├── API endpoint
│   │   └── Frontend component
│   ├── Document Summarization
│   │   ├── S3 integration
│   │   ├── Text extraction
│   │   └── Summary generation
│   └── Smart Search
│       ├── Embedding pipeline
│       ├── Vector search
│       └── Natural language queries
│
└── AI Features - Phase 2
    ├── AI Chat Assistant
    │   ├── Conversation management
    │   ├── Context injection (RAG)
    │   ├── Streaming responses
    │   └── Chat UI
    ├── Automated Insights
    │   ├── Project health analysis
    │   ├── Risk detection
    │   └── Recommendations
    └── Report Generation
        ├── Template system
        ├── Data aggregation
        └── Natural language reports
```

---

## Cost Estimation

### Bedrock Pricing (us-east-1)

| Model | Input Cost | Output Cost |
|-------|-----------|-------------|
| Claude 3.5 Sonnet | $3.00 / 1M tokens | $15.00 / 1M tokens |
| Claude 3 Haiku | $0.25 / 1M tokens | $1.25 / 1M tokens |
| Titan Embeddings | $0.10 / 1M tokens | - |

### Usage Scenarios

**Light Usage (10k AI requests/month):**
- Task generation: ~500 tokens avg → $0.50
- Summarization: ~300 tokens avg → $0.30
- Chat: ~800 tokens avg → $2.00
- Embeddings: ~200k tokens → $0.02
- **AI Total: ~$3-5/month**

**Medium Usage (100k AI requests/month):**
- Task generation: 5M tokens → $22.50
- Summarization: 3M tokens → $13.50
- Chat: 8M tokens → $72.00
- Embeddings: 2M tokens → $0.20
- **AI Total: ~$110-150/month**

**Additional Infrastructure:**
- ElastiCache Redis (cache.t3.micro): ~$15/month
- pgvector: $0 (uses existing PostgreSQL)

### Cost Optimization Strategies

1. **Use Claude 3 Haiku for simple tasks** (10x cheaper than Sonnet)
2. **Implement aggressive caching**:
   - Cache identical queries for 24 hours
   - Cache summaries for 1 week
   - Use Redis for fast lookups
3. **Use pgvector instead of OpenSearch** (saves ~$700/month)
4. **Batch embedding requests** (reduce API calls)
5. **Set rate limits per user** (prevent abuse)
6. **Smart model selection**:
   - Haiku: Summaries, simple Q&A
   - Sonnet: Complex reasoning, task generation
7. **Prompt optimization** (reduce token usage)

**Recommended for Development:**
- pgvector in PostgreSQL (no extra cost)
- Start with Claude 3 Haiku
- 24hr cache for similar queries
- **Additional cost: ~$20-30/month**

---

## Security Considerations

1. **IAM Permissions**: Least privilege access to Bedrock models
2. **Input Validation**: Sanitize all user inputs before sending to Bedrock
3. **Output Filtering**: Filter AI responses for sensitive data
4. **Rate Limiting**: Per-user and per-IP rate limits
5. **Audit Logging**: Log all AI requests/responses for compliance
6. **PII Protection**: Don't send sensitive user data to Bedrock
7. **Cost Monitoring**: Set billing alarms for unexpected usage
8. **Model Access**: Request only required models

---

## Monitoring & Observability

### CloudWatch Metrics
- Token usage per model
- Request latency
- Error rates
- Cost per request
- Cache hit rate

### Custom Dashboards
- AI feature usage analytics
- Model performance comparison
- Cost breakdown by feature
- User engagement metrics

### Alerts
- Unexpected cost spikes
- High error rates
- Slow response times
- Low cache hit rates

---

## Next Steps

1. **Enable Bedrock**: Request model access in AWS console
2. **Set up pgvector**: Add extension to PostgreSQL
3. **Implement BedrockService**: Core client wrapper
4. **Build first feature**: Start with task generation
5. **Add caching**: Implement Redis caching layer
6. **Deploy & test**: Test with real data
7. **Monitor costs**: Track usage and optimize
8. **Iterate**: Add more AI features based on user feedback
