import { approveRequest } from "./approve-request";
import { createCompany } from "./create-company";
import { createRequest } from "./create-request";
import { overview } from "./overview";
import { repeatRequest } from "./repeat-request";

export const b2bRouter = {
  overview,
  createCompany,
  createRequest,
  approveRequest,
  repeatRequest,
};
