/**
 * form-template.js — validate submitted formData against a request type template.
 */

import { createError } from './errors.js';

function isEmpty(value, type) {
  if (value === undefined || value === null) return true;
  if (type === 'checkbox') return value !== true;
  if (typeof value === 'string') return value.trim() === '';
  return false;
}

/**
 * @param {{ fields: Array }} formTemplate
 * @param {Record<string, unknown>} formData
 * @param {{ partial?: boolean }} [options] — allow missing non-required fields (drafts)
 */
export function validateFormData(formTemplate, formData, { partial = false } = {}) {
  const fields = formTemplate?.fields ?? [];
  const issues = [];

  for (const field of fields) {
    const value = formData?.[field.name];

    if (field.required && !partial && isEmpty(value, field.type)) {
      issues.push({ field: field.name, message: `${field.label} is required` });
      continue;
    }

    if (value === undefined || value === null || value === '') continue;

    if (field.type === 'number' && typeof value !== 'number' && Number.isNaN(Number(value))) {
      issues.push({ field: field.name, message: `${field.label} must be a number` });
    }

    if (field.type === 'checkbox' && typeof value !== 'boolean') {
      issues.push({ field: field.name, message: `${field.label} must be true or false` });
    }

    if (field.type === 'select' && field.options?.length) {
      const allowed = field.options.map((o) => o.value);
      if (!allowed.includes(String(value))) {
        issues.push({ field: field.name, message: `${field.label} has an invalid option` });
      }
    }
  }

  if (issues.length > 0) {
    const err = createError(400, 'Form validation failed');
    err.fields = issues;
    throw err;
  }
}
