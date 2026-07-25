import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '../../../../../constants/queryKeys';
import { ROUTES } from '../../../../../constants/routes';
import { getRequestCategoryById } from '../../../../../services/requests/requestCategoriesService';
import {
  getRequestTypeById,
  createRequestType,
  updateRequestType,
} from '../../../../../services/requests/requestTypesService';
import { getRootTemplate } from '../../../../../services/requests/rootTemplateService';
import { useApprovalPresetLabels } from '../../../shared/components/approvalPresets';

/**
 * Form state, reference-data fetch/hydration, and save logic for
 * RequestTypeEditorPage — split out so the page stays a thin
 * layout/composition shell.
 */
export function useRequestTypeEditorForm({ categoryId, typeId, isEditMode, run, t }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { presets, getLabel } = useApprovalPresetLabels();

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [approvalChainPreset, setApprovalChainPreset] = useState(presets[1] ?? presets[0]);
  const [isActive, setIsActive] = useState(true);
  const [doc, setDoc] = useState(null);
  const [fieldErrors, setFieldErrors] = useState([]);
  const [saving, setSaving] = useState(false);

  // Same key + same queryFn shape as RequestCatalogCategoryPage's own query for
  // this category — they must match exactly, otherwise whichever page fetches
  // last clobbers the other's cache entry for this key (one without
  // `requestTypes`, one with), and invalidation from here can make the
  // category page skip its own refetch and show stale data.
  const { data: category } = useQuery({
    queryKey: queryKeys.requestCategories.detail(categoryId),
    queryFn:  () => getRequestCategoryById(categoryId, { includeTypes: 'true' }),
    enabled:  Boolean(categoryId),
  });

  const { data: existingType } = useQuery({
    queryKey: queryKeys.requestTypes.detail(typeId),
    queryFn:  () => getRequestTypeById(typeId),
    enabled:  isEditMode,
  });

  // Create mode only: fetch the current starter template from the backend
  // instead of a bundled constant, so an admin's edit to it (via the
  // "Edit letterhead" page) is picked up by every type created afterward.
  const { data: rootTemplate } = useQuery({
    queryKey: queryKeys.rootTemplate,
    queryFn:  getRootTemplate,
    enabled:  !isEditMode,
  });

  useEffect(() => {
    if (!existingType) return;
    setName(existingType.name);
    setDescription(existingType.description ?? '');
    setApprovalChainPreset(existingType.approvalChainPreset);
    setIsActive(existingType.isActive);
    setDoc(existingType.formTemplate);
  }, [existingType]);

  useEffect(() => {
    if (isEditMode || !rootTemplate) return;
    setDoc(rootTemplate);
  }, [isEditMode, rootTemplate]);

  const presetOptions = presets.map((p) => ({ value: p, label: getLabel(p) }));

  async function handleSave() {
    const trimmedName = name.trim();
    if (trimmedName.length < 2) {
      setFieldErrors([{ field: 'name', code: 'NAME_TOO_SHORT' }]);
      return;
    }

    setFieldErrors([]);
    const payload = {
      name:                name.trim(),
      description:         description.trim() ? description.trim() : null,
      approvalChainPreset,
      isActive,
      formTemplate:        doc,
      ...(!isEditMode && { categoryId }),
    };

    setSaving(true);
    await run(
      () => (isEditMode ? updateRequestType(typeId, payload) : createRequestType(payload)),
      {
        successMsg: isEditMode ? t('catalog.typeUpdated') : t('catalog.typeCreated'),
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: queryKeys.requestCategories.detail(categoryId) });
          queryClient.invalidateQueries({ queryKey: queryKeys.requestCategories.catalog });
          queryClient.invalidateQueries({ queryKey: queryKeys.requestTypes.root });
          navigate(ROUTES.admin.requestCatalog.category(categoryId));
        },
        // Field-level validation errors get their own inline list instead of
        // the generic toast — return true to tell useApiAction it's handled.
        onError: (err) => {
          const fields = err?.response?.data?.error?.fields;
          if (!fields?.length) return false;
          setFieldErrors(fields);
          return true;
        },
      },
    );
    setSaving(false);
  }

  return {
    category,
    name, setName,
    description, setDescription,
    approvalChainPreset, setApprovalChainPreset,
    isActive, setIsActive,
    doc, setDoc,
    fieldErrors, saving,
    presetOptions,
    handleSave,
  };
}
