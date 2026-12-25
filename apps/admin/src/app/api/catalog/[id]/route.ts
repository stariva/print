import { photoResponse } from "@acme/catalog/store";
import { getOwner } from "~/auth";
import { directory } from "../../../workshop-store";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  if (!(await getOwner())) return new Response(null, { status: 403 });
  return photoResponse(directory(), (await params).id, true);
}
