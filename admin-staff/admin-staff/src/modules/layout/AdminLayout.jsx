import React from 'react';
import { Layout, Menu } from 'antd';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext.jsx';

const { Header, Sider, Content } = Layout;

function AdminLayout({ children, onToggleTheme }) {
  const [collapsed, setCollapsed] = React.useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const { logout, user } = useAuth();

  const displayEmail = user?.email || 'admin@actcinema.com';
  const displayName = user?.name || user?.fullName || user?.email || 'Admin';
  const initials = React.useMemo(() => {
    if (!displayName) return 'AD';
    const parts = String(displayName).trim().split(/\s+/);
    if (parts.length === 1) return parts[0].charAt(0).toUpperCase();
    return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase();
  }, [displayName]);

  const menuItems = [
    { key: '/admin/dashboard', label: 'Dashboard' },
    { key: '/admin/movies', label: 'Phim' },
    { key: '/admin/cinemas', label: 'Rạp' },
    { key: '/admin/rooms', label: 'Phòng chiếu' },
    { key: '/admin/schedules', label: 'Lịch chiếu' },
    { key: '/admin/tickets', label: 'Vé' },
    { key: '/admin/users', label: 'Người dùng' },
    { key: '/admin/staff', label: 'Staff' },
    { key: '/admin/vouchers', label: 'Voucher' },
    { key: '/admin/combos', label: 'Combo bắp nước' },
    { key: '/admin/support', label: 'Báo cáo' }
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
            background: 'rgba(15,23,42,0.88)',
            backdropFilter: 'blur(22px)',
            borderRight: '1px solid rgba(148,163,184,0.35)'
          }}
        >
          <div className="h-16 flex items-center justify-center text-slate-50 font-semibold tracking-wide border-b border-slate-700/60">
            {collapsed ? 'AC' : 'ACTCINEMA Admin'}
          </div>
          <Menu
            theme="dark"
            mode="inline"
            selectedKeys={selectedKeys}
            onClick={(info) => navigate(info.key)}
            items={menuItems}
            className="mt-2 text-slate-100 [&_.ant-menu-item]:!text-slate-200 [&_.ant-menu-item]:!rounded-xl [&_.ant-menu-item]:mx-2 [&_.ant-menu-item]:my-0.5 [&_.ant-menu-item:hover]:!bg-slate-800/80 [&_.ant-menu-item-selected]:bg-gradient-to-r [&_.ant-menu-item-selected]:from-amber-500/80 [&_.ant-menu-item-selected]:to-fuchsia-500/70 [&_.ant-menu-item-selected]:shadow-[0_0_20px_rgba(251,191,36,0.75)] [&_.ant-menu-item-selected]:!text-white [&_.ant-menu-item-selected]:!rounded-2xl"
          />
        </Sider>
        <Layout className="bg-transparent">
          <Header
            className="flex items-center justify-between px-6 shadow-lg shadow-black/40 border-b border-slate-700/50"
            style={{
              background:
                'linear-gradient(90deg, rgba(15,23,42,0.95), rgba(76,29,149,0.65))',
              backdropFilter: 'blur(18px)'
            }}
          >
            <div className="flex items-center gap-4">
              <div className="relative">
                <div className="rounded-full p-[2px] bg-gradient-to-tr from-amber-400 via-fuchsia-500 to-sky-500 animate-pulse shadow-[0_0_25px_rgba(251,191,36,0.45)]">
                  <div className="w-10 h-10 md:w-11 md:h-11 rounded-full bg-slate-950 flex items-center justify-center text-xs md:text-sm font-semibold text-slate-50">
                    {initials}
                  </div>
                </div>
              </div>
              <div>
                <div className="font-semibold text-slate-50 tracking-wide text-sm md:text-base">
                  ACTCINEMA Control Center
                </div>
                <div className="text-[11px] md:text-xs text-slate-300/80">
                  Quản lý rạp phim, suất chiếu, vé và dữ liệu khách hàng trong một không gian duy nhất
                </div>
                <div className="text-[11px] md:text-xs text-slate-200/90 mt-1">
                  {displayEmail}
                </div>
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
            <div className="w-full space-y-4">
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

export default AdminLayout;
