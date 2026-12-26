export const getSmsTemplateVariables = (template, recipientName) => {
  const defaults =
    template?.default_variables ||
    template?.defaultVariables ||
    template?.variables ||
    [];
  const templateBody = template?.message_body ?? template?.body ?? "";
  const placeholderCount = (templateBody.match(/\{#[a-zA-Z]+#\}/g) || []).length;
  const variableDefaults = Array.isArray(defaults) ? defaults : [];
  const variableCount = Math.max(placeholderCount, variableDefaults.length);

  return Array.from({ length: variableCount }, (_, index) => {
    if (index === 0) return recipientName || "Customer";
    return variableDefaults[index] ?? "";
  });
};

export const renderSmsPreview = (templateBody = "", variables = []) => {
  if (!templateBody) return "";
  let idx = 0;
  return templateBody.replace(/\{#[a-zA-Z]+#\}/g, (match) => {
    const val = variables[idx];
    idx += 1;
    return val !== undefined && String(val).trim() !== "" ? val : match;
  });
};
