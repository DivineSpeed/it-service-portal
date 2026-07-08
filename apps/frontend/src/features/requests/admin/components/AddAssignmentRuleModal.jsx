import { Form, Modal, Select } from 'antd';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';

const SUBSIDIARY_OPTIONS = [
  { value: 'DICK', label: 'DICK' },
  { value: 'PGH', label: 'PGH' },
];

const SITE_OPTIONS = [
  { value: 'Tunis', label: 'Tunis' },
  { value: 'HQ', label: 'HQ' },
];

export default function AddAssignmentRuleModal({
  open,
  adminOptions,
  onCancel,
  onSubmit,
}) {
  const { t } = useTranslation('requests');
  const [form] = Form.useForm();

  useEffect(() => {
    if (!open) form.resetFields();
  }, [open, form]);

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
          <Select placeholder={t('queue.subsidiary')} options={SUBSIDIARY_OPTIONS} />
        </Form.Item>

        <Form.Item
          name="site"
          label={t('queue.site')}
          rules={[{ required: true, message: t('rules.siteRequired') }]}
        >
          <Select placeholder={t('queue.site')} options={SITE_OPTIONS} />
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
