import React, { useEffect, useState } from 'react';
import { Table, Button, Space, Tag, Modal, Form, Input, Switch, message } from 'antd';
import {
  fetchStaff,
  createStaff,
  updateStaff,
  toggleStaffActive
} from '../../services/userApi.js';

function AdminStaffPage() {
  const [staff, setStaff] = useState([]);
  const [loading, setLoading] = useState(false);
  const [createVisible, setCreateVisible] = useState(false);
  const [editingStaff, setEditingStaff] = useState(null);
  const [form] = Form.useForm();
  const [editForm] = Form.useForm();

  const loadStaff = async () => {
    try {
      setLoading(true);
      const body = await fetchStaff();
      const list = Array.isArray(body.data) ? body.data : body.staff || [];
      setStaff(list);
    } catch (err) {
      const msg = err?.response?.data?.message || 'Không tải được danh sách nhân viên';
      message.error(msg);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStaff();
  }, []);

  const openCreateModal = () => {
    form.resetFields();
    setCreateVisible(true);
  };

  const handleCreate = async () => {
    try {
      const values = await form.validateFields();
      setLoading(true);
      await createStaff(values);
      message.success('Tạo nhân viên thành công');
      setCreateVisible(false);
      loadStaff();
    } catch (err) {
      if (err?.errorFields) return; // validation error
      const msg = err?.response?.data?.message || 'Tạo nhân viên thất bại';
      message.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const openEditModal = (record) => {
    setEditingStaff(record);
    editForm.setFieldsValue({
      name: record.name,
      phone: record.phone,
      canViewOrders: record.permissions?.canViewOrders || false,
      canEditOrders: record.permissions?.canEditOrders || false,
      isActive: record.isActive !== false
    });
  };

  const handleEdit = async () => {
    if (!editingStaff) return;
    try {
      const values = await editForm.validateFields();
      setLoading(true);
      await updateStaff(editingStaff._id || editingStaff.id, {
        name: values.name,
        phone: values.phone,
        isActive: values.isActive,
        permissions: {
          canViewOrders: values.canViewOrders,
          canEditOrders: values.canEditOrders
        }
      });
      message.success('Cập nhật nhân viên thành công');
      setEditingStaff(null);
      loadStaff();
    } catch (err) {
      if (err?.errorFields) return;
      const msg = err?.response?.data?.message || 'Cập nhật nhân viên thất bại';
      message.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleToggleActive = async (record) => {
    try {
      setLoading(true);
      await toggleStaffActive(record._id || record.id);
      message.success(record.isActive ? 'Đã khóa tài khoản' : 'Đã mở khóa tài khoản');
      loadStaff();
    } catch (err) {
      const msg = err?.response?.data?.message || 'Thao tác thất bại';
      message.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const columns = [
    {
      title: 'Tên nhân viên',
      dataIndex: 'name',
      key: 'name'
    },
    {
      title: 'Email',
      dataIndex: 'email',
      key: 'email'
    },
    {
      title: 'SĐT',
      dataIndex: 'phone',
      key: 'phone',
      render: (v) => v || '—'
    },
    {
      title: 'Quyền',
      key: 'permissions',
      render: (_, record) => (
        <Space>
          {record.permissions?.canViewOrders && <Tag color="blue">Xem đơn</Tag>}
          {record.permissions?.canEditOrders && <Tag color="gold">Sửa đơn</Tag>}
          {!record.permissions?.canViewOrders && !record.permissions?.canEditOrders && (
            <Tag>Chưa phân quyền</Tag>
          )}
        </Space>
      )
    },
    {
      title: 'Trạng thái',
      dataIndex: 'isActive',
      key: 'isActive',
      render: (active) => (
        <Tag color={active === false ? 'red' : 'green'}>
          {active === false ? 'Đã khóa' : 'Đang hoạt động'}
        </Tag>
      )
    },
    {
      title: 'Thao tác',
      key: 'actions',
      render: (_, record) => (
        <Space>
          <Button size="small" onClick={() => openEditModal(record)}>
            Sửa
          </Button>
          <Button
            size="small"
            danger={record.isActive !== false}
            onClick={() => handleToggleActive(record)}
          >
            {record.isActive === false ? 'Mở khóa' : 'Khóa'}
          </Button>
        </Space>
      )
    }
  ];

  return (
    <div className="bg-white p-4 rounded shadow min-h-[300px]">
      <div className="flex justify-between items-center mb-4 flex-wrap gap-2">
        <h2 className="text-lg font-semibold">Quản lý nhân viên bán hàng (Staff)</h2>
        <Button type="primary" onClick={openCreateModal}>
          Thêm nhân viên
        </Button>
      </div>

      <Table
        rowKey={(record) => record._id || record.id}
        loading={loading}
        columns={columns}
        dataSource={staff}
        pagination={false}
      />

      <Modal
        title="Thêm nhân viên mới"
        open={createVisible}
        onOk={handleCreate}
        onCancel={() => setCreateVisible(false)}
        confirmLoading={loading}
        okText="Tạo"
        cancelText="Hủy"
      >
        <Form form={form} layout="vertical">
          <Form.Item name="name" label="Tên" rules={[{ required: true, message: 'Nhập tên' }]}>
            <Input />
          </Form.Item>
          <Form.Item
            name="email"
            label="Email"
            rules={[{ required: true, message: 'Nhập email' }, { type: 'email', message: 'Email không hợp lệ' }]}
          >
            <Input />
          </Form.Item>
          <Form.Item
            name="password"
            label="Mật khẩu"
            rules={[{ required: true, message: 'Nhập mật khẩu' }, { min: 6, message: 'Tối thiểu 6 ký tự' }]}
          >
            <Input.Password />
          </Form.Item>
          <Form.Item name="phone" label="Số điện thoại">
            <Input />
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        title="Sửa thông tin nhân viên"
        open={!!editingStaff}
        onOk={handleEdit}
        onCancel={() => setEditingStaff(null)}
        confirmLoading={loading}
        okText="Lưu"
        cancelText="Hủy"
      >
        <Form form={editForm} layout="vertical">
          <Form.Item name="name" label="Tên" rules={[{ required: true, message: 'Nhập tên' }]}>
            <Input />
          </Form.Item>
          <Form.Item name="phone" label="Số điện thoại">
            <Input />
          </Form.Item>
          <Form.Item label="Quyền">
            <Space direction="vertical">
              <Form.Item name="canViewOrders" valuePropName="checked" noStyle>
                <Switch />
              </Form.Item>
              <span className="ml-2">Được xem đơn hàng</span>
              <Form.Item name="canEditOrders" valuePropName="checked" noStyle>
                <Switch />
              </Form.Item>
              <span className="ml-2">Được sửa / xử lý đơn</span>
            </Space>
          </Form.Item>
          <Form.Item name="isActive" label="Đang hoạt động" valuePropName="checked">
            <Switch />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}

export default AdminStaffPage;
