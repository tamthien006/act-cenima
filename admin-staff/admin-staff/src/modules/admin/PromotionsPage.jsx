import React, { useEffect, useState } from 'react';
import { Table, Button, Space, Tag, Modal, Form, Input, InputNumber, DatePicker, Select, Switch, message } from 'antd';
import dayjs from 'dayjs';
import {
  fetchPromotions,
  createPromotion,
  updatePromotion,
  deletePromotion,
  fetchPromotionStats
} from '../../services/promotionApi.js';

const { RangePicker } = DatePicker;
const { Option } = Select;

function AdminPromotionsPage() {
  const [promotions, setPromotions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [pagination, setPagination] = useState({ current: 1, pageSize: 10, total: 0 });
  const [filterStatus, setFilterStatus] = useState('');
  const [filterType, setFilterType] = useState('');
  const [filterApplicable, setFilterApplicable] = useState('');
  const [editing, setEditing] = useState(null);
  const [stats, setStats] = useState(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [form] = Form.useForm();

  const loadPromotions = async (page = 1, pageSize = 10, overrides = {}) => {
    try {
      setLoading(true);
      const params = { page, limit: pageSize };
      const effStatus = overrides.status !== undefined ? overrides.status : filterStatus;
      const effType = overrides.type !== undefined ? overrides.type : filterType;
      const effApplicable = overrides.applicableTo !== undefined ? overrides.applicableTo : filterApplicable;
      if (effStatus) params.status = effStatus;
      if (effType) params.type = effType;
      if (effApplicable) params.applicableTo = effApplicable;

      const body = await fetchPromotions(params);
      const list = Array.isArray(body.data) ? body.data : body.promotions || [];
      setPromotions(list);
      setPagination({ current: body.currentPage || page, pageSize, total: body.total || list.length });
    } catch (err) {
      const msg = err?.response?.data?.message || 'Không tải được danh sách ưu đãi';
      message.error(msg);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPromotions();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleTableChange = (pager) => {
    loadPromotions(pager.current, pager.pageSize);
  };

  const openCreate = () => {
    setEditing(null);
    form.resetFields();
    form.setFieldsValue({ type: 'percent', isActive: true });
    setModalVisible(true);
  };

  const openEdit = (record) => {
    setEditing(record);
    form.setFieldsValue({
      code: record.code,
      name: record.name,
      description: record.description,
      type: record.type,
      value: record.value,
      maxDiscount: record.maxDiscount,
      minOrderAmount: record.minOrderAmount,
      applicableTo: record.applicableTo || record?.metadata?.category || undefined,
      imageUrl: record?.metadata?.imageUrl || record.imageUrl || undefined,
      dateRange: [dayjs(record.startDate), dayjs(record.endDate)],
      maxUses: record.maxUses,
      isActive: record.isActive
    });
    setModalVisible(true);
  };

  const handleSave = async () => {
    try {
      const values = await form.validateFields();
      const payload = {
        code: values.code,
        name: values.name,
        description: values.description,
        type: values.type,
        value: values.value,
        maxDiscount: values.maxDiscount,
        minOrderAmount: values.minOrderAmount,
        applicableTo: values.applicableTo || undefined,
        startDate: values.dateRange?.[0]?.toISOString(),
        endDate: values.dateRange?.[1]?.toISOString(),
        maxUses: values.maxUses,
        isActive: values.isActive,
        metadata: {
          ...(editing?.metadata || {}),
          ...(values.imageUrl ? { imageUrl: values.imageUrl } : {})
        }
      };

      setLoading(true);
      if (editing) {
        await updatePromotion(editing._id || editing.id, payload);
        message.success('Cập nhật ưu đãi thành công');
      } else {
        await createPromotion(payload);
        message.success('Tạo ưu đãi thành công');
      }
      setEditing(null);
      form.resetFields();
      setModalVisible(false);
      loadPromotions(pagination.current, pagination.pageSize);
    } catch (err) {
      if (err?.errorFields) return;
      const msg = err?.response?.data?.message || 'Lưu ưu đãi thất bại';
      message.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (record) => {
    Modal.confirm({
      title: 'Xóa ưu đãi',
      content: `Bạn chắc chắn muốn xóa mã ${record.code}?`,
      okText: 'Xóa',
      okType: 'danger',
      cancelText: 'Hủy',
      onOk: async () => {
        try {
          setLoading(true);
          await deletePromotion(record._id || record.id);
          message.success('Xóa ưu đãi thành công');
          loadPromotions(pagination.current, pagination.pageSize);
        } catch (err) {
          const msg = err?.response?.data?.message || 'Xóa ưu đãi thất bại';
          message.error(msg);
        } finally {
          setLoading(false);
        }
      }
    });
  };

  const handleViewStats = async (record) => {
    try {
      setLoading(true);
      const body = await fetchPromotionStats(record._id || record.id);
      setStats(body.data || null);
    } catch (err) {
      const msg = err?.response?.data?.message || 'Không tải được thống kê';
      message.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const columns = [
    {
      title: 'Mã',
      dataIndex: 'code',
      key: 'code'
    },
    {
      title: 'Tên',
      dataIndex: 'name',
      key: 'name'
    },
    {
      title: 'Loại',
      dataIndex: 'type',
      key: 'type',
      render: (t) => (t === 'percent' ? 'Giảm %' : 'Giảm tiền')
    },
    {
      title: 'Ảnh',
      key: 'image',
      render: (r) => {
        const url = r?.metadata?.imageUrl || r.imageUrl;
        return url ? (
          <img src={url} alt={r.name} style={{ width: 64, height: 36, objectFit: 'cover', borderRadius: 4 }} />
        ) : '-';
      }
    },
    {
      title: 'Giá trị',
      dataIndex: 'value',
      key: 'value',
      render: (v, r) => (r.type === 'percent' ? `${v}%` : `${v?.toLocaleString()} đ`)
    },
    {
      title: 'Áp dụng',
      dataIndex: 'applicableTo',
      key: 'applicableTo',
      render: (v) => ({ movie: 'Vé phim', combo: 'Combo', membership: 'Thành viên' }[v] || 'Khác')
    },
    {
      title: 'Đơn tối thiểu',
      dataIndex: 'minOrderAmount',
      key: 'minOrderAmount',
      render: (v) => (v ? `${v.toLocaleString()} đ` : '0 đ')
    },
    {
      title: 'Thời gian',
      key: 'time',
      render: (_, r) =>
        `${dayjs(r.startDate).format('DD/MM/YYYY')} - ${dayjs(r.endDate).format('DD/MM/YYYY')}`
    },
    {
      title: 'Lượt dùng',
      key: 'uses',
      render: (r) => `${r.currentUses || 0}/${r.maxUses || '∞'}`
    },
    {
      title: 'Trạng thái',
      dataIndex: 'isActive',
      key: 'isActive',
      render: (active, r) => {
        const now = new Date();
        const expired = new Date(r.endDate) < now;
        const color = expired ? 'default' : active ? 'green' : 'red';
        const text = expired ? 'Hết hạn' : active ? 'Đang hoạt động' : 'Đã tắt';
        return <Tag color={color}>{text}</Tag>;
      }
    },
    {
      title: 'Thao tác',
      key: 'actions',
      render: (_, record) => (
        <Space>
          <Button size="small" onClick={() => openEdit(record)}>
            Sửa
          </Button>
          <Button size="small" onClick={() => handleViewStats(record)}>
            Thống kê
          </Button>
          <Button size="small" danger onClick={() => handleDelete(record)}>
            Xóa
          </Button>
        </Space>
      )
    }
  ];

  return (
    <div className="bg-white p-4 rounded shadow min-h-[300px]">
      <div className="flex justify-between items-center mb-4 flex-wrap gap-2">
        <h2 className="text-lg font-semibold">Quản lý ưu đãi</h2>
        <Space>
          <Select
            placeholder="Lọc loại"
            value={filterType || undefined}
            style={{ width: 140 }}
            allowClear
            onChange={(v) => {
              const nextType = v || '';
              setFilterType(nextType);
              loadPromotions(1, pagination.pageSize, { type: nextType });
            }}
          >
            <Option value="percent">Giảm %</Option>
            <Option value="fixed">Giảm tiền</Option>
          </Select>
          <Select
            placeholder="Áp dụng"
            value={filterApplicable || undefined}
            style={{ width: 160 }}
            allowClear
            onChange={(v) => {
              const nextApp = v || '';
              setFilterApplicable(nextApp);
              loadPromotions(1, pagination.pageSize, { applicableTo: nextApp });
            }}
          >
            <Option value="movie">Vé phim</Option>
            <Option value="combo">Combo</Option>
            <Option value="membership">Thành viên</Option>
            <Option value="other">Khác</Option>
          </Select>
          <Button onClick={async () => {
            try {
              setLoading(true);
              const now = dayjs();
              const end = now.add(1, 'year');
              const samples = [
                {
                  code: `LIVE${Math.floor(Math.random()*900+100)}`,
                  name: 'Giảm 50% vé hôm nay',
                  description: 'Áp dụng mọi suất chiếu hôm nay',
                  type: 'percent', value: 50, maxDiscount: 50000,
                  minOrderAmount: 0, applicableTo: 'movie',
                  startDate: now.subtract(1,'hour').toISOString(),
                  endDate: end.toISOString(), isActive: true
                },
                {
                  code: `LIVECOMB${Math.floor(Math.random()*900+100)}`,
                  name: 'Combo -10%',
                  description: 'Giảm 10% combo bắp nước',
                  type: 'percent', value: 10, applicableTo: 'combo',
                  startDate: now.subtract(1,'hour').toISOString(),
                  endDate: end.toISOString(), isActive: true
                },
                {
                  code: `LIVEMEM${Math.floor(Math.random()*900+100)}`,
                  name: 'Thành viên: -20k',
                  description: 'Ưu đãi cho thành viên',
                  type: 'fixed', value: 20000, minOrderAmount: 100000, applicableTo: 'membership',
                  startDate: now.subtract(1,'hour').toISOString(),
                  endDate: end.toISOString(), isActive: true
                }
              ];
              for (const p of samples) { await createPromotion(p); }
              message.success('Đã thêm 3 ưu đãi mẫu');
              loadPromotions(1, pagination.pageSize);
            } catch (e) {
              message.error('Seed ưu đãi thất bại');
            } finally { setLoading(false); }
          }}>Thêm mẫu</Button>
          <Button type="primary" onClick={openCreate}>
            Thêm ưu đãi
          </Button>
        </Space>
      </div>

      <Table
        rowKey={(r) => r._id || r.id}
        loading={loading}
        columns={columns}
        dataSource={promotions}
        pagination={pagination}
        onChange={handleTableChange}
      />

      <Modal
        title={editing ? 'Sửa ưu đãi' : 'Thêm ưu đãi'}
        open={modalVisible}
        onOk={handleSave}
        onCancel={() => {
          setEditing(null);
          form.resetFields();
          setModalVisible(false);
        }}
        confirmLoading={loading}
        okText="Lưu"
        cancelText="Hủy"
      >
        <Form form={form} layout="vertical">
          <Form.Item
            name="code"
            label="Mã ưu đãi"
            rules={[{ required: true, message: 'Nhập mã ưu đãi' }]}
          >
            <Input disabled={!!editing} />
          </Form.Item>
          <Form.Item
            name="name"
            label="Tên ưu đãi"
            rules={[{ required: true, message: 'Nhập tên ưu đãi' }]}
          >
            <Input />
          </Form.Item>
          <Form.Item name="description" label="Mô tả">
            <Input.TextArea rows={3} />
          </Form.Item>
          <Form.Item
            name="type"
            label="Loại giảm"
            rules={[{ required: true, message: 'Chọn loại giảm' }]}
          >
            <Select>
              <Option value="percent">Giảm %</Option>
              <Option value="fixed">Giảm tiền</Option>
            </Select>
          </Form.Item>
          <Form.Item name="applicableTo" label="Loại áp dụng">
            <Select allowClear placeholder="Chọn loại">
              <Option value="movie">Vé phim</Option>
              <Option value="combo">Combo</Option>
              <Option value="membership">Thành viên</Option>
              <Option value="other">Khác</Option>
            </Select>
          </Form.Item>
          <Form.Item name="imageUrl" label="Link ảnh (tùy chọn)">
            <Input placeholder="https://..." />
          </Form.Item>
          <Form.Item
            name="value"
            label="Giá trị"
            rules={[{ required: true, message: 'Nhập giá trị giảm' }]}
          >
            <InputNumber min={0} className="w-full" />
          </Form.Item>
          <Form.Item name="maxDiscount" label="Giảm tối đa (nếu Giảm %)">
            <InputNumber min={0} className="w-full" />
          </Form.Item>
          <Form.Item name="minOrderAmount" label="Đơn hàng tối thiểu">
            <InputNumber min={0} className="w-full" />
          </Form.Item>
          <Form.Item
            name="dateRange"
            label="Thời gian áp dụng"
            rules={[{ required: true, message: 'Chọn thời gian' }]}
          >
            <RangePicker className="w-full" />
          </Form.Item>
          <Form.Item name="maxUses" label="Số lượt sử dụng tối đa">
            <InputNumber min={0} className="w-full" />
          </Form.Item>
          <Form.Item name="isActive" label="Kích hoạt" valuePropName="checked">
            <Switch />
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        title="Thống kê ưu đãi"
        open={!!stats}
        onOk={() => setStats(null)}
        onCancel={() => setStats(null)}
        footer={null}
        width={700}
      >
        {stats && (
          <>
            <p>
              <strong>Mã:</strong> {stats.promotion?.code} - {stats.promotion?.name}
            </p>
            <p>
              <strong>Tổng lượt dùng:</strong> {stats.totalUses}
            </p>
            <p>
              <strong>Tổng tiền đã giảm:</strong> {stats.totalDiscount?.toLocaleString()} đ
            </p>
            <Table
              size="small"
              rowKey={(r) => r._id}
              dataSource={stats.tickets || []}
              pagination={false}
              columns={[
                {
                  title: 'Khách hàng',
                  dataIndex: 'user',
                  key: 'user',
                  render: (u) => (u ? `${u.name || ''} (${u.email || ''})` : '—')
                },
                {
                  title: 'Ngày',
                  dataIndex: 'createdAt',
                  key: 'createdAt',
                  render: (d) => dayjs(d).format('DD/MM/YYYY HH:mm')
                },
                {
                  title: 'Giảm',
                  dataIndex: 'discount',
                  key: 'discount',
                  render: (v) => `${(v || 0).toLocaleString()} đ`
                },
                {
                  title: 'Thanh toán',
                  dataIndex: 'totalAmount',
                  key: 'totalAmount',
                  render: (v) => `${(v || 0).toLocaleString()} đ`
                }
              ]}
            />
          </>
        )}
      </Modal>
    </div>
  );
}

export default AdminPromotionsPage;
