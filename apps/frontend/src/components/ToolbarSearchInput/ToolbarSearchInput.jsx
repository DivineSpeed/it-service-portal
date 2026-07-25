import { Input } from 'antd';
import { SearchOutlined } from '@ant-design/icons';
import { SEARCH_MAX_LENGTH } from '../../constants/fieldLimits';

/**
 * The search `Input` that opens every admin toolbar (users, requests queue,
 * assignment rules, catalog categories/types) — one shared component instead
 * of five copies of the same prefix/allowClear/className scaffolding.
 */
export default function ToolbarSearchInput({ id, placeholder, value, onChange }) {
  return (
    <Input
      id={id}
      prefix={<SearchOutlined className="adt__search-icon" />}
      placeholder={placeholder}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      maxLength={SEARCH_MAX_LENGTH}
      allowClear
      className="admin-dashboard__search"
    />
  );
}
