import React, { useMemo, useState, useEffect } from 'react';
import { Tabs, Card, Statistic, Tag, Row, Col, Space, Typography, Input, Button, Table, Select, DatePicker, Modal, message } from 'antd';
import dayjs from 'dayjs';
import { getMembership, getPointHistory, getMembershipOverviewAdmin } from '../../services/membershipApi.js';
import { fetchUsers } from '../../services/userApi.js';

const { Title, Text } = Typography;
const { Option } = Select;
const { RangePicker } = DatePicker;

function AdminMembershipPage() {
  const [activeKey, setActiveKey] = useState('overview');
  const [searchText, setSearchText] = useState('');
  const [selectedUserId, setSelectedUserId] = useState('');
  const [users, setUsers] = useState([]);
  const [membership, setMembership] = useState(null);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(false);
  const [overview, setOverview] = useState(null);
  const [loadingOverview, setLoadingOverview] = useState(false);
  const [filterType, setFilterType] = useState('');
  const [filterRange, setFilterRange] = useState(null);
  const [tiers, setTiers] = useState([
    { id: 'Bronze', color: '#9ca3af', minSpent: 0, discount: 0, benefits: 'Tích điểm khi mua vé', status: 'active', members: 0 },
    { id: 'Silver', color: '#e5e7eb', minSpent: 2_000_000, discount: 2, benefits: 'Ưu tiên xếp chỗ, +2% tích điểm', status: 'active', members: 0 },
    { id: 'Gold', color: '#fbbf24', minSpent: 7_000_000, discount: 5, benefits: 'Giảm 5% vé, +5% tích điểm', status: 'active', members: 0 },
    { id: 'Platinum', color: '#38bdf8', minSpent: 10_000_000, discount: 8, benefits: 'Giảm 8% vé, quầy ưu tiên', status: 'active', members: 0 },
    { id: 'Diamond', color: '#a855f7', minSpent: 15_000_000, discount: 10, benefits: 'Giảm 10% vé, combo ưu đãi', status: 'active', members: 0 },
    { id: 'Ruby', color: '#ef4444', minSpent: 25_000_000, discount: 12, benefits: 'VIP Ruby – ưu đãi cao nhất', status: 'active', members: 0 }
  ]);
  const [editingTier, setEditingTier] = useState(null);
  const [tierModalOpen, setTierModalOpen] = useState(false);
  const [settings, setSettings] = useState({
    pointValue: 1000, // 1 điểm = 1000đ
    earnPer10k: 10,   // 10.000đ = 10 điểm
    rankRule: 'totalSpentYear', // 'totalSpentYear' | 'totalSpentAll' | 'points'
    resetYearly: true,
    notifyUpgrade: true,
    notifyNearUpgrade: true,
    notifyThankYou: false
  });

  useEffect(() => {
    // Load toàn bộ user một lần cho admin tra cứu
    const loadUsers = async () => {
      try {
        const body = await fetchUsers();
        const list = body.data || body.users || body || [];
        setUsers(Array.isArray(list) ? list : []);
      } catch (err) {
        // Không chặn chức năng membership nếu load user lỗi
      }
    };
    loadUsers();
  }, []);

  useEffect(() => {
    const loadOverview = async () => {
      try {
        setLoadingOverview(true);
        const body = await getMembershipOverviewAdmin();
        setOverview(body.data || body);
      } catch (err) {
        // Không chặn trang nếu thống kê tổng bị lỗi
      } finally {
        setLoadingOverview(false);
      }
    };
    loadOverview();
  }, []);

  const loadData = async () => {
    const uid = selectedUserId || searchText.trim();
    if (!uid) {
      message.warning('Chọn hoặc nhập user cần tra cứu');
      return;
    }
    try {
      setLoading(true);
      const [mRes, hRes] = await Promise.all([
        getMembership(uid),
        getPointHistory(uid, { page: 1, limit: 200 })
      ]);
      setMembership(mRes.data || mRes); // service trả res.data; fallback nếu khác
      const logs = (hRes.data || hRes) || [];
      setHistory(Array.isArray(logs) ? logs : []);
    } catch (err) {
      const msg = err?.response?.data?.message || 'Không tải được membership';
      message.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const filteredHistory = useMemo(() => {
    let items = history;
    if (filterType) {
      items = items.filter((x) => String(x.type || '').toLowerCase() === filterType);
    }
    if (filterRange && filterRange.length === 2) {
      const [from, to] = filterRange;
      items = items.filter((x) => {
        const t = x.createdAt ? dayjs(x.createdAt) : null;
        if (!t) return false;
        return t.isSameOrAfter(from, 'day') && t.isSameOrBefore(to, 'day');
      });
    }
    return items;
  }, [history, filterType, filterRange]);

  const filteredUsers = useMemo(() => {
    if (!searchText) return users.slice(0, 20);
    const q = searchText.toLowerCase();
    return users
      .filter((u) => {
        const name = (u.name || '').toLowerCase();
        const email = (u.email || '').toLowerCase();
        const phone = (u.phone || '').toLowerCase();
        return name.includes(q) || email.includes(q) || phone.includes(q) || String(u._id || u.id || '').includes(q);
      })
      .slice(0, 20);
  }, [users, searchText]);

  const currentTierLabel = useMemo(() => {
    if (!membership || !membership.tier) return '—';
    const t = tiers.find((x) => x.id === membership.tier);
    if (!t) return membership.tier;
    return t.status === 'inactive' ? `${membership.tier} (tạm khóa)` : membership.tier;
  }, [membership, tiers]);

  const nextTierLabel = useMemo(() => {
    if (!membership || !membership.nextTier) return membership?.nextTier || '—';
    const t = tiers.find((x) => x.id === membership.nextTier);
    if (!t) return membership.nextTier;
    return t.status === 'inactive' ? `${membership.nextTier} (tạm khóa)` : membership.nextTier;
  }, [membership, tiers]);

  const handleOpenCreateTier = () => {
    setEditingTier({ id: '', color: '#fbbf24', minSpent: 0, discount: 0, benefits: '', status: 'active', members: 0 });
    setTierModalOpen(true);
  };

  const handleOpenEditTier = (record) => {
    setEditingTier({ ...record });
    setTierModalOpen(true);
  };

  const handleSaveTier = () => {
    if (!editingTier || !editingTier.id) {
      message.warning('Nhập tên tier');
      return;
    }
    setTiers((prev) => {
      const exists = prev.find((t) => t.id === editingTier.id);
      if (exists) {
        return prev.map((t) => (t.id === editingTier.id ? { ...editingTier } : t));
      }
      return [...prev, { ...editingTier }];
    });
    setTierModalOpen(false);
    setEditingTier(null);
  };

  const handleDeleteTier = (record) => {
    Modal.confirm({
      title: 'Xóa tier',
      content: `Bạn chắc chắn muốn xóa tier ${record.id}?`,
      okText: 'Xóa',
      okType: 'danger',
      cancelText: 'Hủy',
      onOk: () => {
        setTiers((prev) => prev.filter((t) => t.id !== record.id));
      }
    });
  };

  const overviewContent = (
    <div className="space-y-6 pt-1">
      {overview && (
        <Row gutter={[16, 16]}>
          <Col xs={24} md={6}>
            <Card
              className="bg-slate-900/80 text-slate-50 border border-amber-400/25 shadow-[0_16px_45px_rgba(15,23,42,0.95)] backdrop-blur-xl rounded-2xl"
              bordered={false}
              loading={loadingOverview}
            >
              <Statistic
                title={<span className="text-white">Tổng số thành viên</span>}
                value={overview.totalMembers || 0}
              />
            </Card>
          </Col>
          <Col xs={24} md={6}>
            <Card
              className="bg-slate-900/80 text-slate-50 border border-sky-400/25 shadow-[0_16px_45px_rgba(15,23,42,0.95)] backdrop-blur-xl rounded-2xl"
              bordered={false}
              loading={loadingOverview}
            >
              <Statistic
                title={<span className="text-white">Tổng điểm toàn hệ thống</span>}
                value={overview.totalPoints || 0}
              />
            </Card>
          </Col>
          <Col xs={24} md={6}>
            <Card
              className="bg-slate-900/80 text-slate-50 border border-fuchsia-400/25 shadow-[0_16px_45px_rgba(15,23,42,0.95)] backdrop-blur-xl rounded-2xl"
              bordered={false}
              loading={loadingOverview}
            >
              <Statistic
                title={<span className="text-white">Voucher đã đổi bằng điểm</span>}
                value={overview.totalRedeemedByPoints || 0}
              />
            </Card>
          </Col>
          <Col xs={24} md={6}>
            <Card
              className="bg-gradient-to-br from-indigo-600/90 via-purple-600/90 to-fuchsia-500/90 text-slate-50 border border-indigo-300/60 shadow-[0_22px_60px_rgba(76,29,149,0.9)] backdrop-blur-2xl rounded-2xl"
              bordered={false}
              loading={loadingOverview}
            >
              <Statistic
                title={<span className="text-white">User sắp lên hạng</span>}
                value={overview.nearUpgradeCount || 0}
              />
            </Card>
          </Col>
        </Row>
      )}
    </div>
  );

  const tiersContent = (
    <div className="space-y-4 text-white pt-1">
      <Card className="bg-slate-950/80 border border-slate-700/60 shadow-[0_18px_50px_rgba(0,0,0,0.9)] rounded-2xl" bodyStyle={{ padding: 18 }}>
        <div className="flex justify-between items-center flex-wrap gap-3">
          <div>
            <div className="font-semibold text-amber-300 text-sm md:text-base tracking-wide">Quản lý cấp bậc thành viên (Tier Management)</div>
            <div className="text-xs text-slate-100 mt-0.5">
              Cấu hình dưới đây hiện mới lưu trên giao diện demo. Để áp dụng thật, cần thêm API admin cho Membership.
            </div>
          </div>
          <Button
            size="middle"
            type="primary"
            className="rounded-xl px-4 shadow-[0_0_18px_rgba(56,189,248,0.65)]"
            onClick={handleOpenCreateTier}
          >
            Thêm tier mới (demo)
          </Button>
        </div>
      </Card>

      <Table
        size="middle"
        rowKey={(r) => r.id}
        dataSource={tiers}
        pagination={false}
        className="bg-slate-950/80 border border-slate-700/60 rounded-2xl overflow-hidden text-white [&_.ant-table-thead>tr>th]:bg-slate-900/95 [&_.ant-table-thead>tr>th]:text-slate-100 [&_.ant-table-tbody>tr>td]:border-slate-800/60 [&_.ant-table-tbody>tr:hover>td]:bg-slate-800/70"
        columns={[
          {
            title: 'Tier',
            dataIndex: 'id',
            key: 'id',
            render: (value, record) => (
              <Space size="small">
                <span
                  className="inline-block w-3 h-3 rounded-full shadow-[0_0_12px_rgba(248,250,252,0.8)]"
                  style={{ backgroundColor: record.color || '#e5e7eb' }}
                />
                <span className="font-medium text-white">{value}</span>
              </Space>
            )
          },
          {
            title: 'Min Spent (đ)',
            dataIndex: 'minSpent',
            key: 'minSpent',
            render: (v) => Number(v || 0).toLocaleString('vi-VN')
          },
          {
            title: 'Giảm giá',
            dataIndex: 'discount',
            key: 'discount',
            render: (v) => `${v || 0}%`
          },
          {
            title: 'Quyền lợi',
            dataIndex: 'benefits',
            key: 'benefits'
          },
          {
            title: 'Số thành viên (demo)',
            dataIndex: 'members',
            key: 'members'
          },
          {
            title: 'Trạng thái',
            dataIndex: 'status',
            key: 'status',
            render: (s) => (
              <Tag color={s === 'active' ? 'green' : 'default'}>
                {s === 'active' ? 'Đang dùng' : 'Tạm khóa'}
              </Tag>
            )
          },
          {
            title: 'Thao tác',
            key: 'actions',
            render: (_, record) => (
              <Space size="small">
                <Button size="small" onClick={() => handleOpenEditTier(record)}>
                  Sửa
                </Button>
                <Button size="small" danger onClick={() => handleDeleteTier(record)}>
                  Xóa
                </Button>
              </Space>
            )
          }
        ]}
      />

      <Card className="bg-slate-950/85 border border-slate-700/70 rounded-2xl" bodyStyle={{ padding: 16 }}>
        <div className="text-xs text-slate-100">
          Để có bảng xếp hạng người mua nhiều nhất theo tháng/năm và thống kê số thành viên mỗi tier, cần thêm
          các API tổng hợp dữ liệu Membership ở backend (admin-only). UI có thể mở rộng từ bảng này.
        </div>
      </Card>
    </div>
  );

  const historyContent = (
    <div className="space-y-5 pt-1">
      <div className="flex justify-between items-center flex-wrap gap-4">
        <div>
          <Title level={4} className="!mb-0 text-amber-300 tracking-wide">
            Membership Points History
          </Title>
          <Text className="!text-slate-100">
            Tra cứu lịch sử điểm theo email / số điện thoại / tên
          </Text>
        </div>
        <Space size="middle" wrap>
          <Input
            placeholder="Nhập email, số điện thoại hoặc tên"
            className="w-72 h-10 bg-slate-950/80 text-slate-50 border-slate-500/70 rounded-xl px-3 focus-visible:outline-none focus:border-amber-400/80 focus:ring-2 focus:ring-amber-400/60 shadow-[0_0_18px_rgba(15,23,42,0.9)]"
            value={searchText}
            onChange={(e) => {
              setSearchText(e.target.value);
              setSelectedUserId('');
            }}
            allowClear
          />
          <Select
            showSearch
            placeholder="Chọn user"
            value={selectedUserId || undefined}
            onChange={(v) => setSelectedUserId(v)}
            className="w-64 [&_.ant-select-selector]:!bg-slate-950/90 [&_.ant-select-selector]:!border-slate-500/70 [&_.ant-select-selector]:!rounded-xl [&_.ant-select-selection-item]:!text-slate-50"
            filterOption={false}
            notFoundContent={searchText ? 'Không tìm thấy user' : 'Nhập để lọc user'}
          >
            {filteredUsers.map((u) => (
              <Option key={u._id || u.id} value={u._id || u.id}>
                {(u.name || 'Không tên') + ' - ' + (u.email || '') + (u.phone ? ` (${u.phone})` : '')}
              </Option>
            ))}
          </Select>
          <Button
            type="primary"
            loading={loading}
            className="h-10 rounded-xl px-5 shadow-[0_0_22px_rgba(59,130,246,0.9)]"
            onClick={loadData}
          >
            Tải membership
          </Button>
        </Space>
      </div>

      {membership && (
        <Row gutter={[18, 18]}>
          <Col xs={24} md={6}>
            <Card className="bg-slate-900/85 text-slate-50 border border-slate-600/70 rounded-2xl shadow-[0_18px_50px_rgba(0,0,0,0.9)]" bordered={false}>
              <Statistic
                title={<span className="text-white">Tier hiện tại</span>}
                value={currentTierLabel}
              />
            </Card>
          </Col>
          <Col xs={24} md={6}>
            <Card className="bg-slate-900/90 text-slate-50" bordered={false}>
              <Statistic
                title={<span className="text-white">Điểm hiện tại</span>}
                value={membership.points || 0}
              />
            </Card>
          </Col>
          <Col xs={24} md={6}>
            <Card className="bg-slate-900/90 text-slate-50" bordered={false}>
              <Statistic
                title={<span className="text-white">Tổng chi tiêu</span>}
                value={membership.totalSpent || 0}
                suffix="đ"
                formatter={(v) => Number(v).toLocaleString('vi-VN')}
              />
            </Card>
          </Col>
          <Col xs={24} md={6}>
            <Card className="bg-gradient-to-br from-indigo-600/90 via-purple-600/95 to-fuchsia-500/90 text-slate-50 border border-purple-300/70 rounded-2xl shadow-[0_22px_60px_rgba(76,29,149,0.95)]" bordered={false}>
              <Statistic
                title={<span className="text-white">Sắp lên hạng</span>}
                value={nextTierLabel}
                suffix={
                  membership.nextTier && (
                    <Tag color="gold" className="ml-1">
                      Còn {Number(membership.needMore || 0).toLocaleString('vi-VN')} đ
                    </Tag>
                  )
                }
              />
            </Card>
          </Col>
        </Row>
      )}

      {!membership && (
        <Card className="bg-slate-950/80 border border-slate-700/60 text-white rounded-2xl shadow-[0_16px_45px_rgba(0,0,0,0.9)]">
          <div className="text-xs text-slate-100">
            Chọn user và bấm "Tải membership" để xem lịch sử điểm.
          </div>
        </Card>
      )}

      <Card
        className="bg-slate-950/85 border border-slate-700/70 text-white rounded-2xl shadow-[0_20px_60px_rgba(0,0,0,0.9)]"
        title={<span className="text-white">Lịch sử điểm (MembershipPointLog)</span>}
      >
        <div className="flex flex-wrap gap-4 mb-4 items-center">
          <Select
            allowClear
            placeholder="Loại hành động"
            className="min-w-[200px] [&_.ant-select-selector]:!bg-slate-950/90 [&_.ant-select-selector]:!border-slate-500/70 [&_.ant-select-selector]:!rounded-xl [&_.ant-select-selection-item]:!text-slate-50"
            value={filterType || undefined}
            onChange={(v) => setFilterType(v || '')}
          >
            <Option value="earn">Cộng điểm</Option>
            <Option value="redeem">Đổi voucher</Option>
            <Option value="adjust">Điều chỉnh</Option>
            <Option value="refund">Hoàn tiền</Option>
          </Select>
          <RangePicker
            value={filterRange}
            onChange={setFilterRange}
            format="DD/MM/YYYY"
            className="min-w-[270px] [&_.ant-picker-input>input]:!text-slate-50 !bg-slate-950/90 !border-slate-500/70 !rounded-xl"
          />
        </div>

        <Table
          size="middle"
          rowKey={(r) => r._id || `${r.userId}-${r.createdAt}-${r.type}`}
          loading={loading}
          dataSource={filteredHistory}
          pagination={{ pageSize: 20 }}
          className="vip-membership-table text-white [&_.ant-table]:bg-transparent [&_.ant-table-thead>tr>th]:bg-slate-900/95 [&_.ant-table-thead>tr>th]:text-slate-100 [&_.ant-table-tbody>tr>td]:bg-slate-950/80 [&_.ant-table-tbody>tr>td]:border-slate-800/70 [&_.ant-table-tbody>tr:hover>td]:bg-slate-800/70"
          columns={[
            {
              title: 'Loại',
              dataIndex: 'type',
              key: 'type',
              render: (t) => ({ earn: 'Cộng điểm', redeem: 'Đổi voucher', adjust: 'Điều chỉnh', refund: 'Hoàn tiền' }[t] || t)
            },
            {
              title: 'Điểm',
              dataIndex: 'points',
              key: 'points'
            },
            {
              title: 'Số tiền',
              dataIndex: 'amount',
              key: 'amount',
              render: (v) => (v ? `${Number(v).toLocaleString('vi-VN')} đ` : '0 đ')
            },
            {
              title: 'Ghi chú',
              dataIndex: 'note',
              key: 'note'
            },
            {
              title: 'Thời gian',
              dataIndex: 'createdAt',
              key: 'createdAt',
              render: (d) => (d ? dayjs(d).format('DD/MM/YYYY HH:mm') : '—')
            }
          ]}
        />
      </Card>
    </div>
  );

  const settingsContent = (
    <div className="space-y-4 text-white pt-1">
      <Card className="bg-slate-950/80 border border-slate-700/60 rounded-2xl shadow-[0_18px_50px_rgba(0,0,0,0.9)]" bodyStyle={{ padding: 18 }}>
        <div className="font-semibold text-amber-300 text-sm md:text-base mb-1 tracking-wide">Cài đặt Membership (demo)</div>
        <div className="text-xs text-slate-100">
          Các giá trị bên dưới hiện mới lưu trong state trên giao diện. Khi có API backend, chỉ cần nối thêm
          hàm load/save để áp dụng thật cho hệ thống.
        </div>
      </Card>

      <Card className="bg-slate-950/80 border border-slate-700/60 rounded-2xl" bodyStyle={{ padding: 18 }}>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div>
            <div className="text-xs text-slate-100 mb-1">1 điểm = bao nhiêu VND?</div>
            <Input
              type="number"
              min={0}
              value={settings.pointValue}
              onChange={(e) => setSettings((prev) => ({ ...prev, pointValue: Number(e.target.value || 0) }))}
              suffix="đ"
              className="bg-slate-950/90 text-slate-50 border-slate-500/70 rounded-xl h-10 focus-visible:outline-none focus:border-amber-400/80 focus:ring-2 focus:ring-amber-400/60"
            />
          </div>
          <div>
            <div className="text-xs text-slate-100 mb-1">Mua 10.000đ được bao nhiêu điểm?</div>
            <Input
              type="number"
              min={0}
              value={settings.earnPer10k}
              onChange={(e) => setSettings((prev) => ({ ...prev, earnPer10k: Number(e.target.value || 0) }))}
              suffix="điểm"
              className="bg-slate-950/90 text-slate-50 border-slate-500/70 rounded-xl h-10 focus-visible:outline-none focus:border-amber-400/80 focus:ring-2 focus:ring-amber-400/60"
            />
          </div>
        </div>
      </Card>

      <Card className="bg-slate-950/80 border border-slate-700/60 rounded-2xl" bodyStyle={{ padding: 18 }}>
        <div className="text-xs font-semibold text-white mb-2 tracking-wide">Công thức lên hạng</div>
        <Space direction="vertical" size={4} className="text-xs">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="radio"
              className="accent-amber-400"
              checked={settings.rankRule === 'totalSpentYear'}
              onChange={() => setSettings((prev) => ({ ...prev, rankRule: 'totalSpentYear' }))}
            />
            <span className="text-white">Theo tổng chi tiêu trong năm hiện tại</span>
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="radio"
              className="accent-amber-400"
              checked={settings.rankRule === 'totalSpentAll'}
              onChange={() => setSettings((prev) => ({ ...prev, rankRule: 'totalSpentAll' }))}
            />
            <span className="text-white">Theo tổng chi tiêu lịch sử</span>
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="radio"
              className="accent-amber-400"
              checked={settings.rankRule === 'points'}
              onChange={() => setSettings((prev) => ({ ...prev, rankRule: 'points' }))}
            />
            <span className="text-white">Theo tổng điểm tích lũy</span>
          </label>
        </Space>
      </Card>

      <Card className="bg-slate-950/80 border border-slate-700/60 rounded-2xl" bodyStyle={{ padding: 18 }}>
        <div className="text-xs font-semibold text-white mb-2 tracking-wide">Reset hạng & thông báo</div>
        <Space direction="vertical" size={4} className="text-xs">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              className="accent-amber-400"
              checked={settings.resetYearly}
              onChange={(e) => setSettings((prev) => ({ ...prev, resetYearly: e.target.checked }))}
            />
            <span className="text-white">Reset lại hạng vào 01/01 hàng năm</span>
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              className="accent-amber-400"
              checked={settings.notifyUpgrade}
              onChange={(e) => setSettings((prev) => ({ ...prev, notifyUpgrade: e.target.checked }))}
            />
            <span className="text-white">Gửi thông báo khi user lên hạng</span>
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              className="accent-amber-400"
              checked={settings.notifyNearUpgrade}
              onChange={(e) => setSettings((prev) => ({ ...prev, notifyNearUpgrade: e.target.checked }))}
            />
            <span className="text-white">Gửi thông báo khi user sắp đạt hạng mới</span>
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              className="accent-amber-400"
              checked={settings.notifyThankYou}
              onChange={(e) => setSettings((prev) => ({ ...prev, notifyThankYou: e.target.checked }))}
            />
            <span className="text-white">Gửi email tri ân định kỳ cho thành viên</span>
          </label>
        </Space>
      </Card>

      <Card className="bg-slate-950/85 border border-slate-700/70 rounded-2xl" bodyStyle={{ padding: 18 }}>
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <div className="text-xs text-slate-100">
            Nút dưới đây hiện chỉ lưu setting trong state để bạn xem thử UI. Sau khi backend có API, có thể
            nối vào để lưu cấu hình thật.
          </div>
          <Button
            size="middle"
            type="primary"
            className="rounded-xl px-4 shadow-[0_0_22px_rgba(251,191,36,0.9)]"
            onClick={() => message.success('Đã lưu cài đặt (demo, chưa gọi API)')}
          >
            Lưu cài đặt (demo)
          </Button>
        </div>
      </Card>
    </div>
  );

  return (
    <div className="space-y-5">
      <Tabs
        activeKey={activeKey}
        onChange={setActiveKey}
        className="vip-membership-tabs text-white [&_.ant-tabs-nav]:mb-2 [&_.ant-tabs-tab]:!px-3 [&_.ant-tabs-tab]:!py-2 [&_.ant-tabs-tab-btn]:!text-slate-200 [&_.ant-tabs-tab-active_.ant-tabs-tab-btn]:!text-amber-300 [&_.ant-tabs-ink-bar]:!bg-gradient-to-r [&_.ant-tabs-ink-bar]:from-amber-400 [&_.ant-tabs-ink-bar]:to-fuchsia-400"
        items={[
          { key: 'overview', label: 'Overview', children: overviewContent },
          { key: 'tiers', label: 'Tier Management', children: tiersContent },
          { key: 'history', label: 'Points History', children: historyContent },
          { key: 'settings', label: 'Settings', children: settingsContent }
        ]}
      />
    </div>
  );
}

export default AdminMembershipPage;
