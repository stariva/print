import { photoResponse } from "@acme/catalog/store";
import { orders } from "~/orders-directory";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  return photoResponse(orders(), (await params).id);
}
