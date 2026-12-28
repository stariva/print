export const b2bStatuses = [
  ["new", "Новая"],
  ["quoted", "Рассчитана"],
  ["approved", "Согласована"],
  ["production", "В производстве"],
  ["ready", "Готова"],
  ["completed", "Завершена"],
  ["cancelled", "Отменена"],
] as const;

export function validateB2BStatusChange({
  currentStatus,
  currentQuotedTotalCents,
  productionOrderId,
  nextStatus,
  nextQuotedTotalCents,
}: {
  currentStatus: string;
  currentQuotedTotalCents: number | null;
  productionOrderId: string | null;
  nextStatus: string;
  nextQuotedTotalCents: number | null;
}) {
  if (productionOrderId && nextQuotedTotalCents !== currentQuotedTotalCents)
    return "После передачи в производство сумму менять нельзя.";
  if (
    (nextStatus === "quoted" || nextStatus === "approved") &&
    nextQuotedTotalCents === null
  )
    return "Для расчёта и согласования укажите сумму предложения.";
  if (
    currentStatus === "approved" &&
    nextQuotedTotalCents !== currentQuotedTotalCents &&
    nextStatus !== "quoted"
  )
    return "Изменение суммы требует повторного согласования. Выберите статус «Рассчитана».";
  if (
    nextStatus === "production" &&
    currentStatus !== "production" &&
    !productionOrderId
  )
    return "Используйте кнопку передачи в производство после согласования.";
  return null;
}
