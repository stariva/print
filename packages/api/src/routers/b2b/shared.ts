import {
  and,
  asc,
  b2bCompany,
  b2bCompanyMember,
  b2bRequest,
  desc,
  eq,
} from "@acme/db";

import type { ORPCContext } from "../../orpc";

type Context = ORPCContext & {
  session: { user: { id: string } };
};

export async function currentCompany(context: Context) {
  const rows = await context.db
    .select({
      company: b2bCompany,
      membership: b2bCompanyMember,
    })
    .from(b2bCompanyMember)
    .innerJoin(b2bCompany, eq(b2bCompany.id, b2bCompanyMember.companyId))
    .where(eq(b2bCompanyMember.userId, context.session.user.id))
    .orderBy(asc(b2bCompanyMember.createdAt))
    .limit(1);
  return rows[0] ?? null;
}

export async function companyRequests(context: Context, companyId: string) {
  return context.db
    .select()
    .from(b2bRequest)
    .where(eq(b2bRequest.companyId, companyId))
    .orderBy(desc(b2bRequest.createdAt))
    .limit(100);
}

export async function ownedRequest(
  context: Context,
  companyId: string,
  requestId: string,
) {
  const rows = await context.db
    .select()
    .from(b2bRequest)
    .where(
      and(eq(b2bRequest.id, requestId), eq(b2bRequest.companyId, companyId)),
    )
    .limit(1);
  return rows[0] ?? null;
}
