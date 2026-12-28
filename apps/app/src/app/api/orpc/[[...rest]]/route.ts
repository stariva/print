import { appRouter, createORPCContext } from "@acme/api";
import { logger } from "@acme/config";
import { B2B_ARTWORK_MAX_SIZE } from "@acme/validators";
import { TmpFileUploadHandlerPlugin } from "@orpc/node";
import { onError } from "@orpc/server";
import { RPCHandler } from "@orpc/server/fetch";

const maxBodySize = {
  memory: 2 * 1024 * 1024,
  file: B2B_ARTWORK_MAX_SIZE,
  stream: B2B_ARTWORK_MAX_SIZE,
};

const handler = new RPCHandler(appRouter, {
  plugins: [new TmpFileUploadHandlerPlugin({ maxBodySize })],
  interceptors: [
    onError((error) => {
      logger.error("orpc.handler_error", error);
    }),
  ],
});

async function handleRequest(request: Request) {
  const { auth } = await import("~/auth/server");

  const session = await auth.api.getSession({ headers: request.headers });

  const { response } = await handler.handle(request, {
    prefix: "/api/orpc",
    context: createORPCContext({
      headers: request.headers,
      session,
    }),
  });

  return response ?? new Response("Not found", { status: 404 });
}

export const HEAD = handleRequest;
export const GET = handleRequest;
export const POST = handleRequest;
export const PUT = handleRequest;
export const PATCH = handleRequest;
export const DELETE = handleRequest;
