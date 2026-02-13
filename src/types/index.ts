export interface QueryRequest {
    query: string;
    limit?: number;
}

export interface QueryResponse {
    documents: Array<{
        id: string;
        content: string;
        metadata?: Record<string, any>;
    }>;
}