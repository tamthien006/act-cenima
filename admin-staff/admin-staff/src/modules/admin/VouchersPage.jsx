import React, { useEffect, useState } from 'react';
import { Table, Button, Space, Tag, Modal, Form, Input, InputNumber, DatePicker, Select, Switch, message } from 'antd';
import dayjs from 'dayjs';
import { fetchVouchers, createVoucher, updateVoucher, deleteVoucher } from '../../services/voucherApi.js';

const { RangePicker } = DatePicker;
const { Option } = Select;

function AdminVouchersPage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [pagination, setPagination] = useState({ current: 1, pageSize: 10, total: 0 });
  const [editing, setEditing] = useState(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [form] = Form.useForm();

  const loadData = async (page = 1, pageSize = 10) => {
    try {
      setLoading(true);
      const body = await fetchVouchers({ page, limit: pageSize });
      const list = Array.isArray(body.data) ? body.data : body.vouchers || [];
      setItems(list);
      setPagination({ current: body.currentPage || page, pageSize, total: body.total || list.length });
    } catch (err) {
      const msg = err?.response?.data?.message || 'Không tải được danh sách voucher';
      message.error(msg);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadData(); }, []);

  const handleTableChange = (pager) => {
    loadData(pager.current, pager.pageSize);
  };

  const openCreate = () => {
    setEditing(null);
    form.resetFields();
    form.setFieldsValue({ discountType: 'percentage', isActive: true });
    setModalVisible(true);
  };

  const openEdit = (record) => {
    setEditing(record);
    form.setFieldsValue({
      code: record.code,
      name: record.name,
      description: record.description,
      discountType: record.discountType,
      discountValue: record.discountValue,
      maxDiscount: record.maxDiscount,
      minOrderAmount: record.minOrderAmount,
      pointsCost: record.pointsCost,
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
        discountType: values.discountType,
        discountValue: values.discountValue,
        maxDiscount: values.maxDiscount,
        minOrderAmount: values.minOrderAmount,
        pointsCost: values.pointsCost,
        startDate: values.dateRange?.[0]?.toISOString(),
        endDate: values.dateRange?.[1]?.toISOString(),
        maxUses: values.maxUses,
        isActive: values.isActive,
        // trường tương thích
        type: values.discountType === 'percentage' ? 'percent' : 'fixed',
        value: values.discountValue,
        minPurchase: values.minOrderAmount,
        usageLimit: values.maxUses
      };

      setLoading(true);
      if (editing) {
        await updateVoucher(editing._id || editing.id, payload);
        message.success('Cập nhật voucher thành công');
      } else {
        await createVoucher(payload);
        message.success('Tạo voucher thành công');
      }
      setEditing(null);
      form.resetFields();
      setModalVisible(false);
      loadData(pagination.current, pagination.pageSize);
    } catch (err) {
      if (err?.errorFields) return;
      const msg = err?.response?.data?.message || 'Lưu voucher thất bại';
      message.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = (record) => {
    Modal.confirm({
      title: 'Xóa voucher',
      content: `Bạn chắc chắn muốn xóa mã ${record.code}?`,
      okText: 'Xóa', okType: 'danger', cancelText: 'Hủy',
      async onOk() {
        try {
          setLoading(true);
          await deleteVoucher(record._id || record.id);
          message.success('Xóa voucher thành công');
          loadData(pagination.current, pagination.pageSize);
        } catch (err) {
          const msg = err?.response?.data?.message || 'Xóa voucher thất bại';
          message.error(msg);
        } finally { setLoading(false); }
      }
    });
  };

  const columns = [
    { title: 'Mã', dataIndex: 'code', key: 'code' },
    { title: 'Tên', dataIndex: 'name', key: 'name' },
    { title: 'Loại', dataIndex: 'discountType', key: 'discountType', render: (v) => <Tag>{v}</Tag> },
    { title: 'Giá trị', key: 'value', render: (_, r) => r.discountType === 'percentage' ? `${r.discountValue}%` : `${Number(r.discountValue||0).toLocaleString()}đ` },
    { title: 'Điểm', dataIndex: 'pointsCost', key: 'pointsCost', render: v => v>0? v : '-' },
    { title: 'Thời gian', key: 'time', render: (r) => `${dayjs(r.startDate).format('DD/MM/YYYY')} → ${dayjs(r.endDate).format('DD/MM/YYYY')}` },
    { title: 'TT', dataIndex: 'isActive', key: 'isActive', render: (v) => v ? <Tag color="green">Active</Tag> : <Tag>Off</Tag> },
    {
      title: 'Thao tác', key: 'actions',
      render: (_, record) => (
        <Space>
          <Button size="small" onClick={() => openEdit(record)}>Sửa</Button>
          <Button size="small" danger onClick={() => handleDelete(record)}>Xóa</Button>
        </Space>
      )
    }
  ];

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold">Voucher</h2>
        <Button type="primary" onClick={openCreate}>Thêm voucher</Button>
      </div>
      <Table
        rowKey={(r) => r._id || r.id}
        loading={loading}
        dataSource={items}
        columns={columns}
        pagination={pagination}
        onChange={handleTableChange}
      />

      <Modal
        title={editing ? 'Sửa voucher' : 'Thêm voucher'}
        open={modalVisible}
        onOk={handleSave}
        onCancel={() => { setModalVisible(false); setEditing(null); }}
        okText="Lưu"
        cancelText="Hủy"
        destroyOnClose
      >
        <Form form={form} layout="vertical">
          <Form.Item label="Mã" name="code" rules={[{ required: true, message: 'Nhập mã' }]}>
            <Input placeholder="VD: ACTV50"/>
          </Form.Item>
          <Form.Item label="Tên" name="name" rules={[{ required: true, message: 'Nhập tên' }]}>
            <Input placeholder="Tên voucher"/>
          </Form.Item>
          <Form.Item label="Mô tả" name="description">
            <Input placeholder="Mô tả"/>
          </Form.Item>
          <Form.Item label="Loại giảm" name="discountType" rules={[{ required: true }]}>
            <Select>
              <Option value="percentage">Phần trăm</Option>
              <Option value="fixed">Cố định</Option>
            </Select>
          </Form.Item>
          <Form.Item label="Giá trị" name="discountValue" rules={[{ required: true }]}>
            <InputNumber min={0} className="w-full"/>
          </Form.Item>
          <Form.Item label="Giảm tối đa" name="maxDiscount">
            <InputNumber min={0} className="w-full"/>
          </Form.Item>
          <Form.Item label="Đơn tối thiểu" name="minOrderAmount">
            <InputNumber min={0} className="w-full"/>
          </Form.Item>
          <Form.Item label="Điểm đổi" name="pointsCost">
            <InputNumber min={0} className="w-full"/>
          </Form.Item>
          <Form.Item label="Khoảng thời gian" name="dateRange" rules={[{ required: true, message: 'Chọn thời gian' }]}>
            <RangePicker className="w-full"/>
          </Form.Item>
          <Form.Item label="Giới hạn lượt" name="maxUses">
            <InputNumber min={0} className="w-full"/>
          </Form.Item>
          <Form.Item label="Kích hoạt" name="isActive" valuePropName="checked">
            <Switch/>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}

export default AdminVouchersPage;
