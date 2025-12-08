import React, { useEffect, useState } from 'react';
import { Button, Table, Space, Modal, Form, Input, InputNumber, Select, Tag, message } from 'antd';
import { fetchRooms, createRoom, updateRoom, deleteRoom } from '../../services/roomApi.js';
import { fetchCinemas } from '../../services/cinemaApi.js';

const { Option } = Select;

function AdminRoomsPage() {
  const [loading, setLoading] = useState(false);
  const [rooms, setRooms] = useState([]);
  const [pagination, setPagination] = useState({ current: 1, pageSize: 10, total: 0 });
  const [modalVisible, setModalVisible] = useState(false);
  const [editingRoom, setEditingRoom] = useState(null);
  const [cinemas, setCinemas] = useState([]);
  const [form] = Form.useForm();

  const loadCinemas = async () => {
    try {
      const body = await fetchCinemas({ page: 1, limit: 100 });
      const list = Array.isArray(body.data) ? body.data : body.cinemas || [];
      setCinemas(list);
    } catch (err) {
      const msg = err?.response?.data?.message || 'Không tải được danh sách rạp';
      message.error(msg);
    }
  };

  const loadRooms = async (page = 1, pageSize = 10) => {
    try {
      setLoading(true);
      const body = await fetchRooms({ page, limit: pageSize });
      const list = Array.isArray(body.data) ? body.data : body.rooms || [];
      const total = typeof body.total === 'number' ? body.total : list.length;
      const currentPage = typeof body.currentPage === 'number' ? body.currentPage : page;

      setRooms(list);
      setPagination({ current: currentPage, pageSize, total });
    } catch (err) {
      const msg = err?.response?.data?.message || 'Không tải được danh sách phòng';
      message.error(msg);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCinemas();
    loadRooms();
  }, []);

  const handleTableChange = (pager) => {
    loadRooms(pager.current, pager.pageSize);
  };

  const openCreateModal = () => {
    setEditingRoom(null);
    form.resetFields();
    setModalVisible(true);
  };

  const openEditModal = (record) => {
    setEditingRoom(record);
    const cinemaField = record.cinemaId || record.theaterId || record.cinema;
    const cinemaId =
      cinemaField && typeof cinemaField === 'object'
        ? cinemaField._id || cinemaField.id
        : cinemaField;

    form.setFieldsValue({
      name: record.name,
      cinemaId,
      rows: record.rows,
      seatsPerRow: record.seatsPerRow,
      screenType: record.screenType
    });
    setModalVisible(true);
  };

  const handleDelete = (record) => {
    Modal.confirm({
      title: 'Xoá phòng chiếu',
      content: `Bạn chắc chắn muốn xoá phòng "${record.name}"?`,
      okText: 'Xoá',
      cancelText: 'Huỷ',
      okType: 'danger',
      async onOk() {
        try {
          await deleteRoom(record._id || record.id);
          message.success('Đã xoá phòng chiếu');
          loadRooms(pagination.current, pagination.pageSize);
        } catch (err) {
          const msg = err?.response?.data?.message || 'Xoá phòng chiếu thất bại';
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
        cinemaId: values.cinemaId,
        rows: values.rows,
        seatsPerRow: values.seatsPerRow,
        screenType: values.screenType
      };

      if (editingRoom) {
        await updateRoom(editingRoom._id || editingRoom.id, payload);
        message.success('Cập nhật phòng chiếu thành công');
      } else {
        await createRoom(payload);
        message.success('Tạo phòng chiếu mới thành công');
      }

      setModalVisible(false);
      setEditingRoom(null);
      loadRooms(pagination.current, pagination.pageSize);
    } catch (err) {
      if (err?.errorFields) return;
      const msg = err?.response?.data?.message || 'Lưu phòng chiếu thất bại';
      message.error(msg);
    }
  };

  const columns = [
    {
      title: 'Tên phòng',
      dataIndex: 'name',
      key: 'name',
      sorter: (a, b) => (a.name || '').localeCompare(b.name || '')
    },
    {
      title: 'Rạp',
      dataIndex: 'cinema',
      key: 'cinema',
      render: (_, record) => {
        // 1. Nếu backend populate trực tiếp vào cinemaId (object)
        if (record.cinemaId && typeof record.cinemaId === 'object') {
          return record.cinemaId.name || '—';
        }

        // 2. Nếu đã populate vào field cinema
        if (record.cinema?.name) return record.cinema.name;

        // 3. Nếu chỉ có ID -> tra trong danh sách cinemas đã load
        const id = record.cinemaId || record.theaterId;
        if (id && Array.isArray(cinemas) && cinemas.length > 0) {
          const found = cinemas.find((c) => (c._id || c.id) === id);
          if (found?.name) return found.name;
        }

        // 4. Fallback
        return record.cinemaName || '—';
      }
    },
    {
      title: 'Số hàng',
      dataIndex: 'rows',
      key: 'rows',
      width: 100
    },
    {
      title: 'Ghế/hàng',
      dataIndex: 'seatsPerRow',
      key: 'seatsPerRow',
      width: 110
    },
    {
      title: 'Sức chứa',
      key: 'capacity',
      width: 120,
      render: (record) => record.capacity || (record.rows && record.seatsPerRow ? record.rows * record.seatsPerRow : '-')
    },
    {
      title: 'Loại màn hình',
      dataIndex: 'screenType',
      key: 'screenType',
      width: 140,
      render: (type) => {
        const map = {
          standard: 'Standard',
          '3d': '3D',
          imax: 'IMAX',
          '4dx': '4DX'
        };
        return <Tag>{map[type] || type}</Tag>;
      }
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
        <h2 className="text-lg font-semibold text-slate-50">Quản lý phòng chiếu</h2>
        <Button type="primary" onClick={openCreateModal}>
          Thêm phòng chiếu
        </Button>
      </div>

      <Table
        rowKey={(record) => record._id || record.id}
        loading={loading}
        columns={columns}
        dataSource={rooms}
        pagination={pagination}
        onChange={handleTableChange}
      />

      <Modal
        title={editingRoom ? 'Cập nhật phòng chiếu' : 'Thêm phòng chiếu mới'}
        open={modalVisible}
        onCancel={() => {
          setModalVisible(false);
          setEditingRoom(null);
        }}
        onOk={handleSubmit}
        okText="Lưu"
        cancelText="Huỷ"
        destroyOnClose
      >
        <Form layout="vertical" form={form}>
          <Form.Item
            label="Tên phòng"
            name="name"
            rules={[{ required: true, message: 'Vui lòng nhập tên phòng' }]}
          >
            <Input placeholder="Tên phòng" />
          </Form.Item>

          <Form.Item
            label="Rạp"
            name="cinemaId"
            rules={[{ required: true, message: 'Vui lòng chọn rạp' }]}
          >
            <Select placeholder="Chọn rạp">
              {cinemas.map((c) => (
                <Option key={c._id || c.id} value={c._id || c.id}>
                  {c.name}
                </Option>
              ))}
            </Select>
          </Form.Item>

          <Form.Item
            label="Số hàng ghế"
            name="rows"
            rules={[{ required: true, message: 'Vui lòng nhập số hàng ghế' }]}
          >
            <InputNumber min={1} className="w-full" placeholder="Ví dụ: 8" />
          </Form.Item>

          <Form.Item
            label="Số ghế mỗi hàng"
            name="seatsPerRow"
            rules={[{ required: true, message: 'Vui lòng nhập số ghế mỗi hàng' }]}
          >
            <InputNumber min={1} className="w-full" placeholder="Ví dụ: 12" />
          </Form.Item>

          <Form.Item
            label="Loại màn hình"
            name="screenType"
            rules={[{ required: true, message: 'Vui lòng chọn loại màn hình' }]}
          >
            <Select placeholder="Chọn loại màn hình">
              <Option value="standard">Standard</Option>
              <Option value="3d">3D</Option>
              <Option value="imax">IMAX</Option>
              <Option value="4dx">4DX</Option>
            </Select>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}

export default AdminRoomsPage;
