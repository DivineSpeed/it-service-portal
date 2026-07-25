/**
 * RequestCatalogCategoriesPage — dispatcher-only catalog entry point.
 * Categories are cards; types are managed inside each category.
 */

import { useMemo, useState, useCallback } from 'react';
import { message } from 'antd';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useQuery, useQueryClient } from '@tanstack/react-query';

import useAuthStore from '../../../../../store/authStore';
import { isAdminManager as checkIsAdminManager } from '../../../../../constants/roles';
import { useApiAction } from '../../../../../hooks/useApiAction';
import { queryKeys } from '../../../../../constants/queryKeys';
import { ROUTES } from '../../../../../constants/routes';
import {
  createRequestCategory,
  deleteRequestCategory,
  getRequestCategoriesAdmin,
  updateRequestCategory,
} from '../../../../../services/requests/requestCategoriesService';

import RequestCategoriesToolbar from '../components/RequestCategoriesToolbar';
import RequestCategoryCards from '../components/RequestCategoryCards';
import CategoryFormModal from '../components/CategoryFormModal';
import CategoryDeactivateConfirmModal from '../components/CategoryDeactivateConfirmModal';
import { slugify } from '../utils/slugify';

import './RequestCatalog.css';
import '../../../../users/admin/pages/UsersPage.css';

export default function RequestCatalogCategoriesPage() {
  const { t } = useTranslation('requests');
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const isAdminManager = checkIsAdminManager(user?.role);

  const [msgApi, ctxHolder] = message.useMessage();
  const run = useApiAction(msgApi);
  const queryClient = useQueryClient();

  const [search, setSearch] = useState('');
  const [showInactive, setShowInactive] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deactivateOpen, setDeactivateOpen] = useState(false);
  const [deactivateCat, setDeactivateCat] = useState(null);
  const [deactivating, setDeactivating] = useState(false);

  const { data: categories = [], isLoading, refetch } = useQuery({
    queryKey: queryKeys.requestCategories.admin,
    queryFn:  getRequestCategoriesAdmin,
    enabled:  isAdminManager,
  });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return categories
      .filter((c) => (showInactive ? true : c.isActive))
      .filter((c) => !q
        || c.name.toLowerCase().includes(q)
        || c.slug.toLowerCase().includes(q))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [categories, search, showInactive]);

  const refreshCategories = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: queryKeys.requestCategories.root });
    queryClient.invalidateQueries({ queryKey: queryKeys.requestCategories.catalog });
    refetch();
  }, [queryClient, refetch]);

  const openCreate = useCallback(() => {
    setEditing(null);
    setModalOpen(true);
  }, []);

  const openEdit = useCallback((cat) => {
    setEditing(cat);
    setModalOpen(true);
  }, []);

  const handleSubmitCategory = useCallback(async (payload) => {
    await run(
      () => (editing
        ? updateRequestCategory(editing.id, payload)
        : createRequestCategory({ ...payload, slug: slugify(payload.name) })),
      {
        successMsg: editing ? t('catalog.categoryUpdated') : t('catalog.categoryCreated'),
        onSuccess: () => {
          setModalOpen(false);
          refreshCategories();
        },
      },
    );
  }, [editing, run, t, refreshCategories]);

  const openDeactivate = useCallback((cat) => {
    setDeactivateCat(cat);
    setDeactivateOpen(true);
  }, []);

  const closeDeactivate = useCallback(() => {
    if (deactivating) return;
    setDeactivateOpen(false);
    setDeactivateCat(null);
  }, [deactivating]);

  const confirmDeactivate = useCallback(async () => {
    if (!deactivateCat) return;
    setDeactivating(true);
    try {
      await run(() => deleteRequestCategory(deactivateCat.id), {
        successMsg: t('catalog.categoryDeactivated'),
        onSuccess: () => {
          refreshCategories();
          setDeactivateOpen(false);
          setDeactivateCat(null);
        },
      });
    } finally {
      setDeactivating(false);
    }
  }, [deactivateCat, run, t, refreshCategories]);

  const handleReactivate = useCallback(async (cat) => {
    await run(() => updateRequestCategory(cat.id, { isActive: true }), {
      successMsg: t('catalog.categoryUpdated'),
      onSuccess: refreshCategories,
    });
  }, [run, t, refreshCategories]);

  const handleNavigate = useCallback((categoryId) => {
    navigate(ROUTES.admin.requestCatalog.category(categoryId));
  }, [navigate]);

  return (
    <div className="admin-dashboard">
      {ctxHolder}

      <RequestCategoriesToolbar
        search={search}
        onSearchChange={setSearch}
        showInactive={showInactive}
        onShowInactiveChange={setShowInactive}
        onAdd={openCreate}
        addDisabled={isLoading}
      />

      <RequestCategoryCards
        categories={filtered}
        loading={isLoading}
        onNavigate={handleNavigate}
        onEdit={openEdit}
        onDeactivate={openDeactivate}
        onReactivate={handleReactivate}
      />

      <CategoryFormModal
        open={modalOpen}
        editing={editing}
        onSubmit={handleSubmitCategory}
        onCancel={() => setModalOpen(false)}
      />

      <CategoryDeactivateConfirmModal
        open={deactivateOpen}
        category={deactivateCat}
        loading={deactivating}
        onCancel={closeDeactivate}
        onConfirm={confirmDeactivate}
      />
    </div>
  );
}
