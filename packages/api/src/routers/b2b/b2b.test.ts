import { afterAll, beforeAll, describe, expect, it } from "bun:test";
import { b2bRequest, eq } from "@acme/db";
import { call, ORPCError } from "@orpc/server";

import { createSession, setupTestApi } from "../../../test/helpers";
import type { ObjectStorageGateway } from "../../storage-gateway";
import { b2bRouter } from ".";

let api: Awaited<ReturnType<typeof setupTestApi>>;

beforeAll(async () => {
  api = await setupTestApi();
});
afterAll(() => api.close());

async function createCompanyContext() {
  const session = await createSession(api.db);
  const created = await call(
    b2bRouter.createCompany,
    { name: "Studio", city: "Москва" },
    { context: api.context(session) },
  );
  return { session, created };
}

function memoryStorage(configured: boolean) {
  const uploads: {
    key: string;
    body: Uint8Array;
    options: { contentType?: string };
  }[] = [];
  const storage: ObjectStorageGateway & { uploads: typeof uploads } = {
    uploads,
    isStorageConfigured: () => configured,
    uploadBufferToS3: async (key, body, options) => {
      uploads.push({ key, body, options });
    },
    deleteObject: async () => {},
  };
  return storage;
}

describe("b2b company", () => {
  it("requires authentication", async () => {
    const promise = call(b2bRouter.overview, undefined, {
      context: api.context(),
    });
    await expect(promise).rejects.toBeInstanceOf(ORPCError);
    await expect(promise).rejects.toMatchObject({ code: "UNAUTHORIZED" });
  });

  it("creates one owner company and prevents a duplicate", async () => {
    const { session, created } = await createCompanyContext();
    expect(created.membership?.role).toBe("owner");

    const promise = call(
      b2bRouter.createCompany,
      { name: "Other", city: "Москва" },
      { context: api.context(session) },
    );
    await expect(promise).rejects.toMatchObject({ code: "CONFLICT" });
  });
});

