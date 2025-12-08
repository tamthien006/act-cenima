import React, { useEffect, useState } from 'react';
import { Button, Table, Space, Modal, Form, Input, InputNumber, Select, Tag, message, DatePicker } from 'antd';
import dayjs from 'dayjs';
import { fetchMovies, createMovie, updateMovie, deleteMovie } from '../../services/movieApi.js';

const { Option } = Select;

function AdminMoviesPage() {
  const [loading, setLoading] = useState(false);
  const [movies, setMovies] = useState([]);
  const [pagination, setPagination] = useState({ current: 1, pageSize: 10, total: 0 });
  const [modalVisible, setModalVisible] = useState(false);
  const [editingMovie, setEditingMovie] = useState(null);
  const [statusFilter, setStatusFilter] = useState('all');
  const [form] = Form.useForm();

  const loadMovies = async (page = 1, pageSize = 10, status = statusFilter) => {
    try {
      setLoading(true);
      const params = { page, limit: pageSize };
      if (status && status !== 'all') {
        params.status = status;
      }

      const body = await fetchMovies(params); // axios -> localhost:5000/api/v1

      const list = Array.isArray(body.data)
        ? body.data
        : Array.isArray(body.movies)
        ? body.movies
        : [];
      const total = typeof body.total === 'number' ? body.total : list.length;
      const currentPage = typeof body.currentPage === 'number' ? body.currentPage : page;

      setMovies(list);
      setPagination({ current: currentPage, pageSize, total });
    } catch (err) {
      const msg = err?.response?.data?.message || 'Không tải được danh sách phim';
      message.error(msg);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMovies();
  }, []);

  const handleTableChange = (pager) => {
    loadMovies(pager.current, pager.pageSize);
  };

  const openCreateModal = () => {
    setEditingMovie(null);
    form.resetFields();
    setModalVisible(true);
  };

  const openEditModal = (record) => {
    setEditingMovie(record);
    form.setFieldsValue({
      title: record.title,
      duration: record.duration,
      director: record.director,
      genres: record.genres || record.genre,
      status: record.status,
      posterUrl: record.posterUrl || record.poster,
      trailerUrl: record.trailerUrl || record.trailer,
      description: record.description,
      releaseDate: record.releaseDate ? dayjs(record.releaseDate) : null,
      endDate: record.endDate ? dayjs(record.endDate) : null
    });
    setModalVisible(true);
  };

  const handleDelete = (record) => {
    Modal.confirm({
      title: 'Xoá phim',
      content: `Bạn chắc chắn muốn xoá phim "${record.title}"?`,
      okText: 'Xoá',
      cancelText: 'Huỷ',
      okType: 'danger',
      async onOk() {
        try {
          await deleteMovie(record._id || record.id);
          message.success('Đã xoá phim');
          loadMovies(pagination.current, pagination.pageSize);
        } catch (err) {
          const msg = err?.response?.data?.message || 'Xoá phim thất bại';
          message.error(msg);
        }
      }
    });
  };

  const handleSubmit = async () => {
    try {
      const values = await form.validateFields();

      const payload = {
        // Required by validator
        title: values.title,
        duration: values.duration,
        description: values.description,
        director: values.director,
        genres: values.genres,
        releaseDate: values.releaseDate ? values.releaseDate.format('YYYY-MM-DD') : undefined,
        endDate: values.endDate ? values.endDate.format('YYYY-MM-DD') : undefined,
        // Optional fields
        cast: values.cast || [],
        status: values.status,
        posterUrl: values.posterUrl,
        trailerUrl: values.trailerUrl,
        // Compat with controller using singular names
        genre: values.genres,
        poster: values.posterUrl,
        trailer: values.trailerUrl
      };

      if (editingMovie) {
        await updateMovie(editingMovie._id || editingMovie.id, payload);
        message.success('Cập nhật phim thành công');
      } else {
        await createMovie(payload);
        message.success('Tạo phim mới thành công');
      }

      setModalVisible(false);
      setEditingMovie(null);
      loadMovies(pagination.current, pagination.pageSize);
    } catch (err) {
      if (err?.errorFields) {
        return;
      }
      const msg = err?.response?.data?.message || 'Lưu phim thất bại';
      message.error(msg);
    }
  };

  const columns = [
    {
      title: 'Tiêu đề',
      dataIndex: 'title',
      key: 'title',
      sorter: (a, b) => (a.title || '').localeCompare(b.title || '')
    },
    {
      title: 'Thời lượng (phút)',
      dataIndex: 'duration',
      key: 'duration',
      width: 130,
      sorter: (a, b) => (a.duration || 0) - (b.duration || 0)
    },
    {
      title: 'Đạo diễn',
      dataIndex: 'director',
      key: 'director'
    },
    {
      title: 'Thể loại',
      dataIndex: 'genres',
      key: 'genres',
      render: (genres, record) => {
        const list = Array.isArray(genres)
          ? genres
          : Array.isArray(record?.genre)
          ? record.genre
          : [];
        return list.map((g) => (
          <Tag key={g}>{g}</Tag>
        ));
      }
    },
    {
      title: 'Trạng thái',
      dataIndex: 'status',
      key: 'status',
      width: 120,
      render: (status) => {
        let color = 'default';
        if (status === 'showing') color = 'green';
        if (status === 'upcoming') color = 'blue';
        if (status === 'ended') color = 'red';
        return <Tag color={color}>{status}</Tag>;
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
        <h2 className="text-lg font-semibold text-slate-50">Quản lý phim</h2>
        <div className="flex items-center gap-3">
          <Select
            size="middle"
            value={statusFilter}
            onChange={(value) => {
              setStatusFilter(value);
              loadMovies(1, pagination.pageSize, value);
            }}
            style={{ width: 200 }}
          >
            <Option value="all">Tất cả trạng thái</Option>
            <Option value="showing">Đang chiếu</Option>
            <Option value="upcoming">Sắp chiếu</Option>
            <Option value="ended">Đã kết thúc</Option>
          </Select>
          <Button type="primary" onClick={openCreateModal}>
            Thêm phim
          </Button>
        </div>
      </div>

      <Table
        rowKey={(record) => record._id || record.id}
        loading={loading}
        columns={columns}
        dataSource={movies}
        pagination={pagination}
        onChange={handleTableChange}
      />

      <Modal
        title={editingMovie ? 'Cập nhật phim' : 'Thêm phim mới'}
        open={modalVisible}
        onCancel={() => {
          setModalVisible(false);
          setEditingMovie(null);
        }}
        onOk={handleSubmit}
        okText="Lưu"
        cancelText="Huỷ"
        destroyOnClose
      >
        <Form layout="vertical" form={form}>
          <Form.Item
            label="Tiêu đề"
            name="title"
            rules={[{ required: true, message: 'Vui lòng nhập tiêu đề phim' }]}
          >
            <Input placeholder="Tên phim" />
          </Form.Item>

          <Form.Item
            label="Thời lượng (phút)"
            name="duration"
            rules={[{ required: true, message: 'Vui lòng nhập thời lượng' }]}
          >
            <InputNumber min={1} className="w-full" />
          </Form.Item>

          <Form.Item label="Đạo diễn" name="director">
            <Input placeholder="Tên đạo diễn" />
          </Form.Item>

          <Form.Item label="Thể loại" name="genres">
            <Select mode="tags" placeholder="Nhập các thể loại" />
          </Form.Item>

          <Form.Item
            label="Mô tả"
            name="description"
            rules={[{ required: true, message: 'Vui lòng nhập mô tả phim' }]}
          >
            <Input.TextArea rows={4} placeholder="Mô tả ngắn về phim" />
          </Form.Item>

          <Form.Item
            label="Ngày phát hành"
            name="releaseDate"
            rules={[{ required: true, message: 'Vui lòng chọn ngày phát hành' }]}
          >
            <DatePicker className="w-full" format="YYYY-MM-DD" />
          </Form.Item>

          <Form.Item
            label="Ngày kết thúc"
            name="endDate"
            rules={[{ required: true, message: 'Vui lòng chọn ngày kết thúc' }]}
          >
            <DatePicker className="w-full" format="YYYY-MM-DD" />
          </Form.Item>

          <Form.Item
            label="Trạng thái"
            name="status"
            rules={[{ required: true, message: 'Vui lòng chọn trạng thái' }]}
          >
            <Select placeholder="Chọn trạng thái">
              <Option value="showing">Đang chiếu</Option>
              <Option value="upcoming">Sắp chiếu</Option>
              <Option value="ended">Đã kết thúc</Option>
            </Select>
          </Form.Item>

          <Form.Item label="Poster URL" name="posterUrl">
            <Input placeholder="Link ảnh poster" />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}

export default AdminMoviesPage;
