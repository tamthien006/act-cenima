import React, { useEffect, useState } from 'react';
import {
  Button,
  Table,
  Space,
  Modal,
  Form,
  Select,
  DatePicker,
  InputNumber,
  Switch,
  Tag,
  message
} from 'antd';
import dayjs from 'dayjs';
import { fetchSchedules, createSchedule, updateSchedule, deleteSchedule } from '../../services/scheduleApi.js';
import { fetchMovies } from '../../services/movieApi.js';
import { fetchCinemas } from '../../services/cinemaApi.js';
import { fetchRooms } from '../../services/roomApi.js';

const { Option } = Select;
const { RangePicker } = DatePicker;

function AdminSchedulesPage() {
  const [loading, setLoading] = useState(false);
  const [schedules, setSchedules] = useState([]);
  const [pagination, setPagination] = useState({ current: 1, pageSize: 10, total: 0 });
  const [modalVisible, setModalVisible] = useState(false);
  const [editingSchedule, setEditingSchedule] = useState(null);
  const [movies, setMovies] = useState([]);
  const [cinemas, setCinemas] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [filters, setFilters] = useState({ movieId: null, theaterId: null, date: null });
  const [form] = Form.useForm();
  const selectedTheaterId = Form.useWatch('theaterId', form);
  const selectedMovieId = Form.useWatch('movieId', form);
  const selectedRoomId = Form.useWatch('roomId', form);

  const loadMovies = async () => {
    try {
      const body = await fetchMovies({ page: 1, limit: 100 });
      const list = Array.isArray(body.data) ? body.data : body.movies || [];
      setMovies(list);
    } catch (err) {
      const msg = err?.response?.data?.message || 'Không tải được danh sách phim';
      message.error(msg);
    }
  };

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

  const loadRooms = async () => {
    try {
      const body = await fetchRooms({ page: 1, limit: 100 });
      const list = Array.isArray(body.data) ? body.data : body.rooms || [];
      setRooms(list);
    } catch (err) {
      const msg = err?.response?.data?.message || 'Không tải được danh sách phòng chiếu';
      message.error(msg);
    }
  };

  const loadSchedules = async (page = 1, pageSize = 10, extraFilters = {}) => {
    try {
      setLoading(true);
      const params = { page, limit: pageSize };
      const f = { ...filters, ...extraFilters };
      if (f.movieId) params.movieId = f.movieId;
      if (f.theaterId) params.cinemaId = f.theaterId;
      if (f.date) params.date = f.date;

      const body = await fetchSchedules(params);
      const list = Array.isArray(body.data) ? body.data : body.schedules || [];
      const total = typeof body.total === 'number' ? body.total : list.length;
      const currentPage = typeof body.currentPage === 'number' ? body.currentPage : page;

      setSchedules(list);
      setPagination({ current: currentPage, pageSize, total });
    } catch (err) {
      const msg = err?.response?.data?.message || 'Không tải được danh sách lịch chiếu';
      message.error(msg);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMovies();
    loadCinemas();
    loadRooms();
    loadSchedules();
  }, []);

  const handleTableChange = (pager) => {
    loadSchedules(pager.current, pager.pageSize);
  };

  const handleFilterChange = (changed) => {
    const next = { ...filters, ...changed };
    setFilters(next);
    loadSchedules(1, pagination.pageSize, next);
  };

  const openCreateModal = () => {
    setEditingSchedule(null);
    form.resetFields();
    setModalVisible(true);
  };

  

  const openEditModal = (record) => {
    setEditingSchedule(record);
    // startTime & endTime là ISO string
    const start = record.startTime ? dayjs(record.startTime) : null;
    const end = record.endTime ? dayjs(record.endTime) : null;

    const movieId = record.movie?._id || record.movieId;
    const theaterField = record.theater || record.cinemaId || record.theaterId;
    const theaterId =
      theaterField && typeof theaterField === 'object'
        ? theaterField._id || theaterField.id
        : theaterField;
    const roomField = record.room || record.roomId;
    const roomId =
      roomField && typeof roomField === 'object'
        ? roomField._id || roomField.id
        : roomField;

    if (theaterId) {
      loadRooms();
    }

    form.setFieldsValue({
      movieId,
      theaterId,
      roomId,
      timeRange: start && end ? [start, end] : [],
      price:
        typeof record.price === 'number'
          ? record.price
          : typeof record.priceTable?.standard === 'number'
          ? record.priceTable.standard
          : undefined,
      is3d: record.is3d,
      hasSubtitles: record.hasSubtitles,
      isDubbed: record.isDubbed
    });
    setModalVisible(true);
  };

  const handleDelete = (record) => {
    Modal.confirm({
      title: 'Xoá lịch chiếu',
      content: `Bạn chắc chắn muốn xoá lịch chiếu của phim "${record.movie?.title || ''}"?`,
      okText: 'Xoá',
      cancelText: 'Huỷ',
      okType: 'danger',
      async onOk() {
        try {
          await deleteSchedule(record._id || record.id);
          message.success('Đã xoá lịch chiếu');
          loadSchedules(pagination.current, pagination.pageSize);
        } catch (err) {
          const msg = err?.response?.data?.message || 'Xoá lịch chiếu thất bại';
          message.error(msg);
        }
      }
    });
  };

  const handleSubmit = async () => {
    try {
      const values = await form.validateFields();
      const [start, end] = values.timeRange || [];

      // Client-side conflict check to avoid 400 from server
      const getId = (v) => (v && typeof v === 'object' ? (v._id || v.id) : v);
      const chosenRoomId = values.roomId || getId(editingSchedule?.roomId || editingSchedule?.room);
      if (!chosenRoomId) {
        message.error('Vui lòng chọn phòng chiếu');
        return;
      }
      const newStart = dayjs(start).toDate();
      const newEnd = dayjs(end).toDate();
      const editingId = editingSchedule?._id || editingSchedule?.id;
      const sameRoom = schedules.filter((s) => {
        const rid = getId(s.roomId || s.room);
        return rid === chosenRoomId && (s._id || s.id) !== editingId;
      });
      const overlap = sameRoom.find((s) => {
        const sStart = new Date(s.startTime);
        const sEnd = new Date(s.endTime);
        return newStart < sEnd && newEnd > sStart;
      });
      if (overlap) {
        message.error(
          `Khung giờ trùng với suất ${dayjs(overlap.startTime).format('DD/MM HH:mm')} - ${dayjs(overlap.endTime).format('HH:mm')} của phòng này. Vui lòng chọn khung khác.`
        );
        return;
      }

      const basePayload = {
        startTime: dayjs(start).valueOf(),
        endTime: dayjs(end).valueOf(),
        price: values.price,
        is3d: !!values.is3d,
        hasSubtitles: !!values.hasSubtitles,
        isDubbed: !!values.isDubbed
      };

      if (editingSchedule) {
        await updateSchedule(editingSchedule._id || editingSchedule.id, basePayload);
        message.success('Cập nhật lịch chiếu thành công');
      } else {
        const createPayload = {
          movieId: values.movieId,
          cinemaId: values.theaterId,
          roomId: values.roomId,
          startTime: dayjs(start).valueOf(),
          endTime: dayjs(end).valueOf(),
          priceTable: { standard: values.price, vip: values.price },
          is3d: !!values.is3d,
          hasSubtitles: !!values.hasSubtitles,
          isDubbed: !!values.isDubbed
        };
        await createSchedule(createPayload);
        message.success('Tạo lịch chiếu mới thành công');
      }

      setModalVisible(false);
      setEditingSchedule(null);
      loadSchedules(pagination.current, pagination.pageSize);
    } catch (err) {
      if (err?.errorFields) return;
      const msg = err?.response?.data?.message || 'Lưu lịch chiếu thất bại';
      message.error(msg);
    }
  };

  const findMovieName = (schedule) => {
    if (schedule.movie?.title) return schedule.movie.title;
    const id = schedule.movieId;
    const m = movies.find((x) => (x._id || x.id) === id);
    return m?.title || '—';
  };

  const findCinemaName = (schedule) => {
    // 1. Nếu backend đã populate theater hoặc cinema
    if (schedule.theater?.name) return schedule.theater.name;
    if (schedule.cinema?.name) return schedule.cinema.name;

    // 2. cinemaId/theaterId/theater có thể là object hoặc string
    const cinemaField = schedule.cinemaId || schedule.theaterId || schedule.theater;
    const cinemaId =
      cinemaField && typeof cinemaField === 'object'
        ? cinemaField._id || cinemaField.id
        : cinemaField;

    if (!cinemaId) return '—';

    // 3. Tra trong danh sách cinemas đã load
    const c = cinemas.find((x) => (x._id || x.id) === cinemaId);
    return c?.name || '—';
  };

  const findRoomName = (schedule) => {
    if (schedule.room?.name) return schedule.room.name;
    const roomField = schedule.roomId || schedule.room;
    const id =
      roomField && typeof roomField === 'object'
        ? roomField._id || roomField.id
        : roomField;
    const r = rooms.find((x) => (x._id || x.id) === id);
    return r?.name || '—';
  };

  const columns = [
    {
      title: 'Phim',
      dataIndex: 'movie',
      key: 'movie',
      render: (_, record) => findMovieName(record)
    },
    {
      title: 'Rạp',
      dataIndex: 'theater',
      key: 'theater',
      render: (_, record) => findCinemaName(record)
    },
    {
      title: 'Phòng',
      dataIndex: 'room',
      key: 'room',
      render: (_, record) => findRoomName(record)
    },
    {
      title: 'Thời gian',
      dataIndex: 'startTime',
      key: 'time',
      render: (_, record) => {
        const start = record.startTime ? dayjs(record.startTime).format('DD/MM/YYYY HH:mm') : '—';
        const end = record.endTime ? dayjs(record.endTime).format('HH:mm') : '—';
        return `${start} - ${end}`;
      }
    },
    {
      title: 'Giá vé',
      dataIndex: 'price',
      key: 'price',
      render: (_, record) => {
        const price =
          typeof record.price === 'number'
            ? record.price
            : typeof record.priceTable?.standard === 'number'
            ? record.priceTable.standard
            : null;
        return typeof price === 'number' ? price.toLocaleString('vi-VN') + ' đ' : '—';
      }
    },
    {
      title: 'Định dạng',
      dataIndex: 'format',
      key: 'format',
      render: (_, record) => (
        <Space size={4}>
          <Tag color={record.is3d ? 'geekblue' : 'default'}>{record.is3d ? '3D' : '2D'}</Tag>
          {record.hasSubtitles && <Tag color="green">Phụ đề</Tag>}
          {record.isDubbed && <Tag color="orange">Lồng tiếng</Tag>}
        </Space>
      )
    },
    {
      title: 'Thao tác',
      key: 'actions',
      width: 180,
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
        <h2 className="text-lg font-semibold text-slate-50">Quản lý lịch chiếu</h2>
        <Button type="primary" onClick={openCreateModal}>
          Thêm lịch chiếu
        </Button>
      </div>

      <div className="flex gap-4 mb-4 flex-wrap">
        <Select
          allowClear
          className="min-w-[200px]"
          placeholder="Lọc theo phim"
          value={filters.movieId || undefined}
          onChange={(value) => handleFilterChange({ movieId: value || null })}
        >
          {movies.map((m) => (
            <Option key={m._id || m.id} value={m._id || m.id}>
              {m.title}
            </Option>
          ))}
        </Select>

        <Select
          allowClear
          className="min-w-[200px]"
          placeholder="Lọc theo rạp"
          value={filters.theaterId || undefined}
          onChange={(value) => {
            handleFilterChange({ theaterId: value || null });
          }}
        >
          {cinemas.map((c) => (
            <Option key={c._id || c.id} value={c._id || c.id}>
              {c.name}
            </Option>
          ))}
        </Select>

        <DatePicker
          placeholder="Chọn ngày"
          value={filters.date ? dayjs(filters.date) : null}
          onChange={(value) =>
            handleFilterChange({ date: value ? value.format('YYYY-MM-DD') : null })
          }
        />
      </div>

      <Table
        rowKey={(record) => record._id || record.id}
        loading={loading}
        columns={columns}
        dataSource={schedules}
        pagination={pagination}
        onChange={handleTableChange}
      />

      <Modal
        title={editingSchedule ? 'Cập nhật lịch chiếu' : 'Thêm lịch chiếu mới'}
        open={modalVisible}
        onCancel={() => {
          setModalVisible(false);
          setEditingSchedule(null);
        }}
        onOk={handleSubmit}
        okText="Lưu"
        cancelText="Huỷ"
        destroyOnClose
      >
        <Form layout="vertical" form={form}>
          <Form.Item
            label="Phim"
            name="movieId"
            rules={[{ required: true, message: 'Vui lòng chọn phim' }]}
          >
            <Select placeholder="Chọn phim">
              {movies.map((m) => (
                <Option key={m._id || m.id} value={m._id || m.id}>
                  {m.title}
                </Option>
              ))}
            </Select>
          </Form.Item>

          <Form.Item
            label="Rạp"
            name="theaterId"
            rules={[{ required: true, message: 'Vui lòng chọn rạp' }]}
          >
            <Select
              placeholder="Chọn rạp"
              onChange={(value) => {
                form.setFieldsValue({ roomId: undefined });
              }}
            >
              {cinemas.map((c) => (
                <Option key={c._id || c.id} value={c._id || c.id}>
                  {c.name}
                </Option>
              ))}
            </Select>
          </Form.Item>

          <Form.Item
            label="Phòng chiếu"
            name="roomId"
            rules={[{ required: true, message: 'Vui lòng chọn phòng chiếu' }]}
          >
            <Select placeholder="Chọn phòng chiếu">
              {rooms
                .filter((r) => {
                  const cf = r.cinemaId || r.theaterId || r.theater;
                  const cid =
                    cf && typeof cf === 'object' ? cf._id || cf.id : cf;
                  return !selectedTheaterId || cid === selectedTheaterId;
                })
                .map((r) => (
                  <Option key={r._id || r.id} value={r._id || r.id}>
                    {r.name}
                  </Option>
                ))}
            </Select>
          </Form.Item>

          <Form.Item
            label="Thời gian chiếu"
            name="timeRange"
            rules={[{ required: true, message: 'Vui lòng chọn thời gian chiếu' }]}
          >
            <RangePicker
              showTime
              format="DD/MM/YYYY HH:mm"
              className="w-full"
            />
          </Form.Item>


          <Form.Item
            label="Giá vé"
            name="price"
            rules={[{ required: true, message: 'Vui lòng nhập giá vé' }]}
          >
            <InputNumber min={0} className="w-full" placeholder="Giá vé" />
          </Form.Item>

          <div className="flex gap-4">
            <Form.Item label="3D" name="is3d" valuePropName="checked">
              <Switch />
            </Form.Item>
            <Form.Item label="Phụ đề" name="hasSubtitles" valuePropName="checked">
              <Switch />
            </Form.Item>
            <Form.Item label="Lồng tiếng" name="isDubbed" valuePropName="checked">
              <Switch />
            </Form.Item>
          </div>
        </Form>
      </Modal>
    </div>
  );
}

export default AdminSchedulesPage;
