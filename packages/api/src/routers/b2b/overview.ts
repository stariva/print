import { protectedProcedure } from "../../orpc";
import { companyRequests, currentCompany } from "./shared";

export const overview = protectedProcedure.handler(async ({ context }) => {
  const current = await currentCompany(context);
  if (!current) return { company: null, membership: null, requests: [] };
  return {
    ...current,
    requests: await companyRequests(context, current.company.id),
  };
});
