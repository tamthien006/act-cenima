import React, { useEffect, useState } from 'react';
import { Table, Tag, Button, Modal, Input, message } from 'antd';
import dayjs from 'dayjs';
import { fetchSupportRequests, replySupportRequest } from '../../services/supportApi.js';

const { TextArea } = Input;

function AdminSupportPage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [replying, setReplying] = useState(null); // current record
  const [replyText, setReplyText] = useState('');

  const loadData = async () => {
    try {
      setLoading(true);
      const res = await fetchSupportRequests();
      const list = Array.isArray(res.data) ? res.data : res.items || [];
      setItems(list);
    } catch (err) {
      const msg = err?.response?.data?.message || 'Không tải được danh sách báo cáo';
      message.error(msg);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadData(); }, []);

  const openReply = (record) => {
    setReplying(record);
    setReplyText('');
  };

  const handleSendReply = async () => {
    if (!replying || !replyText.trim()) {
      message.warning('Vui lòng nhập nội dung phản hồi');
      return;
    }
    try {
      setLoading(true);
      await replySupportRequest(replying._id || replying.id, replyText.trim());
      message.success('Đã gửi phản hồi');
      setReplying(null);
      setReplyText('');
      loadData();
    } catch (err) {
      const msg = err?.response?.data?.message || 'Gửi phản hồi thất bại';
      message.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const columns = [
    { title: 'Người dùng', dataIndex: 'name', key: 'name', render: (v, r) => v || r.email || r.phone || 'Ẩn danh' },
    { title: 'Email', dataIndex: 'email', key: 'email' },
    { title: 'SĐT', dataIndex: 'phone', key: 'phone' },
    {
      title: 'Nội dung',
      dataIndex: 'message',
      key: 'message',
      render: (v) => <span title={v}>{(v || '').length > 80 ? `${v.slice(0, 80)}...` : v}</span>
    },
    {
      title: 'Trạng thái',
      dataIndex: 'status',
      key: 'status',
      render: (v) => {
        if (v === 'closed') return <Tag color="green">Đã đóng</Tag>;
        if (v === 'in_progress') return <Tag color="blue">Đang xử lý</Tag>;
        return <Tag color="orange">Mới</Tag>;
      }
    },
    {
      title: 'Thời gian',
      dataIndex: 'createdAt',
      key: 'createdAt',
      render: (v) => (v ? dayjs(v).format('DD/MM/YYYY HH:mm') : '')
    },
    {
      title: 'Thao tác',
      key: 'actions',
      render: (_, record) => (
        <Button size="small" type="primary" onClick={() => openReply(record)}>
          Phản hồi
        </Button>
      )
    }
  ];

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold">Báo cáo hỗ trợ</h2>
        <Button onClick={loadData}>Làm mới</Button>
      </div>
      <Table
        rowKey={(r) => r._id || r.id}
        loading={loading}
        dataSource={items}
        columns={columns}
        pagination={false}
      />

      <Modal
        title={replying ? `Phản hồi báo cáo của ${replying.name || replying.email || replying.phone || 'người dùng'}` : ''}
        open={!!replying}
        onOk={handleSendReply}
        onCancel={() => { setReplying(null); setReplyText(''); }}
        okText="Gửi phản hồi"
        cancelText="Đóng"
      >
        <div className="space-y-2">
          <div className="text-sm text-slate-300">
            <div className="font-medium">Nội dung gốc:</div>
            <div>{replying?.message}</div>
          </div>
          <TextArea
            rows={4}
            placeholder="Nhập nội dung phản hồi cho user"
            value={replyText}
            onChange={(e) => setReplyText(e.target.value)}
          />
        </div>
      </Modal>
    </div>
  );
}

export default AdminSupportPage;
