import { ChromaClient } from 'chromadb';

interface EmbeddingResponse {
  object: string;
  data: Array<{
    object: string;
    embedding: number[];
    index: number;
  }>;
  model: string;
  usage: {
    prompt_tokens: number;
    total_tokens: number;
  };
}

export class ChromaDbClient {
  private readonly client: ChromaClient;
  private readonly collectionName: string;
  private readonly embeddingUrl: string;
  private readonly embeddingModel: string;

  constructor(
    baseURL: string = 'http://127.0.0.1:8000',
    collectionName: string = 'ExchangeResearch',
    embeddingUrl: string = 'http://127.0.0.1:12434/engines/llama.cpp/v1/embeddings',
    embeddingModel: string = 'ai/embeddinggemma',
  ) {
    this.collectionName = collectionName;
    this.embeddingUrl = embeddingUrl;
    this.embeddingModel = embeddingModel;
    const url = new URL(baseURL);
    this.client = new ChromaClient({
      host: url.hostname,
      port: Number(url.port) || (url.protocol === 'https:' ? 443 : 80),
      ssl: url.protocol === 'https:',
    });
  }

  private async generateEmbedding(text: string): Promise<number[]> {
    const response = await fetch(this.embeddingUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: this.embeddingModel,
        input: text,
      }),
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`Embedding API error: ${response.status} - ${error}`);
    }

    const data = (await response.json()) as EmbeddingResponse;

    if (!data.data || data.data.length === 0) {
      throw new Error('No embedding returned from API');
    }

    const firstEmbedding = data.data[0];
    if (!firstEmbedding?.embedding) {
      throw new Error('Invalid embedding data received');
    }
    return firstEmbedding.embedding;
  }

  async queryCollection(queryText: string, nResults: number = 5) {
    try {
      const collection = await this.client.getCollection({
        name: this.collectionName,
      });

      // Generate embedding for query text using the same local model
      const queryEmbedding = await this.generateEmbedding(queryText);

      const results = await collection.query({
        queryEmbeddings: [queryEmbedding],
        nResults: nResults,
      });

      // Format results for better readability
      const documents = results.documents[0] || [];
      const metadatas = results.metadatas[0] || [];
      const distances = results.distances?.[0] || [];

      return documents.map((doc, idx) => ({
        document: doc,
        metadata: metadatas[idx],
        distance: distances[idx],
      }));
    } catch (error) {
      console.error('Failed to query collection:', error);
      throw error;
    }
  }
}
