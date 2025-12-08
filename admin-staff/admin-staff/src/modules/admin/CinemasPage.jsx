import React, { useEffect, useState } from 'react';
import { Button, Table, Space, Modal, Form, Input, Switch, Tag, message } from 'antd';
import { fetchCinemas, createCinema, updateCinema, deleteCinema } from '../../services/cinemaApi.js';

function AdminCinemasPage() {
  const [loading, setLoading] = useState(false);
  const [cinemas, setCinemas] = useState([]);
  const [pagination, setPagination] = useState({ current: 1, pageSize: 10, total: 0 });
  const [modalVisible, setModalVisible] = useState(false);
  const [editingCinema, setEditingCinema] = useState(null);
  const [form] = Form.useForm();

  const loadCinemas = async (page = 1, pageSize = 10) => {
    try {
      setLoading(true);
      const body = await fetchCinemas({ page, limit: pageSize });
      const list = Array.isArray(body.data) ? body.data : body.cinemas || [];
      const total = typeof body.total === 'number' ? body.total : list.length;
      const currentPage = typeof body.currentPage === 'number' ? body.currentPage : page;

      setCinemas(list);
      setPagination({ current: currentPage, pageSize, total });
    } catch (err) {
      const msg = err?.response?.data?.message || 'Không tải được danh sách rạp';
      message.error(msg);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCinemas();
  }, []);

  const handleTableChange = (pager) => {
    loadCinemas(pager.current, pager.pageSize);
  };

  const openCreateModal = () => {
    setEditingCinema(null);
    form.resetFields();
    form.setFieldsValue({ isActive: true });
    setModalVisible(true);
  };

  const openEditModal = (record) => {
    setEditingCinema(record);
    form.setFieldsValue({
      name: record.name,
      address: record.address,
      city: record.location?.city || record.city,
      phone: record.phone,
      isActive: record.isActive
    });
    setModalVisible(true);
  };

  const handleDelete = (record) => {
    Modal.confirm({
      title: 'Xoá rạp',
      content: `Bạn chắc chắn muốn xoá rạp "${record.name}"?`,
      okText: 'Xoá',
      cancelText: 'Huỷ',
      okType: 'danger',
      async onOk() {
        try {
          await deleteCinema(record._id || record.id);
          message.success('Đã xoá rạp');
          loadCinemas(pagination.current, pagination.pageSize);
        } catch (err) {
          const msg = err?.response?.data?.message || 'Xoá rạp thất bại';
          message.error(msg);
        }
      }
    });
  };

  const handleSubmit = async () => {
    try {
      const values = await form.validateFields();
      const payload = {
        name: values.name,
        address: values.address,
        phone: values.phone,
        isActive: values.isActive,
        // backend yêu cầu location.city & location.country
        location: {
          city: values.city || '',
          country: 'Việt Nam'
        }
      };

      if (editingCinema) {
        await updateCinema(editingCinema._id || editingCinema.id, payload);
        message.success('Cập nhật rạp thành công');
      } else {
        await createCinema(payload);
        message.success('Tạo rạp mới thành công');
      }

      setModalVisible(false);
      setEditingCinema(null);
      loadCinemas(pagination.current, pagination.pageSize);
    } catch (err) {
      if (err?.errorFields) return;
      const msg = err?.response?.data?.message || 'Lưu rạp thất bại';
      message.error(msg);
    }
  };

  const columns = [
    {
      title: 'Tên rạp',
      dataIndex: 'name',
      key: 'name',
      sorter: (a, b) => (a.name || '').localeCompare(b.name || '')
    },
    {
      title: 'Địa chỉ',
      dataIndex: 'address',
      key: 'address'
    },
    {
      title: 'Thành phố',
      dataIndex: 'location',
      key: 'city',
      render: (location) => location?.city || '—'
    },
    {
      title: 'SĐT',
      dataIndex: 'phone',
      key: 'phone',
      width: 140
    },
    {
      title: 'Trạng thái',
      dataIndex: 'isActive',
      key: 'isActive',
      width: 120,
      render: (isActive) => (
        <Tag color={isActive ? 'green' : 'red'}>
          {isActive ? 'Đang hoạt động' : 'Đã tắt'}
        </Tag>
      )
    },
    {
      title: 'Thao tác',
      key: 'actions',
      width: 160,
      render: (_, record) => (
        <Space>
          <Button size="small" onClick={() => openEditModal(record)}>
            Sửa
          </Button>
          <Button size="small" danger onClick={() => handleDelete(record)}>
            Xoá
          </Button>
        </Space>
      )
    }
  ];

  return (
    <div className="rounded-2xl border border-slate-500/40 bg-slate-950/60 backdrop-blur-2xl shadow-[0_18px_50px_rgba(0,0,0,0.85)] p-4 md:p-6 min-h-[300px]">
      <div className="flex justify-between items-center mb-4 flex-wrap gap-3">
        <h2 className="text-lg font-semibold text-slate-50">Quản lý rạp</h2>
        <Button type="primary" onClick={openCreateModal}>
          Thêm rạp
        </Button>
      </div>

      <Table
        rowKey={(record) => record._id || record.id}
        loading={loading}
        columns={columns}
        dataSource={cinemas}
        pagination={pagination}
        onChange={handleTableChange}
      />

      <Modal
        title={editingCinema ? 'Cập nhật rạp' : 'Thêm rạp mới'}
        open={modalVisible}
        onCancel={() => {
          setModalVisible(false);
          setEditingCinema(null);
        }}
        onOk={handleSubmit}
        okText="Lưu"
        cancelText="Huỷ"
        destroyOnClose
      >
        <Form layout="vertical" form={form}>
          <Form.Item
            label="Tên rạp"
            name="name"
            rules={[{ required: true, message: 'Vui lòng nhập tên rạp' }]}
          >
            <Input placeholder="Tên rạp" />
          </Form.Item>

          <Form.Item
            label="Địa chỉ"
            name="address"
            rules={[{ required: true, message: 'Vui lòng nhập địa chỉ' }]}
          >
            <Input placeholder="Địa chỉ" />
          </Form.Item>

          <Form.Item label="Thành phố" name="city">
            <Input placeholder="Thành phố" />
          </Form.Item>

          <Form.Item label="Số điện thoại" name="phone">
            <Input placeholder="Số điện thoại" />
          </Form.Item>

          <Form.Item
            label="Trạng thái hoạt động"
            name="isActive"
            valuePropName="checked"
          >
            <Switch checkedChildren="Bật" unCheckedChildren="Tắt" />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}

export default AdminCinemasPage;
