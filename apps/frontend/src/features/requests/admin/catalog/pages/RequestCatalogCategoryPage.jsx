/**
 * RequestCatalogCategoryPage — dispatcher category detail.
 * Shows category header + types table within the category.
 */

import { useMemo, useState, useCallback } from 'react';
import { Button, Table, Tag, message } from 'antd';
import { ArrowLeftOutlined, PlusOutlined } from '@ant-design/icons';
import { useNavigate, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useQuery, useQueryClient } from '@tanstack/react-query';

import useAuthStore from '../../../../../store/authStore';
import { isAdminManager as checkIsAdminManager } from '../../../../../constants/roles';
import { useApiAction } from '../../../../../hooks/useApiAction';
import { queryKeys } from '../../../../../constants/queryKeys';
import { ROUTES } from '../../../../../constants/routes';
import { getRequestCategoryById } from '../../../../../services/requests/requestCategoriesService';
import { deleteRequestType, updateRequestType } from '../../../../../services/requests/requestTypesService';
import { useApprovalPresetLabels } from '../../../shared/components/approvalPresets';
import RequestTypesToolbar from '../components/RequestTypesToolbar';
import { useRequestTypesColumns } from '../hooks/useRequestTypesColumns';
import './RequestCatalog.css';
import '../../../../users/admin/pages/UsersPage.css';

export default function RequestCatalogCategoryPage() {
  const { categoryId } = useParams();
  const { t } = useTranslation('requests');
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const isAdminManager = checkIsAdminManager(user?.role);

  const [msgApi, ctxHolder] = message.useMessage();
  const run = useApiAction(msgApi);
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [showInactive, setShowInactive] = useState(true);
  const [presetFilter, setPresetFilter] = useState(undefined);
  const { presets, getLabel } = useApprovalPresetLabels();

  const { data: category, isLoading } = useQuery({
    queryKey: queryKeys.requestCategories.detail(categoryId),
    queryFn: () => getRequestCategoryById(categoryId, { includeTypes: 'true' }),
    enabled: isAdminManager && Boolean(categoryId),
  });

  const refresh = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: queryKeys.requestCategories.detail(categoryId) });
    queryClient.invalidateQueries({ queryKey: queryKeys.requestCategories.root });
    queryClient.invalidateQueries({ queryKey: queryKeys.requestCategories.catalog });
  }, [categoryId, queryClient]);

  const types = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = category?.requestTypes ?? [];
    // No re-sort here — preserve the backend's order (updatedAt desc, most
    // recently touched first; see RequestTypeModel/RequestCategoryModel).
    return list
      .filter((rt) => (showInactive ? true : rt.isActive))
      .filter((rt) => (!presetFilter ? true : rt.approvalChainPreset === presetFilter))
      .filter((rt) => !q || rt.name.toLowerCase().includes(q));
  }, [category, search, showInactive, presetFilter]);

  const handleDeactivateType = useCallback(async (rt) => {
    await run(() => deleteRequestType(rt.id), {
      successMsg: t('catalog.typeDeactivated'),
      onSuccess: refresh,
    });
  }, [refresh, run, t]);

  const handleReactivateType = useCallback(async (rt) => {
    await run(() => updateRequestType(rt.id, { isActive: true }), {
      successMsg: t('catalog.typeUpdated'),
      onSuccess: refresh,
    });
  }, [refresh, run, t]);

  const handleViewType = useCallback((rt) => {
    navigate(ROUTES.admin.requestCatalog.viewType(categoryId, rt.id));
  }, [navigate, categoryId]);

  const handleEditType = useCallback((rt) => {
    navigate(ROUTES.admin.requestCatalog.editType(categoryId, rt.id));
  }, [navigate, categoryId]);

  const presetOptions = useMemo(
    () => presets.map((p) => ({ value: p, label: getLabel(p) })),
    [presets, getLabel],
  );

  const columns = useRequestTypesColumns({
    msgApi,
    onView: handleViewType,
    onEdit: handleEditType,
    onDeactivate: handleDeactivateType,
    onReactivate: handleReactivateType,
  });

  return (
    <div className="admin-dashboard">
      {ctxHolder}

      <div className="admin-dashboard__toolbar">
        <Button icon={<ArrowLeftOutlined />} onClick={() => navigate(ROUTES.admin.requestCatalog.root)}>
          {t('catalog.backToCategories')}
        </Button>

        <div style={{ flex: 1 }} />

        <Button
          type="primary"
          icon={<PlusOutlined />}
          onClick={() => navigate(ROUTES.admin.requestCatalog.newType(categoryId))}
        >
          {t('catalog.addType')}
        </Button>
      </div>

      <div className="req-catalog__category-head">
        <div className="req-catalog__category-title">
          <span>{category?.name ?? '—'}</span>
          {category && !category.isActive && (
            <span className="req-catalog__inactive-pill">({t('catalog.inactive')})</span>
          )}
        </div>
        {category?.description && (
          <div className="req-catalog__category-desc">{category.description}</div>
        )}
        {category && (
          <div className="req-catalog__category-meta">
            <Tag>{t('catalog.slug')}</Tag>
            <span className="adt__muted">{category.slug}</span>
          </div>
        )}
      </div>

      <RequestTypesToolbar
        search={search}
        onSearchChange={setSearch}
        presetFilter={presetFilter}
        onPresetFilterChange={setPresetFilter}
        presetOptions={presetOptions}
        showInactive={showInactive}
        onShowInactiveChange={setShowInactive}
      />

      <div className="admin-dashboard__table-wrap">
        <Table
          rowKey="id"
          loading={isLoading}
          dataSource={types}
          tableLayout="fixed"
          pagination={{
            pageSize: 10,
            showSizeChanger: false,
            total: types.length,
            showTotal: (total, range) => t('common:table.totalRange', {
              from: range[0], to: range[1], total, noun: t('common:table.nouns.types'),
            }),
          }}
          columns={columns}
        />
      </div>
    </div>
  );
}
