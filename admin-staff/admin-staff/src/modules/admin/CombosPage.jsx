import React, { useEffect, useState } from 'react';
import { Table, Button, Space, Tag, Modal, Form, Input, InputNumber, Switch, message } from 'antd';
import { fetchCombos, createCombo, updateCombo, deleteCombo } from '../../services/comboApi.js';

function AdminCombosPage() {
  const [combos, setCombos] = useState([]);
  const [loading, setLoading] = useState(false);
  const [editing, setEditing] = useState(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [form] = Form.useForm();

  const loadCombos = async () => {
    try {
      setLoading(true);
      const body = await fetchCombos();
      const list = Array.isArray(body.data) ? body.data : body.combos || [];
      setCombos(list);
    } catch (err) {
      const msg = err?.response?.data?.message || 'Không tải được danh sách combo';
      message.error(msg);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCombos();
  }, []);

  const openCreate = () => {
    setEditing(null);
    form.resetFields();
    form.setFieldsValue({ isActive: true });
    setModalVisible(true);
  };

  const openEdit = (record) => {
    setEditing(record);
    form.setFieldsValue({
      name: record.name,
      shortDescription: record.shortDescription,
      price: record.price,
      originalPrice: record.originalPrice,
      isActive: record.isActive
    });
    setModalVisible(true);
  };

  const handleSave = async () => {
    try {
      const values = await form.validateFields();
      const payload = {
        name: values.name,
        shortDescription: values.shortDescription,
        price: values.price,
        originalPrice: values.originalPrice,
        isActive: values.isActive
      };

      setLoading(true);
      if (editing) {
        await updateCombo(editing._id || editing.id, payload);
        message.success('Cập nhật combo thành công');
      } else {
        await createCombo({
          ...payload,
          description: values.shortDescription,
          items: [
            { name: 'Bắp', quantity: 1 },
            { name: 'Nước', quantity: 1 }
          ]
        });
        message.success('Tạo combo thành công');
      }
      setEditing(null);
      form.resetFields();
      setModalVisible(false);
      loadCombos();
    } catch (err) {
      if (err?.errorFields) return;
      const msg = err?.response?.data?.message || 'Lưu combo thất bại';
      message.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (record) => {
    Modal.confirm({
      title: 'Xóa combo',
      content: `Bạn chắc chắn muốn xóa combo "${record.name}"?`,
      okText: 'Xóa',
      okType: 'danger',
      cancelText: 'Hủy',
      onOk: async () => {
        try {
          setLoading(true);
          await deleteCombo(record._id || record.id);
          message.success('Xóa combo thành công');
          loadCombos();
        } catch (err) {
          const msg = err?.response?.data?.message || 'Xóa combo thất bại';
          message.error(msg);
        } finally {
          setLoading(false);
        }
      }
    });
  };

  const columns = [
    {
      title: 'Tên combo',
      dataIndex: 'name',
      key: 'name'
    },
    {
      title: 'Mô tả ngắn',
      dataIndex: 'shortDescription',
      key: 'shortDescription',
      render: (v) => v || '—'
    },
    {
      title: 'Giá',
      dataIndex: 'price',
      key: 'price',
      render: (v) => `${(v || 0).toLocaleString()} đ`
    },
    {
      title: 'Giá gốc',
      dataIndex: 'originalPrice',
      key: 'originalPrice',
      render: (v) => (v ? `${v.toLocaleString()} đ` : '—')
    },
    {
      title: 'Trạng thái',
      dataIndex: 'isActive',
      key: 'isActive',
      render: (active) => (
        <Tag color={active === false ? 'red' : 'green'}>
          {active === false ? 'Đã tắt' : 'Đang bán'}
        </Tag>
      )
    },
    {
      title: 'Thao tác',
      key: 'actions',
      render: (_, record) => (
        <Space>
          <Button size="small" onClick={() => openEdit(record)}>
            Sửa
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
        <h2 className="text-lg font-semibold">Quản lý combo bắp nước</h2>
        <Button type="primary" onClick={openCreate}>
          Thêm combo
        </Button>
      </div>

      <Table
        rowKey={(r) => r._id || r.id}
        loading={loading}
        columns={columns}
        dataSource={combos}
        pagination={false}
      />

      <Modal
        title={editing ? 'Sửa combo' : 'Thêm combo'}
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
            name="name"
            label="Tên combo"
            rules={[{ required: true, message: 'Nhập tên combo' }]}
          >
            <Input />
          </Form.Item>
          <Form.Item name="shortDescription" label="Mô tả ngắn">
            <Input />
          </Form.Item>
          <Form.Item
            name="price"
            label="Giá bán"
            rules={[{ required: true, message: 'Nhập giá bán' }]}
          >
            <InputNumber min={0} className="w-full" />
          </Form.Item>
          <Form.Item name="originalPrice" label="Giá gốc">
            <InputNumber min={0} className="w-full" />
          </Form.Item>
          <Form.Item name="isActive" label="Đang bán" valuePropName="checked">
            <Switch />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}

export default AdminCombosPage;
