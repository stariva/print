import { describe, expect, test } from "bun:test";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { env } from "@acme/config";

import {
  buildObjectUrl,
  downloadObject,
  generateS3Key,
  type StorageConfig,
  uploadBufferToS3,
} from "./s3";

const yandex: StorageConfig = {
  provider: "yandex",
  bucket: "acme-files",
  region: "ru-central1",
  accessKeyId: "key",
  secretAccessKey: "secret",
  endpoint: "https://storage.yandexcloud.net",
  forcePathStyle: false,
};

const minio: StorageConfig = {
  provider: "s3",
  bucket: "files.acme.com",
  region: "us-east-1",
  accessKeyId: "minio",
  secretAccessKey: "password",
  endpoint: "http://localhost:9002",
  forcePathStyle: true,
};

const aws: StorageConfig = {
  provider: "s3",
  bucket: "acme-files",
  region: "eu-central-1",
  accessKeyId: "key",
  secretAccessKey: "secret",
  forcePathStyle: false,
};

describe("buildObjectUrl", () => {
  test("Yandex Cloud uses virtual-hosted style", () => {
    expect(buildObjectUrl(yandex, "uploads/photo 1.png")).toBe(
      "https://acme-files.storage.yandexcloud.net/uploads/photo%201.png",
    );
  });

  test("MinIO uses path style", () => {
    expect(buildObjectUrl(minio, "uploads/photo 1.png")).toBe(
      "http://localhost:9002/files.acme.com/uploads/photo%201.png",
    );
  });

  test("AWS without an endpoint", () => {
    expect(buildObjectUrl(aws, "/uploads/photo.png")).toBe(
      "https://acme-files.s3.eu-central-1.amazonaws.com/uploads/photo.png",
    );
  });
});

describe("generateS3Key", () => {
  test("prefixes uploads with a timestamp and a unique id", () => {
    const key = generateS3Key("report.pdf");
    expect(key).toMatch(/^uploads\/\d+-[a-f0-9]{12}-report\.pdf$/);
    expect(generateS3Key("report.pdf")).not.toBe(key);
  });

  test("temporary uploads land under temp/", () => {
    expect(generateS3Key("/avatar.png", true)).toMatch(
      /^temp\/\d+-[a-f0-9]{12}-avatar\.png$/,
    );
  });
});

describe("S3 objects", () => {
  test("uploads and downloads bytes through an S3-compatible endpoint", async () => {
    const objects = new Map<string, Buffer>();
    const server = createServer((request, response) => {
      const chunks: Buffer[] = [];
      request.on("data", (chunk: Buffer) => chunks.push(chunk));
      request.on("end", () => {
        const path = new URL(request.url ?? "/", "http://localhost").pathname;
        const key = decodeURIComponent(path.replace(/^\/b2b-test\//, ""));
        if (request.method === "PUT") {
          objects.set(key, Buffer.concat(chunks));
          response.writeHead(200, { ETag: '"test-upload"' });
          response.end();
          return;
        }
        const body = objects.get(key);
        if (!body || request.method !== "GET") {
          response.writeHead(404);
          response.end();
          return;
        }
        response.writeHead(200, {
          "Content-Type": "application/pdf",
          "Content-Length": body.byteLength,
        });
        response.end(body);
      });
    });
    await new Promise<void>((resolve) => {
      server.listen(0, "127.0.0.1", resolve);
    });

    try {
      const port = (server.address() as AddressInfo).port;
      env.AWS_ACCESS_KEY_ID = "test";
      env.AWS_SECRET_ACCESS_KEY = "secret";
      env.AWS_S3_ENDPOINT = `http://127.0.0.1:${port}`;
      env.AWS_S3_FORCE_PATH_STYLE = "true";
      env.AWS_S3_BUCKET = "b2b-test";

      await uploadBufferToS3(
        "b2b/company/artwork.pdf",
        new Uint8Array(Buffer.from("%PDF-1.4")),
        "application/pdf",
      );
      const downloaded = await downloadObject("b2b/company/artwork.pdf");
      expect(Buffer.from(downloaded.body).toString()).toBe("%PDF-1.4");
      expect(downloaded.contentType).toBe("application/pdf");
    } finally {
      await new Promise<void>((resolve, reject) => {
        server.close((error) => (error ? reject(error) : resolve()));
      });
    }
  });
});
