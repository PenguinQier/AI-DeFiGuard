import { createBrowserRouter, Navigate } from 'react-router-dom';
import { BasicLayout } from '@/layouts';
import Dashboard from '@/pages/Dashboard';
import Accounts from '@/pages/Accounts';
import Transfer from '@/pages/Transfer';
import Dex from '@/pages/Dex';
import Mev from '@/pages/Mev';
import Explorer from '@/pages/Explorer';
import Defense from '@/pages/Defense';

export const router = createBrowserRouter([
  {
    path: '/',
    Component: BasicLayout,
    children: [
      { index: true, Component: Dashboard },
      { path: 'accounts', Component: Accounts },
      { path: 'transfer', Component: Transfer },
      { path: 'dex', Component: Dex },
      { path: 'mev', Component: Mev },
      { path: 'explorer', Component: Explorer },
      { path: 'defense', Component: Defense },
      { path: '*', element: <Navigate to="/" replace /> },
    ],
  },
]);
