'use client';

import dynamic from 'next/dynamic';

// 客户端组件中使用动态导入
const DevToolDisabler = dynamic(() => import('./DevToolDisabler'), {
  ssr: false
});

const ClientDevToolDisabler = () => {
  return <DevToolDisabler />;
};

export default ClientDevToolDisabler;