import { Form, Modal, Select } from 'antd';
import { useEffect, useMemo } from 'react';
import { useTranslation } from 'react-i18next';

export default function AddAssignmentRuleModal({
  open,
  adminOptions,
  subsidiaryOptions,
  subsidiarySites,
  onCancel,
  onSubmit,
}) {
  const { t } = useTranslation('requests');
  const [form] = Form.useForm();
  const selectedSubsidiary = Form.useWatch('subsidiary', form);

  useEffect(() => {
    if (open) form.resetFields();
  }, [open, form]);

  // Sites scoped to the chosen subsidiary — only sites real users of that
  // subsidiary actually have, not every distinct site in the system.
  const siteOptions = useMemo(() => {
    const sites = subsidiarySites.find((s) => s.subsidiary === selectedSubsidiary)?.sites ?? [];
    return sites.map((s) => ({ value: s, label: s }));
  }, [subsidiarySites, selectedSubsidiary]);

  function handleSubsidiaryChange() {
    // Previously-picked sites may not belong to the newly-chosen subsidiary.
    form.setFieldValue('sites', []);
  }

  async function handleOk() {
    const values = await form.validateFields();
    onSubmit(values);
  }

  return (
    <Modal
      title={t('rules.addRule')}
      open={open}
      onCancel={onCancel}
      onOk={handleOk}
      okText={t('rules.saveRule')}
      destroyOnHidden
    >
      <Form form={form} layout="vertical">
        <Form.Item
          name="subsidiary"
          label={t('queue.subsidiary')}
          rules={[{ required: true, message: t('rules.subsidiaryRequired') }]}
        >
          <Select
            placeholder={t('queue.subsidiary')}
            options={subsidiaryOptions}
            onChange={handleSubsidiaryChange}
          />
        </Form.Item>

        <Form.Item
          name="sites"
          label={t('rules.sites')}
          rules={[{ required: true, message: t('rules.siteRequired') }]}
        >
          <Select
            mode="multiple"
            placeholder={t('queue.site')}
            options={siteOptions}
            disabled={!selectedSubsidiary}
          />
        </Form.Item>

        <Form.Item
          name="assigneeUserId"
          label={t('queue.assignTo')}
          rules={[{ required: true, message: t('rules.assigneeRequired') }]}
        >
          <Select
            placeholder={t('queue.assignTo')}
            options={adminOptions}
            showSearch
            optionFilterProp="label"
          />
        </Form.Item>
      </Form>
    </Modal>
  );
}
