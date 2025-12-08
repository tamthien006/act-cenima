import React, { useEffect, useState } from 'react';
import { Card, Form, Input, Button, message } from 'antd';
import http from '../../services/http.js';

const StaffProfile = () => {
  const [form] = Form.useForm();
  const [pwdForm] = Form.useForm();
  const [loading, setLoading] = useState(false);

  const load = async () => {
    try {
      const res = await http.get('/auth/me');
      const data = res.data?.data || res.data || {};
      form.setFieldsValue({ name: data.name, email: data.email, phone: data.phone });
    } catch (err) {
      message.error(err?.response?.data?.message || 'Không tải được hồ sơ');
    }
  };

  useEffect(() => { load(); }, []);

  const save = async () => {
    try {
      setLoading(true);
      const values = await form.validateFields();
      await http.put('/auth/me', values);
      message.success('Cập nhật thành công');
    } catch (err) {
      if (err?.errorFields) return;
      message.error(err?.response?.data?.message || 'Cập nhật thất bại');
    } finally {
      setLoading(false);
    }
  };

  const changePassword = async () => {
    try {
      const values = await pwdForm.validateFields();
      await http.put('/auth/me/password', values);
      message.success('Đổi mật khẩu thành công');
      pwdForm.resetFields();
    } catch (err) {
      if (err?.errorFields) return;
      message.error(err?.response?.data?.message || 'Đổi mật khẩu thất bại');
    }
  };

  return (
    <div className="p-4 space-y-4">
      <Card title="Thông tin cá nhân">
        <Form layout="vertical" form={form}>
          <Form.Item label="Họ tên" name="name" rules={[{ required: true, message: 'Vui lòng nhập họ tên' }]}>
            <Input />
          </Form.Item>
          <Form.Item label="Email" name="email" rules={[{ type: 'email', message: 'Email không hợp lệ' }]}>
            <Input />
          </Form.Item>
          <Form.Item label="Số điện thoại" name="phone">
            <Input />
          </Form.Item>
          <Button type="primary" onClick={save} loading={loading}>Lưu</Button>
        </Form>
      </Card>

      <Card title="Đổi mật khẩu">
        <Form layout="vertical" form={pwdForm}>
          <Form.Item label="Mật khẩu hiện tại" name="currentPassword" rules={[{ required: true }]}> 
            <Input.Password />
          </Form.Item>
          <Form.Item label="Mật khẩu mới" name="newPassword" rules={[{ required: true, min: 6 }]}>
            <Input.Password />
          </Form.Item>
          <Form.Item label="Nhập lại mật khẩu mới" name="confirmPassword" dependencies={["newPassword"]} rules={[({ getFieldValue }) => ({
            validator(_, value) {
              if (!value || getFieldValue('newPassword') === value) return Promise.resolve();
              return Promise.reject(new Error('Mật khẩu nhập lại không khớp'));
            }
          })]}>
            <Input.Password />
          </Form.Item>
          <Button type="primary" onClick={changePassword}>Đổi mật khẩu</Button>
        </Form>
      </Card>
    </div>
  );
};

export default StaffProfile;
