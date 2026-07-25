/** type-management.js — POST create + template validation, PATCH/DELETE. */

import { sampleFormTemplate } from './fixtures.js';

export async function runTypeManagementTests(h, ctx) {
  const { test, section, req } = h;

  section('POST /request-types — create (dispatcher only) + template validation');

  await test('Employee cannot create request type (403)', async () => {
    const { status } = await req('POST', '/api/v1/request-types', {
      cookie: ctx.employeeCookie,
      body: { name: 'Blocked', approvalChainPreset: 'NONE', formTemplate: sampleFormTemplate },
    });
    return status === 403 ? { pass: true } : { pass: false, detail: `status ${status}` };
  });

  await test('Dispatcher can create request type', async () => {
    if (!ctx.hasDispatcherLogin) return { pass: true };
    const { status, json } = await req('POST', '/api/v1/request-types', {
      cookie: ctx.dispatcherCookie,
      body: {
        name: `Test Type ${Date.now()}`,
        description: 'Verify script temporary type',
        categoryId: ctx.accessCategoryId,
        approvalChainPreset: 'STANDARD',
        formTemplate: sampleFormTemplate,
      },
    });
    if (status !== 201 || json?.success !== true) return { pass: false, detail: `status ${status}` };
    ctx.createdTypeId = json.data?.id ?? null;
    return ctx.createdTypeId ? { pass: true } : { pass: false, detail: 'no id returned' };
  });

  await test('Template validation: rejects a doc with zero variables', async () => {
    if (!ctx.hasDispatcherLogin) return { pass: true };
    const { status, json } = await req('POST', '/api/v1/request-types', {
      cookie: ctx.dispatcherCookie,
      body: {
        name: `No Vars ${Date.now()}`, categoryId: ctx.accessCategoryId, approvalChainPreset: 'NONE',
        formTemplate: { type: 'doc', content: [{ type: 'paragraph' }] },
      },
    });
    return status === 400 ? { pass: true } : { pass: false, detail: `status ${status}, body=${JSON.stringify(json)}` };
  });

  await test('Template validation: rejects duplicate variable names', async () => {
    if (!ctx.hasDispatcherLogin) return { pass: true };
    const dupDoc = {
      type: 'doc',
      content: [
        { type: 'paragraph', content: [{ type: 'variable', attrs: { name: 'dup', label: 'A', type: 'text', owner: 'REQUESTER' } }] },
        { type: 'paragraph', content: [{ type: 'variable', attrs: { name: 'dup', label: 'B', type: 'text', owner: 'REQUESTER' } }] },
      ],
    };
    const { status, json } = await req('POST', '/api/v1/request-types', {
      cookie: ctx.dispatcherCookie,
      body: { name: `Dup ${Date.now()}`, categoryId: ctx.accessCategoryId, approvalChainPreset: 'NONE', formTemplate: dupDoc },
    });
    const hasFieldError = json?.error?.fields?.some((f) => f.code === 'DUPLICATE_NAME');
    return status === 400 && hasFieldError ? { pass: true } : { pass: false, detail: `status ${status}, body=${JSON.stringify(json)}` };
  });

  await test('Template validation: rejects a dropdown with no options', async () => {
    if (!ctx.hasDispatcherLogin) return { pass: true };
    const doc = {
      type: 'doc',
      content: [{ type: 'paragraph', content: [
        { type: 'variable', attrs: { name: 'choice', label: 'Choice', type: 'dropdown', owner: 'REQUESTER' } },
      ] }],
    };
    const { status } = await req('POST', '/api/v1/request-types', {
      cookie: ctx.dispatcherCookie,
      body: { name: `NoOpts ${Date.now()}`, categoryId: ctx.accessCategoryId, approvalChainPreset: 'NONE', formTemplate: doc },
    });
    return status === 400 ? { pass: true } : { pass: false, detail: `status ${status}` };
  });

  await test('Template validation: rejects an owner not present in the chosen chain preset', async () => {
    if (!ctx.hasDispatcherLogin) return { pass: true };
    const doc = {
      type: 'doc',
      content: [{ type: 'paragraph', content: [
        { type: 'variable', attrs: { name: 'itField', label: 'IT field', type: 'text', owner: 'INFO_RESP_DICK' } },
      ] }],
    };
    // STANDARD's chain is [LINE_MANAGER, GENERAL_DIRECTOR] — INFO_RESP_DICK has no step here.
    const { status, json } = await req('POST', '/api/v1/request-types', {
      cookie: ctx.dispatcherCookie,
      body: { name: `BadOwner ${Date.now()}`, categoryId: ctx.accessCategoryId, approvalChainPreset: 'STANDARD', formTemplate: doc },
    });
    const hasFieldError = json?.error?.fields?.some((f) => f.code === 'OWNER_NOT_IN_CHAIN');
    return status === 400 && hasFieldError ? { pass: true } : { pass: false, detail: `status ${status}, body=${JSON.stringify(json)}` };
  });

  await test('Template validation: rejects a manually-authored REQUESTER-owned signature field', async () => {
    if (!ctx.hasDispatcherLogin) return { pass: true };
    // 6F5g made the employee's own signature fully automatic — a template can
    // no longer author one manually for the REQUESTER.
    const doc = {
      type: 'doc',
      content: [{ type: 'paragraph', content: [
        { type: 'variable', attrs: { name: 'sig', label: 'Signature', type: 'signature', owner: 'REQUESTER' } },
      ] }],
    };
    const { status } = await req('POST', '/api/v1/request-types', {
      cookie: ctx.dispatcherCookie,
      body: { name: `SigReq ${Date.now()}`, categoryId: ctx.accessCategoryId, approvalChainPreset: 'NONE', formTemplate: doc },
    });
    return status === 400 ? { pass: true } : { pass: false, detail: `status ${status}` };
  });

  await test('Template validation: rejects a NUMBER field with min greater than max', async () => {
    if (!ctx.hasDispatcherLogin) return { pass: true };
    const doc = {
      type: 'doc',
      content: [{ type: 'paragraph', content: [
        { type: 'variable', attrs: { name: 'qty', label: 'Quantity', type: 'number', owner: 'REQUESTER', min: 10, max: 1 } },
      ] }],
    };
    const { status, json } = await req('POST', '/api/v1/request-types', {
      cookie: ctx.dispatcherCookie,
      body: { name: `MinMax ${Date.now()}`, categoryId: ctx.accessCategoryId, approvalChainPreset: 'NONE', formTemplate: doc },
    });
    const hasFieldError = json?.error?.fields?.some((f) => f.code === 'MIN_GREATER_THAN_MAX');
    return status === 400 && hasFieldError ? { pass: true } : { pass: false, detail: `status ${status}, body=${JSON.stringify(json)}` };
  });

  await test('Template validation: rejects a NUMBER field with a non-numeric min (garbage bypassing NaN comparisons)', async () => {
    if (!ctx.hasDispatcherLogin) return { pass: true };
    const doc = {
      type: 'doc',
      content: [{ type: 'paragraph', content: [
        { type: 'variable', attrs: { name: 'qty', label: 'Quantity', type: 'number', owner: 'REQUESTER', min: 'not-a-number' } },
      ] }],
    };
    const { status, json } = await req('POST', '/api/v1/request-types', {
      cookie: ctx.dispatcherCookie,
      body: { name: `BadBounds ${Date.now()}`, categoryId: ctx.accessCategoryId, approvalChainPreset: 'NONE', formTemplate: doc },
    });
    const hasFieldError = json?.error?.fields?.some((f) => f.code === 'INVALID_NUMBER_BOUNDS');
    return status === 400 && hasFieldError ? { pass: true } : { pass: false, detail: `status ${status}, body=${JSON.stringify(json)}` };
  });

  await test('Template validation: rejects a DATE field whose compareField does not exist', async () => {
    if (!ctx.hasDispatcherLogin) return { pass: true };
    const doc = {
      type: 'doc',
      content: [{ type: 'paragraph', content: [
        { type: 'variable', attrs: { name: 'endDate', label: 'End date', type: 'date', owner: 'REQUESTER', compareField: 'doesNotExist' } },
      ] }],
    };
    const { status, json } = await req('POST', '/api/v1/request-types', {
      cookie: ctx.dispatcherCookie,
      body: { name: `BadCompare ${Date.now()}`, categoryId: ctx.accessCategoryId, approvalChainPreset: 'NONE', formTemplate: doc },
    });
    const hasFieldError = json?.error?.fields?.some((f) => f.code === 'COMPARE_FIELD_NOT_FOUND');
    return status === 400 && hasFieldError ? { pass: true } : { pass: false, detail: `status ${status}, body=${JSON.stringify(json)}` };
  });

  await test('Dispatcher invalid body rejected (400)', async () => {
    if (!ctx.hasDispatcherLogin) return { pass: true };
    const { status } = await req('POST', '/api/v1/request-types', { cookie: ctx.dispatcherCookie, body: { name: 'x' } });
    return status === 400 ? { pass: true } : { pass: false, detail: `status ${status}` };
  });

  section('PATCH/DELETE /request-types/:id');

  await test('Dispatcher can deactivate request type', async () => {
    if (!ctx.hasDispatcherLogin) return { pass: true };
    const { status, json } = await req('PATCH', `/api/v1/request-types/${ctx.createdTypeId}`, {
      cookie: ctx.dispatcherCookie, body: { isActive: false },
    });
    return status === 200 && json?.data?.isActive === false ? { pass: true } : { pass: false, detail: `status ${status}` };
  });

  await test('Employee cannot see inactive type (404)', async () => {
    const { status } = await req('GET', `/api/v1/request-types/${ctx.createdTypeId}`, { cookie: ctx.employeeCookie });
    return status === 404 ? { pass: true } : { pass: false, detail: `status ${status}` };
  });

  await test('Dispatcher can delete the temporary request type (cleanup)', async () => {
    if (!ctx.hasDispatcherLogin) return { pass: true };
    const { status, json } = await req('DELETE', `/api/v1/request-types/${ctx.createdTypeId}`, { cookie: ctx.dispatcherCookie });
    return status === 200 && json?.success === true ? { pass: true } : { pass: false, detail: `status ${status}` };
  });

  section('POST /requests — submission-time field constraints (NUMBER/DATE)');

  let constraintsTypeId = null;

  await test('Dispatcher creates a throwaway type with NUMBER min/max + DATE disallowPast constraints', async () => {
    if (!ctx.hasDispatcherLogin) return { pass: true };
    const doc = {
      type: 'doc',
      content: [
        { type: 'paragraph', content: [
          { type: 'variable', attrs: { name: 'qty', label: 'Quantity', type: 'number', owner: 'REQUESTER', min: 1, max: 10 } },
        ] },
        { type: 'paragraph', content: [
          { type: 'variable', attrs: { name: 'startDate', label: 'Start date', type: 'date', owner: 'REQUESTER', disallowPast: true } },
        ] },
      ],
    };
    const { status, json } = await req('POST', '/api/v1/request-types', {
      cookie: ctx.dispatcherCookie,
      body: { name: `Constraints ${Date.now()}`, categoryId: ctx.accessCategoryId, approvalChainPreset: 'NONE', formTemplate: doc },
    });
    if (status !== 201) return { pass: false, detail: `status ${status}` };
    constraintsTypeId = json.data?.id ?? null;
    return constraintsTypeId ? { pass: true } : { pass: false, detail: 'no id returned' };
  });

  await test('Submitting a NUMBER value above max is rejected (400)', async () => {
    if (!ctx.hasDispatcherLogin || !constraintsTypeId) return { pass: true };
    const { status } = await req('POST', '/api/v1/requests', {
      cookie: ctx.employeeCookie,
      body: { requestTypeId: constraintsTypeId, formData: { qty: 99, startDate: '2026-12-31' }, submit: true },
    });
    return status === 400 ? { pass: true } : { pass: false, detail: `status ${status}` };
  });

  await test('Submitting a garbage DATE string is rejected (400)', async () => {
    if (!ctx.hasDispatcherLogin || !constraintsTypeId) return { pass: true };
    const { status } = await req('POST', '/api/v1/requests', {
      cookie: ctx.employeeCookie,
      body: { requestTypeId: constraintsTypeId, formData: { qty: 5, startDate: 'not-a-date' }, submit: true },
    });
    return status === 400 ? { pass: true } : { pass: false, detail: `status ${status}` };
  });

  await test('Submitting a disallowPast DATE in the past is rejected (400)', async () => {
    if (!ctx.hasDispatcherLogin || !constraintsTypeId) return { pass: true };
    const { status } = await req('POST', '/api/v1/requests', {
      cookie: ctx.employeeCookie,
      body: { requestTypeId: constraintsTypeId, formData: { qty: 5, startDate: '2020-01-01' }, submit: true },
    });
    return status === 400 ? { pass: true } : { pass: false, detail: `status ${status}` };
  });

  await test('Submitting valid values within constraints succeeds (201)', async () => {
    if (!ctx.hasDispatcherLogin || !constraintsTypeId) return { pass: true };
    const { status } = await req('POST', '/api/v1/requests', {
      cookie: ctx.employeeCookie,
      body: { requestTypeId: constraintsTypeId, formData: { qty: 5, startDate: '2026-12-31' }, submit: true },
    });
    return status === 201 ? { pass: true } : { pass: false, detail: `status ${status}` };
  });

  await test('Dispatcher deletes the throwaway constraints type (cleanup)', async () => {
    if (!ctx.hasDispatcherLogin || !constraintsTypeId) return { pass: true };
    const { status } = await req('DELETE', `/api/v1/request-types/${constraintsTypeId}`, { cookie: ctx.dispatcherCookie });
    return status === 200 ? { pass: true } : { pass: false, detail: `status ${status}` };
  });
}
