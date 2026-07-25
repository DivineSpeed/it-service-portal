import { Select } from 'antd';
import { useTranslation } from 'react-i18next';

export default function AssigneeSelect({ value, options, onChange, allowClear = false }) {
  const { t } = useTranslation('requests');

  return (
    <Select
      placeholder={t('queue.assignTo')}
      value={value}
      onChange={onChange}
      options={options}
      allowClear={allowClear}
      showSearch
      optionFilterProp="label"
      style={{ width: '100%' }}
    />
  );
}
