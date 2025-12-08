import React, { useEffect, useState } from 'react';
import { Table, Tag, Space, Button, Select, Modal, message, Form, Input } from 'antd';
import dayjs from 'dayjs';
import { fetchUsers, updateUser, deleteUser } from '../../services/userApi.js';

const { Option } = Select;

function AdminUsersPage() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [editForm] = Form.useForm();
  const [banUser, setBanUser] = useState(null);
  const [banReason, setBanReason] = useState('');

  const loadUsers = async () => {
    try {
      setLoading(true);
      const body = await fetchUsers();
      const list = Array.isArray(body.data) ? body.data : body.users || [];
      setUsers(list);
    } catch (err) {
      const msg = err?.response?.data?.message || 'Không tải được danh sách người dùng';
      message.error(msg);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUsers();
  }, []);

  const openEditModal = (user) => {
    setEditingUser(user);
    editForm.setFieldsValue({
      name: user.name,
      email: user.email,
      phone: user.phone,
      role: user.role
    });
  };

  const handleEditSubmit = async () => {
    try {
      const values = await editForm.validateFields();
      if (!editingUser) return;

      setLoading(true);
      await updateUser(editingUser._id || editingUser.id, values);
      message.success('Cập nhật người dùng thành công');
      setEditingUser(null);
      loadUsers();
    } catch (err) {
      if (err?.errorFields) return; // lỗi validate form
      const msg = err?.response?.data?.message || 'Cập nhật người dùng thất bại';
      message.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleRoleChange = async (user, newRole) => {
    try {
      setLoading(true);
      await updateUser(user._id || user.id, {
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: newRole
      });
      message.success('Cập nhật quyền thành công');
      loadUsers();
    } catch (err) {
      const msg = err?.response?.data?.message || 'Cập nhật quyền thất bại';
      message.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = (user) => {
    // Nếu user đang active -> mở modal nhập lý do ban
    setBanUser(user);
    setBanReason('');
  };

  const handleConfirmBan = async () => {
    if (!banUser) return;
    try {
      setLoading(true);
      await deleteUser(banUser._id || banUser.id, banReason?.trim());
      message.success('Đã khóa / ban tài khoản người dùng');
      setBanUser(null);
      setBanReason('');
      loadUsers();
    } catch (err) {
      const msg = err?.response?.data?.message || 'Ban người dùng thất bại';
      message.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const columns = [
    {
      title: 'Tên',
      dataIndex: 'name',
      key: 'name'
    },
    {
      title: 'Email',
      dataIndex: 'email',
      key: 'email'
    },
    {
      title: 'Số điện thoại',
      dataIndex: 'phone',
      key: 'phone',
      render: (value) => value || '—'
    },
    {
      title: 'Vai trò',
      dataIndex: 'role',
      key: 'role',
      render: (value, record) => (
        <Select
          size="small"
          value={value}
          style={{ width: 120 }}
          onChange={(newRole) => handleRoleChange(record, newRole)}
        >
          <Option value="user">User</Option>
          <Option value="staff">Staff</Option>
          <Option value="admin">Admin</Option>
        </Select>
      )
    },
    {
      title: 'Ngày tạo',
      dataIndex: 'createdAt',
      key: 'createdAt',
      render: (value) => (value ? dayjs(value).format('DD/MM/YYYY HH:mm') : '—')
    },
    {
      title: 'Thao tác',
      key: 'actions',
      width: 260,
      render: (_, record) => {
        const isBanned = record.isActive === false;
        return (
          <Space>
            <Tag color={record.role === 'admin' ? 'red' : record.role === 'staff' ? 'blue' : 'default'}>
              {record.role}
            </Tag>
            <Button size="small" onClick={() => openEditModal(record)}>
              Sửa
            </Button>
            <Button
              size="small"
              danger={!isBanned}
              disabled={record.role === 'admin'}
              onClick={async () => {
                if (isBanned) {
                  // Mở khóa tài khoản
                  try {
                    setLoading(true);
                    await updateUser(record._id || record.id, {
                      name: record.name,
                      email: record.email,
                      phone: record.phone,
                      role: record.role,
                      isActive: true
                    });
                    message.success('Đã mở khóa tài khoản');
                    loadUsers();
                  } catch (err) {
                    const msg = err?.response?.data?.message || 'Mở khóa tài khoản thất bại';
                    message.error(msg);
                  } finally {
                    setLoading(false);
                  }
                } else {
                  handleDelete(record);
                }
              }}
            >
              {isBanned ? 'Mở khóa' : 'Ban'}
            </Button>
          </Space>
        );
      }
    }
  ];

  return (
    <div className="bg-white p-4 rounded shadow min-h-[300px]">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-lg font-semibold">Quản lý người dùng (Admin)</h2>
      </div>

      <Table
        rowKey={(record) => record._id || record.id}
        loading={loading}
        columns={columns}
        dataSource={users}
        pagination={false}
      />

      <Modal
        open={!!editingUser}
        title="Sửa thông tin người dùng"
        onCancel={() => setEditingUser(null)}
        onOk={handleEditSubmit}
        confirmLoading={loading}
        okText="Lưu"
        cancelText="Hủy"
      >
        <Form
          form={editForm}
          layout="vertical"
        >
          <Form.Item
            label="Tên"
            name="name"
            rules={[{ required: true, message: 'Vui lòng nhập tên' }]}
          >
            <Input />
          </Form.Item>

          <Form.Item
            label="Email"
            name="email"
            rules={[{ required: true, message: 'Vui lòng nhập email' }]}
          >
            <Input type="email" />
          </Form.Item>

          <Form.Item
            label="Số điện thoại"
            name="phone"
          >
            <Input />
          </Form.Item>

          <Form.Item
            label="Vai trò"
            name="role"
            rules={[{ required: true, message: 'Vui lòng chọn vai trò' }]}
          >
            <Select>
              <Option value="user">User</Option>
              <Option value="staff">Staff</Option>
              <Option value="admin">Admin</Option>
            </Select>
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        open={!!banUser}
        title={banUser ? `Ban / khóa tài khoản: ${banUser.name}` : 'Ban tài khoản'}
        onCancel={() => { setBanUser(null); setBanReason(''); }}
        onOk={handleConfirmBan}
        confirmLoading={loading}
        okText="Ban tài khoản"
        okButtonProps={{ danger: true }}
        cancelText="Hủy"
      >
        <p className="mb-2 text-sm text-gray-600">
          Tài khoản sẽ bị khóa không cho đăng nhập cho đến khi được mở khóa lại.
        </p>
        <Input.TextArea
          rows={3}
          maxLength={255}
          placeholder="Nhập lý do ban (ví dụ: spam, vi phạm nội quy...)"
          value={banReason}
          onChange={(e) => setBanReason(e.target.value)}
        />
      </Modal>
    </div>
  );
}

export default AdminUsersPage;
