/**
 * TableSizePicker — Word/Docs-style hover grid for choosing a table's
 * initial row/column count on insert. Editing an existing table (add/delete
 * row/column/table) is handled entirely by TemplateEditorContextMenu now —
 * this only ever covers table *creation*.
 */

import { useState } from 'react';
import { Popover } from 'antd';
import { useTranslation } from 'react-i18next';
import './TableSizePicker.css';

const MAX_ROWS = 8;
const MAX_COLS = 8;

export default function TableSizePicker({ onSelect, children }) {
  const { t } = useTranslation('requests');
  const [open, setOpen] = useState(false);
  const [hover, setHover] = useState({ rows: 0, cols: 0 });

  function handleOpenChange(next) {
    setOpen(next);
    if (!next) setHover({ rows: 0, cols: 0 });
  }

  function handlePick(rows, cols) {
    onSelect(rows, cols);
    handleOpenChange(false);
  }

  const cells = [];
  for (let r = 1; r <= MAX_ROWS; r += 1) {
    for (let c = 1; c <= MAX_COLS; c += 1) {
      const active = r <= hover.rows && c <= hover.cols;
      cells.push(
        <span
          key={`${r}-${c}`}
          className={active ? 'table-size-picker__cell table-size-picker__cell--active' : 'table-size-picker__cell'}
          onMouseEnter={() => setHover({ rows: r, cols: c })}
          onClick={() => handlePick(r, c)}
        />,
      );
    }
  }

  return (
    <Popover
      open={open}
      onOpenChange={handleOpenChange}
      trigger="click"
      placement="bottom"
      content={(
        <div className="table-size-picker">
          <div
            className="table-size-picker__grid"
            style={{ gridTemplateColumns: `repeat(${MAX_COLS}, 18px)` }}
            onMouseLeave={() => setHover({ rows: 0, cols: 0 })}
          >
            {cells}
          </div>
          <div className="table-size-picker__label">
            {hover.rows > 0
              ? t('catalog.template.tableSize', { rows: hover.rows, cols: hover.cols })
              : t('catalog.template.insertTable')}
          </div>
        </div>
      )}
    >
      {children}
    </Popover>
  );
}
