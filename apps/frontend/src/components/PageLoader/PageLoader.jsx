import { Spin } from 'antd';
import './PageLoader.css';

/** Centered spinner shown while a lazy route chunk loads. */
export default function PageLoader() {
  return (
    <div className="page-loader">
      <Spin size="large" />
    </div>
  );
}