describe("b2b requests", () => {
  it("creates, lists and repeats requests only for the owner company", async () => {
    const { session } = await createCompanyContext();
    const context = api.context(session);
    const request = await call(
      b2bRouter.createRequest,
      {
        productType: "Бирки с логотипом",
        quantity: 50,
        requestedDate: "2027-01-20",
        pickupCity: "Москва, ПВЗ Ozon",
        artworkUrl: "https://disk.example.com/logo.pdf",
        note: "Белый PLA, логотип чёрным",
      },
      { context },
    );

    const overview = await call(b2bRouter.overview, undefined, { context });
    expect(overview.requests.map((item) => item.id)).toContain(request?.id);

    await api.db
      .update(b2bRequest)
      .set({
        artworkFileKey: "b2b/company/request/artwork.pdf",
        artworkFileName: "logo.pdf",
        artworkFileSize: 1024,
        artworkContentType: "application/pdf",
      })
      .where(eq(b2bRequest.id, request?.id ?? ""));
    const repeated = await call(
      b2bRouter.repeatRequest,
      { id: request?.id ?? "" },
      { context },
    );
    expect(repeated?.repeatedFromId).toBe(request?.id);
    expect(repeated?.artworkUrl).toBe(request?.artworkUrl);
    expect(repeated?.artworkFileKey).toBe("b2b/company/request/artwork.pdf");
    expect(repeated?.artworkFileName).toBe("logo.pdf");
    expect(repeated?.artworkFileSize).toBe(1024);
    expect(repeated?.artworkContentType).toBe("application/pdf");
    expect(repeated?.status).toBe("new");

    const outsider = await createSession(api.db);
    const promise = call(
      b2bRouter.repeatRequest,
      { id: request?.id ?? "" },
      { context: api.context(outsider) },
    );
    await expect(promise).rejects.toMatchObject({
      code: "COMPANY_NOT_FOUND",
    });
  });

  it("reuses a saved artwork only inside the owner company", async () => {
    const { session } = await createCompanyContext();
    const context = api.context(session);
    const source = await call(
      b2bRouter.createRequest,
      {
        productType: "Бирки с логотипом",
        quantity: 50,
        pickupCity: "Москва, ПВЗ Ozon",
        note: "Исходная заявка",
      },
      { context },
    );
    await api.db
      .update(b2bRequest)
      .set({
        artworkFileKey: "b2b/company/request/artwork.pdf",
        artworkFileName: "logo.pdf",
        artworkFileSize: 1024,
        artworkContentType: "application/pdf",
      })
      .where(eq(b2bRequest.id, source?.id ?? ""));

    const reused = await call(
      b2bRouter.createRequest,
      {
        productType: "Топперы",
        quantity: 30,
        pickupCity: "Москва, ПВЗ Ozon",
        reuseArtworkFromId: source?.id ?? "",
        note: "Новое изделие с тем же логотипом",
      },
      { context },
    );
    expect(reused?.artworkFileKey).toBe("b2b/company/request/artwork.pdf");
    expect(reused?.artworkFileName).toBe("logo.pdf");

    const otherCompany = await createCompanyContext();
    const forbidden = call(
      b2bRouter.createRequest,
      {
        productType: "Топперы",
        quantity: 30,
        pickupCity: "Москва, ПВЗ Ozon",
        reuseArtworkFromId: source?.id ?? "",
        note: "Чужой файл",
      },
      { context: api.context(otherCompany.session) },
    );
    await expect(forbidden).rejects.toMatchObject({
      code: "ARTWORK_NOT_FOUND",
    });
  });

  it("approves only the current quoted price", async () => {
    const { session } = await createCompanyContext();
    const context = api.context(session);
    const request = await call(
      b2bRouter.createRequest,
      {
        productType: "Корпоративные сувениры",
        quantity: 100,
        pickupCity: "Москва, ПВЗ Ozon",
        note: "Логотип в один цвет",
      },
      { context },
    );

    const premature = call(
      b2bRouter.approveRequest,
      { id: request?.id ?? "", quotedTotalCents: 500_000 },
      { context },
    );
    await expect(premature).rejects.toMatchObject({ code: "INVALID_STATE" });

    await api.db
      .update(b2bRequest)
      .set({ status: "quoted", quotedTotalCents: 500_000 })
      .where(eq(b2bRequest.id, request?.id ?? ""));
    const stale = call(
      b2bRouter.approveRequest,
      { id: request?.id ?? "", quotedTotalCents: 400_000 },
      { context },
    );
    await expect(stale).rejects.toMatchObject({ code: "INVALID_STATE" });

    const approved = await call(
      b2bRouter.approveRequest,
      { id: request?.id ?? "", quotedTotalCents: 500_000 },
      { context },
    );
    expect(approved?.status).toBe("approved");

    const again = await call(
      b2bRouter.approveRequest,
      { id: request?.id ?? "", quotedTotalCents: 500_000 },
      { context },
    );
    expect(again?.status).toBe("approved");
  });

  it("validates artwork files and stores uploaded bytes", async () => {
    const { session } = await createCompanyContext();
    const context = api.context(session);
    const invalid = call(
      b2bRouter.createRequest,
      {
        productType: "Бирки с логотипом",
        quantity: 50,
        pickupCity: "Москва, ПВЗ Ozon",
        artwork: new File(["x"], "script.exe", {
          type: "application/octet-stream",
        }),
        note: "Проверка файла",
      },
      { context },
    );
    await expect(invalid).rejects.toMatchObject({ code: "BAD_REQUEST" });

    const unavailableStorage = memoryStorage(false);
    const unavailable = call(
      b2bRouter.createRequest,
      {
        productType: "Бирки с логотипом",
        quantity: 50,
        pickupCity: "Москва, ПВЗ Ozon",
        artwork: new File(["%PDF-1.4"], "logo.pdf", {
          type: "application/pdf",
        }),
        note: "Проверка файла",
      },
      { context: { ...context, storage: unavailableStorage } },
    );
    await expect(unavailable).rejects.toMatchObject({
      code: "STORAGE_UNAVAILABLE",
    });
    expect(unavailableStorage.uploads).toHaveLength(0);

    const storage = memoryStorage(true);
    const created = await call(
      b2bRouter.createRequest,
      {
        productType: "Бирки с логотипом",
        quantity: 50,
        pickupCity: "Москва, ПВЗ Ozon",
        artwork: new File(["%PDF-1.4"], "logo.pdf", {
          type: "application/pdf",
        }),
        note: "Проверка файла",
      },
      { context: { ...context, storage } },
    );
    expect(created?.artworkFileKey).toMatch(/^b2b\/.+\/artwork\.pdf$/);
    expect(created?.artworkFileName).toBe("logo.pdf");
    expect(created?.artworkFileSize).toBe(8);
    expect(created?.artworkContentType).toBe("application/pdf");
    expect(storage.uploads).toHaveLength(1);
    expect(storage.uploads[0]?.key).toBe(created?.artworkFileKey);
    expect(Buffer.from(storage.uploads[0]?.body ?? []).toString()).toBe(
      "%PDF-1.4",
    );
    expect(storage.uploads[0]?.options.contentType).toBe("application/pdf");
  });

  it("validates quantity and product type", async () => {
    const { session } = await createCompanyContext();
    const promise = call(
      b2bRouter.createRequest,
      {
        productType: "x",
        quantity: 0,
        pickupCity: "Москва",
        note: "Тест",
      },
      { context: api.context(session) },
    );
    await expect(promise).rejects.toMatchObject({ code: "BAD_REQUEST" });
  });
});
