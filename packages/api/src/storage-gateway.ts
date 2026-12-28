export interface ObjectStorageGateway {
  isStorageConfigured(): boolean;
  uploadBufferToS3(
    key: string,
    body: Uint8Array,
    options: {
      contentType?: string;
      contentDisposition?: string;
      metadata?: Record<string, string>;
    },
  ): Promise<unknown>;
  deleteObject(key: string): Promise<void>;
}
