import React, { useState } from 'react';
import { Input, Select, Button, Table, Tag, Space, message, Modal } from 'antd';
import dayjs from 'dayjs';
import { fetchTickets, cancelTicket, updateTicketStatus } from '../../services/ticketApi.js';

const { Option } = Select;

function AdminTicketsPage() {
  const [userId, setUserId] = useState('');
  const [status, setStatus] = useState('');
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(false);
  const [pagination, setPagination] = useState({ current: 1, pageSize: 10, total: 0 });
  const [editingTicket, setEditingTicket] = useState(null);
  const [statusEditing, setStatusEditing] = useState('');

  const loadTickets = async (page = 1, pageSize = 10) => {
    try {
      setLoading(true);
      const params = { page, limit: pageSize };
      if (status) params.status = status;
      if (userId.trim()) {
        const value = userId.trim();
        const isObjectId = /^[0-9a-fA-F]{24}$/.test(value) && !value.includes('@');
        if (isObjectId) {
          params.ticketId = value;
        } else {
          params.userId = value;
        }
      }

      const body = await fetchTickets(params);
      const list = Array.isArray(body.data) ? body.data : body.tickets || [];
      const total = typeof body.total === 'number' ? body.total : list.length;
      const currentPage = typeof body.currentPage === 'number' ? body.currentPage : page;

      setTickets(list);
      setPagination({ current: currentPage, pageSize, total });
    } catch (err) {
      const msg = err?.response?.data?.message || 'Không tải được danh sách vé';
      message.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleTableChange = (pager) => {
    loadTickets(pager.current, pager.pageSize);
  };

  const openEditStatus = (record) => {
    setEditingTicket(record);
    setStatusEditing(record.status || 'pending');
  };

  const handleSaveStatus = async () => {
    if (!editingTicket) return;
    try {
      setLoading(true);
      await updateTicketStatus(editingTicket._id || editingTicket.id, statusEditing);
      message.success('Cập nhật trạng thái vé thành công');
      setEditingTicket(null);
      loadTickets(pagination.current, pagination.pageSize);
    } catch (err) {
      const msg = err?.response?.data?.message || 'Cập nhật trạng thái thất bại';
      message.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleCancelEditStatus = () => {
    setEditingTicket(null);
  };

  const handleCancel = async (record) => {
    if (!['pending', 'confirmed'].includes(record.status)) {
      message.warning('Chỉ có thể hủy vé đang chờ hoặc đã xác nhận');
      return;
    }

    try {
      setLoading(true);
      await cancelTicket(record._id || record.id);
      message.success('Hủy vé thành công');
      loadTickets(pagination.current, pagination.pageSize);
    } catch (err) {
      const msg = err?.response?.data?.message || 'Hủy vé thất bại';
      message.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const columns = [
    {
      title: 'Mã vé',
      dataIndex: '_id',
      key: 'id',
      width: 220,
      render: (value, record) => record._id || record.id
    },
    {
      title: 'Người thanh toán',
      dataIndex: 'user',
      key: 'user',
      render: (_, record) => {
        const u = record.user;
        return (u?.name || u?.email || record.userId || '—');
      }
    },
    {
      title: 'Email',
      dataIndex: 'email',
      key: 'email',
      render: (_, record) => {
        const u = record.user;
        return u?.email || '—';
      }
    },
    {
      title: 'Số điện thoại',
      dataIndex: 'phone',
      key: 'phone',
      render: (_, record) => {
        const u = record.user;
        return (
          u?.phone ||
          record.phone ||
          record.contactPhone ||
          record.customerPhone ||
          '—'
        );
      }
    },
    {
      title: 'Lịch chiếu',
      dataIndex: 'scheduleId',
      key: 'scheduleId',
      render: (_, record) => {
        const title = record.movie?.title || '—';
        const start = record.scheduleId?.startTime;
        const when = start ? dayjs(start).format('DD/MM/YYYY • HH:mm') : (record.date && record.time ? `${record.date} • ${record.time}` : '—');
        return (
          <div>
            <div className="font-semibold">{title}</div>
            <div className="text-gray-500">{when}</div>
          </div>
        );
      }
    },
    {
      title: 'Tổng tiền',
      dataIndex: 'totalAmount',
      key: 'totalAmount',
      render: (_, record) => {
        const total =
          typeof record.totalAmount === 'number'
            ? record.totalAmount
            : typeof record.totalPrice === 'number'
            ? record.totalPrice
            : null;
        return typeof total === 'number'
          ? total.toLocaleString('vi-VN') + ' đ'
          : '—';
      }
    },
    {
      title: 'Trạng thái',
      dataIndex: 'status',
      key: 'status',
      render: (_, record) => {
        const raw = record.status || record.payment?.status || '';
        const value = String(raw).toLowerCase();
        let color = 'default';
        let label = value || '—';
        if (['confirmed','completed','success'].includes(value)) { color = 'green'; label = 'Đã thanh toán'; }
        else if (value === 'pending') { color = 'orange'; label = 'Đang chờ'; }
        else if (['cancelled','refunded','expired','failed'].includes(value)) { color = 'red'; label = value === 'cancelled' ? 'Đã hủy' : value === 'refunded' ? 'Đã hoàn tiền' : value === 'expired' ? 'Hết hạn' : 'Thất bại'; }

        const reason = record.cancellationReason || record.refundReason;

        return (
          <div>
            <Tag color={color}>{label}</Tag>
            {reason && (
              <div style={{ fontSize: 12, color: '#9ca3af', marginTop: 4 }}>
                Lý do: {reason}
              </div>
            )}
          </div>
        );
      }
    },
    {
      title: 'Thanh toán',
      dataIndex: 'paymentMethod',
      key: 'payment',
      render: (_, record) => {
        const method = String(record.paymentMethod || record.payment?.method || '').toLowerCase();
        const pStatus = String(record.paymentStatus || record.payment?.status || '').toLowerCase();
        const viMethod = method === 'app' ? 'App' : method === 'vietqr' ? 'VietQR' : method === 'manual' ? 'Chuyển khoản' : method === 'cash' ? 'Tiền mặt' : method === 'pos' ? 'POS' : (method || '—');
        const viStatus = pStatus === 'completed' || pStatus === 'success' ? 'Hoàn tất' : pStatus === 'pending' ? 'Đang chờ' : (pStatus || '');
        return (
          <Space size={4}>
            <Tag>{viMethod}</Tag>
            {viStatus && (
              <Tag color={['completed','success'].includes(pStatus) ? 'green' : 'orange'}>{viStatus}</Tag>
            )}
          </Space>
        );
      }
    },
      {
      title: 'Thao tác',
      key: 'actions',
      width: 200,
      render: (_, record) => {
        const statusValue = String(record.status || '').toLowerCase();
        const canEdit = !['cancelled', 'refunded', 'expired'].includes(statusValue);
        const canCancel = ['pending', 'confirmed'].includes(statusValue);

        return (
          <Space>
            <Button
              size="small"
              onClick={() => canEdit && openEditStatus(record)}
              disabled={!canEdit}
            >
              Sửa
            </Button>
            {canCancel && (
              <Button
                size="small"
                danger
                onClick={() => handleCancel(record)}
              >
                Hủy vé
              </Button>
            )}
          </Space>
        );
      }
    }
  ];

  return (
    <div className="rounded-2xl border border-slate-500/40 bg-slate-950/60 backdrop-blur-2xl shadow-[0_18px_50px_rgba(0,0,0,0.85)] p-5 md:p-8 lg:p-10 min-h-[360px] space-y-5">
      <div className="flex justify-between items-center flex-wrap gap-3">
        <h2 className="text-lg font-semibold text-slate-50">Quản lý vé (Admin)</h2>
      </div>

      <div className="flex flex-wrap gap-5 items-center">
        <Input
          placeholder="Nhập ID người dùng, email hoặc số điện thoại - để trống để xem tất cả"
          className="w-64 bg-white !text-slate-900 placeholder:!text-slate-500 border border-slate-300 shadow-sm rounded-md"
          value={userId}
          onChange={(e) => setUserId(e.target.value)}
        />

        <Select
          allowClear
          placeholder="Lọc theo trạng thái"
          className="w-48"
          value={status || undefined}
          onChange={(value) => setStatus(value || '')}
        >
          <Option value="pending">Đang chờ</Option>
          <Option value="confirmed">Đã xác nhận</Option>
          <Option value="cancelled">Đã hủy</Option>
          <Option value="refunded">Đã hoàn tiền</Option>
          <Option value="expired">Hết hạn</Option>
        </Select>

        <Button type="primary" onClick={() => loadTickets(1, pagination.pageSize)}>
          Tải vé
        </Button>
      </div>

      <Table
        rowKey={(record) => record._id || record.id}
        loading={loading}
        columns={columns}
        dataSource={tickets}
        pagination={pagination}
        onChange={handleTableChange}
      />

      <Modal
        title="Sửa trạng thái vé"
        open={!!editingTicket}
        onOk={handleSaveStatus}
        onCancel={handleCancelEditStatus}
        confirmLoading={loading}
        okText="Lưu"
        cancelText="Hủy"
      >
        <p className="mb-2">Chọn trạng thái mới cho vé.</p>
        <Select
          className="w-full"
          value={statusEditing}
          onChange={(value) => setStatusEditing(value)}
        >
          <Option value="pending">Đang chờ</Option>
          <Option value="confirmed">Đã xác nhận</Option>
          <Option value="cancelled">Đã hủy</Option>
          <Option value="refunded">Đã hoàn tiền</Option>
          <Option value="expired">Hết hạn</Option>
        </Select>
      </Modal>

    </div>
  );
}

export default AdminTicketsPage;
