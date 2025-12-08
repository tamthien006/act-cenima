import React from 'react';
import { Layout, Menu } from 'antd';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext.jsx';

const { Header, Sider, Content } = Layout;

function StaffLayout({ children, onToggleTheme }) {
  const [collapsed, setCollapsed] = React.useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const { logout } = useAuth();

  const menuItems = [
    { key: '/staff/dashboard', label: 'Dashboard' },
    { key: '/staff/sell-tickets', label: 'Bán vé' },
    { key: '/staff/manage-tickets', label: 'Quản lý vé' },
    { key: '/staff/combos', label: 'Combo bắp nước' },
    { key: '/staff/profile', label: 'Thông tin cá nhân' }
  ];

  const selectedKeys = menuItems
    .filter((item) => location.pathname.startsWith(item.key))
    .map((item) => item.key);

  return (
    <div className="min-h-screen w-full bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950 text-slate-100">
      <Layout className="min-h-screen bg-transparent">
        <Sider
          collapsible
          collapsed={collapsed}
          onCollapse={setCollapsed}
          width={260}
          style={{
            background: 'rgba(15,23,42,0.9)',
            backdropFilter: 'blur(22px)',
            borderRight: '1px solid rgba(148,163,184,0.35)'
          }}
        >
          <div className="h-16 flex items-center justify-center text-slate-50 font-semibold tracking-wide border-b border-slate-700/60">
            {collapsed ? 'ST' : 'ACTCINEMA Staff'}
          </div>
          <Menu
            theme="dark"
            mode="inline"
            selectedKeys={selectedKeys}
            onClick={(info) => navigate(info.key)}
            items={menuItems}
            className="mt-2 [&_.ant-menu-item-selected]:bg-gradient-to-r [&_.ant-menu-item-selected]:from-emerald-500/60 [&_.ant-menu-item-selected]:to-cyan-500/40 [&_.ant-menu-item-selected]:border-l-4 [&_.ant-menu-item-selected]:border-emerald-400/90"
          />
        </Sider>
        <Layout className="bg-transparent">
          <Header
            className="flex items-center justify-between px-6 shadow-lg shadow-black/40 border-b border-slate-700/50"
            style={{
              background:
                'linear-gradient(90deg, rgba(15,23,42,0.95), rgba(22,101,52,0.65))',
              backdropFilter: 'blur(18px)'
            }}
          >
            <div>
              <div className="font-semibold text-slate-50 tracking-wide text-sm md:text-base">
                ACTCINEMA Staff Console
              </div>
              <div className="text-[11px] md:text-xs text-slate-300/80">
                Công cụ hỗ trợ bán vé, kiểm soát phòng chiếu và chăm sóc khách hàng
              </div>
            </div>
            <div className="flex items-center gap-3">
              <button
                type="button"
                className="text-xs md:text-sm px-3 py-1.5 rounded-full border border-slate-500/70 bg-slate-900/40 text-slate-200 hover:border-cyan-300 hover:text-cyan-200 transition-colors"
                onClick={onToggleTheme}
              >
                Dark / Light
              </button>
              <button
                type="button"
                className="text-xs md:text-sm px-3 py-1.5 rounded-full border border-red-500/80 bg-red-600/70 text-slate-50 hover:bg-red-500 transition-colors"
                onClick={logout}
              >
                Đăng xuất
              </button>
            </div>
          </Header>
          <Content className="p-4 md:p-6 lg:p-8 min-h-0">
            <div className="max-w-6xl mx-auto space-y-4">
              <div className="rounded-2xl border border-slate-500/30 bg-slate-900/40 backdrop-blur-2xl shadow-[0_20px_60px_rgba(0,0,0,0.85)] p-4 md:p-6">
                {children}
              </div>
            </div>
          </Content>
        </Layout>
      </Layout>
    </div>
  );
}

export default StaffLayout;
