import React, { useEffect, useMemo, useState } from 'react';
import { Card, Statistic, DatePicker, Row, Col, Table, Tag, message, Select, Space, Switch } from 'antd';
import dayjs from 'dayjs';
import { fetchStaffStats, fetchStaffSchedules, fetchStaffTrends } from '../../services/staffApi.js';
import { useAuth } from '../../modules/auth/AuthContext.jsx';

const { RangePicker } = DatePicker;

const StaffDashboard = () => {
  const { user } = useAuth();
  const [loadingStats, setLoadingStats] = useState(false);
  const [loadingSchedules, setLoadingSchedules] = useState(false);
  const [loadingTrends, setLoadingTrends] = useState(false);
  const [stats, setStats] = useState({ totalRevenue: 0, ticketsSold: 0, comboRevenue: 0, ordersCount: 0 });
  const [schedules, setSchedules] = useState([]);
  const [trends, setTrends] = useState([]);
  const [range, setRange] = useState([dayjs().startOf('month'), dayjs()] );
  const [scheduleDate, setScheduleDate] = useState(dayjs());
  const [viewAllSchedules, setViewAllSchedules] = useState(true);
  const [showStatus, setShowStatus] = useState('all');

  const loadStats = async () => {
    try {
      setLoadingStats(true);
      const from = range?.[0]?.format('YYYY-MM-DD');
      const to = range?.[1]?.format('YYYY-MM-DD');
      const cinemaId = user?.cinemaId;
      const data = await fetchStaffStats({ from, to, cinemaId });
      setStats({
        totalRevenue: data.totalRevenue || 0,
        ticketsSold: data.ticketsSold || 0,
        comboRevenue: data.comboRevenue || 0,
        ordersCount: data.ordersCount || 0
      });
    } catch (err) {
      message.error(err?.response?.data?.message || 'Không tải được thống kê');
    } finally {
      setLoadingStats(false);
    }
  };

  const loadSchedules = async () => {
    try {
      setLoadingSchedules(true);
      const params = {
        showStatus,
        cinemaId: user?.cinemaId,
        limit: 1000,
      };
      if (!viewAllSchedules && scheduleDate) {
        params.date = scheduleDate.format('YYYY-MM-DD');
      }
      const data = await fetchStaffSchedules(params);
      setSchedules(Array.isArray(data) ? data : (data?.data || []));
    } catch (err) {
      message.error(err?.response?.data?.message || 'Không tải được lịch hôm nay');
    } finally {
      setLoadingSchedules(false);
    }
  };

  useEffect(() => {
    loadStats();
  }, [range?.[0], range?.[1]]);

  useEffect(() => {
    loadSchedules();
  }, [scheduleDate, showStatus, viewAllSchedules]);

  const loadTrends = async () => {
    try {
      setLoadingTrends(true);
      const from = range?.[0]?.format('YYYY-MM-DD');
      const to = range?.[1]?.format('YYYY-MM-DD');
      const cinemaId = user?.cinemaId;
      const data = await fetchStaffTrends({ from, to, cinemaId });
      setTrends(Array.isArray(data) ? data : []);
    } catch (err) {
      message.error(err?.response?.data?.message || 'Không tải được xu hướng');
    } finally {
      setLoadingTrends(false);
    }
  };

  useEffect(() => {
    loadTrends();
  }, [range?.[0], range?.[1]]);

  const columns = useMemo(() => ([
    { title: 'Bắt đầu', dataIndex: 'startTime', key: 'startTime', render: (v) => dayjs(v).format('HH:mm') },
    { title: 'Kết thúc', dataIndex: 'endTime', key: 'endTime', render: (v) => dayjs(v).format('HH:mm') },
    { title: 'Phim', dataIndex: 'movieTitle', key: 'movieTitle' },
    { title: 'Phòng', dataIndex: 'roomName', key: 'roomName' },
    { title: 'Ghế trống', dataIndex: 'available', key: 'available', render: (v) => <Tag color={v > 0 ? 'green' : 'red'}>{v}</Tag> },
    { title: 'Đã đặt', dataIndex: 'booked', key: 'booked' },
    { title: 'Sức chứa', dataIndex: 'capacity', key: 'capacity' }
  ]), []);

  const trendCols = useMemo(() => ([
    { title: 'Ngày', dataIndex: 'date', key: 'date' },
    { title: 'Doanh thu', dataIndex: 'revenue', key: 'revenue' },
    { title: 'Vé bán', dataIndex: 'tickets', key: 'tickets' },
    { title: 'Đơn hàng', dataIndex: 'orders', key: 'orders' }
  ]), []);

  return (
    <div className="p-4 space-y-4">
      <div className="flex justify-between items-center">
        <h2 className="text-lg font-semibold">Staff Dashboard</h2>
        <RangePicker
          value={range}
          onChange={(val) => setRange(val)}
          allowClear={false}
          format="YYYY-MM-DD"
        />
      </div>

      <Row gutter={[16, 16]}>
        <Col xs={24} sm={12} md={6}>
          <Card loading={loadingStats}>
            <Statistic title="Doanh thu" value={stats.totalRevenue} precision={0} suffix="đ" />
          </Card>
        </Col>
        <Col xs={24} sm={12} md={6}>
          <Card loading={loadingStats}>
            <Statistic title="Vé bán" value={stats.ticketsSold} />
          </Card>
        </Col>
        <Col xs={24} sm={12} md={6}>
          <Card loading={loadingStats}>
            <Statistic title="Doanh thu combo" value={stats.comboRevenue} precision={0} suffix="đ" />
          </Card>
        </Col>
        <Col xs={24} sm={12} md={6}>
          <Card loading={loadingStats}>
            <Statistic title="Đơn hàng" value={stats.ordersCount} />
          </Card>
        </Col>
      </Row>

      <Card title="Lịch chiếu" loading={loadingSchedules}>
        <Space className="mb-3" wrap>
          <Switch checkedChildren="Tất cả" unCheckedChildren="Theo ngày" checked={viewAllSchedules} onChange={setViewAllSchedules} />
          <DatePicker disabled={viewAllSchedules} value={scheduleDate} onChange={(v) => setScheduleDate(v || dayjs())} format="YYYY-MM-DD" />
          <Select value={showStatus} onChange={setShowStatus} style={{ width: 200 }}
            options={[
              { value: 'all', label: 'Tất cả' },
              { value: 'showing', label: 'Đang chiếu' },
              { value: 'upcoming', label: 'Sắp chiếu' },
              { value: 'ended', label: 'Đã kết thúc' }
            ]}
          />
        </Space>
        <Table
          rowKey={(r) => r._id}
          columns={columns}
          dataSource={schedules}
          pagination={{ pageSize: 10 }}
        />
      </Card>

      <Card title="Xu hướng (theo ngày)" loading={loadingTrends}>
        <Table
          rowKey={(r) => r.date}
          columns={trendCols}
          dataSource={trends}
          pagination={{ pageSize: 10 }}
        />
      </Card>
    </div>
  );
};

export default StaffDashboard;
