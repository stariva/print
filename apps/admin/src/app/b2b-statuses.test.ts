import assert from "node:assert/strict";
import { test } from "node:test";
import { validateB2BStatusChange } from "./b2b-statuses";

const base = {
  currentStatus: "quoted",
  currentQuotedTotalCents: 500_000,
  productionOrderId: null,
  nextStatus: "quoted",
  nextQuotedTotalCents: 500_000,
};

test("Согласование и расчёт требуют сумму", () => {
  assert.equal(validateB2BStatusChange(base), null);
  assert.match(
    validateB2BStatusChange({ ...base, nextQuotedTotalCents: null }) ?? "",
    /укажите сумму/,
  );
});

test("Новая цена после согласования требует повторного расчёта", () => {
  const approved = {
    ...base,
    currentStatus: "approved",
    nextStatus: "approved",
  };
  assert.match(
    validateB2BStatusChange({ ...approved, nextQuotedTotalCents: 600_000 }) ??
      "",
    /повторного согласования/,
  );
  assert.equal(
    validateB2BStatusChange({
      ...approved,
      nextStatus: "quoted",
      nextQuotedTotalCents: 600_000,
    }),
    null,
  );
});

test("Производство создаётся переносом, а цена после него неизменна", () => {
  assert.match(
    validateB2BStatusChange({ ...base, nextStatus: "production" }) ?? "",
    /кнопку передачи/,
  );
  const moved = {
    ...base,
    currentStatus: "production",
    nextStatus: "ready",
    productionOrderId: crypto.randomUUID(),
  };
  assert.equal(validateB2BStatusChange(moved), null);
  assert.match(
    validateB2BStatusChange({ ...moved, nextQuotedTotalCents: 600_000 }) ?? "",
    /нельзя/,
  );
});
