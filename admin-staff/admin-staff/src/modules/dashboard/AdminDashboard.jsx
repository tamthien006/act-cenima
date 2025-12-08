import React, { useEffect, useState } from 'react';
import { Card, Statistic, Radio, DatePicker, Space, message, Typography, Tag } from 'antd';
import dayjs from 'dayjs';
import { fetchOverviewStats } from '../../services/statsApi.js';

function AdminDashboard() {
  const [loading, setLoading] = useState(false);
  const [rangeType, setRangeType] = useState('today'); // 'today' | 'last7' | 'last30' | 'custom'
  const [customRange, setCustomRange] = useState(null);
  const [stats, setStats] = useState({
    totalRevenue: 0,
    ticketsSold: 0,
    comboRevenue: 0,
    ordersCount: 0
  });

  const loadStats = async (type = rangeType, overrideRange = null) => {
    try {
      setLoading(true);
      let params = {};

      // Dùng range override nếu truyền vào (cho custom)
      const range = overrideRange || customRange;

      if (type === 'today') {
        const today = dayjs().format('YYYY-MM-DD');
        params = { from: today, to: today };
      } else if (type === 'last7') {
        const to = dayjs();
        const from = to.subtract(6, 'day'); // tính cả hôm nay => 7 ngày
        params = {
          from: from.format('YYYY-MM-DD'),
          to: to.format('YYYY-MM-DD')
        };
      } else if (type === 'last30') {
        const to = dayjs();
        const from = to.subtract(29, 'day'); // 30 ngày gần đây
        params = {
          from: from.format('YYYY-MM-DD'),
          to: to.format('YYYY-MM-DD')
        };
      } else if (type === 'custom' && range && range.length === 2) {
        params = {
          from: range[0].format('YYYY-MM-DD'),
          to: range[1].format('YYYY-MM-DD')
        };
      }

      const body = await fetchOverviewStats(params);
      const data = body.data || {};
      setStats({
        totalRevenue: data.totalRevenue || 0,
        ticketsSold: data.ticketsSold || 0,
        comboRevenue: data.comboRevenue || 0,
        ordersCount: data.ordersCount || 0
      });
    } catch (err) {
      const msg = err?.response?.data?.message || 'Không tải được thống kê';
      message.error(msg);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStats('today');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleRangeChange = (e) => {
    const value = e.target.value;
    setRangeType(value);
    if (value !== 'custom') {
      setCustomRange(null);
      loadStats(value);
    }
  };

  const handleCustomChange = (values) => {
    setCustomRange(values);
    setRangeType('custom');
    if (values && values.length === 2) {
      loadStats('custom', values);
    }
  };

  const renderRangeLabel = () => {
    let from;
    let to;

    if (rangeType === 'today') {
      from = to = dayjs();
    } else if (rangeType === 'last7') {
      to = dayjs();
      from = to.subtract(6, 'day');
    } else if (rangeType === 'last30') {
      to = dayjs();
      from = to.subtract(29, 'day');
    } else if (rangeType === 'custom' && customRange && customRange.length === 2) {
      from = customRange[0];
      to = customRange[1];
    }

    if (!from || !to) return null;

    return (
      <Tag color="volcano">
        {from.format('DD/MM/YYYY')} - {to.format('DD/MM/YYYY')}
      </Tag>
    );
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center flex-wrap gap-2">
        <div>
          <Typography.Title level={4} className="!mb-0 text-red-300">
            Dashboard doanh thu rạp phim
          </Typography.Title>
          <Typography.Text className="!text-slate-200/80">
            Tổng quan hiệu suất bán vé & combo
          </Typography.Text>
        </div>
        <Space size="small" wrap>
          <Radio.Group value={rangeType} onChange={handleRangeChange} size="small">
            <Radio.Button value="today">Hôm nay</Radio.Button>
            <Radio.Button value="last7">7 ngày</Radio.Button>
            <Radio.Button value="last30">30 ngày</Radio.Button>
            <Radio.Button value="custom">Tùy chọn</Radio.Button>
          </Radio.Group>
          <DatePicker.RangePicker
            size="small"
            value={customRange}
            onChange={handleCustomChange}
            format="DD/MM/YYYY"
            disabled={rangeType !== 'custom'}
          />
          {renderRangeLabel()}
        </Space>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card
          loading={loading}
          className="bg-gradient-to-br from-red-600 to-red-500"
          bordered={false}
          bodyStyle={{ color: '#fee2e2' }}
        >
          <Statistic
            title={<span className="text-red-50/90">Doanh thu</span>}
            value={stats.totalRevenue}
            precision={0}
            valueStyle={{ color: '#fff' }}
            suffix="đ"
            formatter={(value) => Number(value).toLocaleString('vi-VN')}
          />
        </Card>
        <Card
          loading={loading}
          className="bg-slate-900/90 text-slate-50"
          bordered={false}
        >
          <Statistic
            title={<span className="text-slate-100/90">Vé bán</span>}
            value={stats.ticketsSold}
            valueStyle={{ color: '#38bdf8' }}
          />
        </Card>
        <Card
          loading={loading}
          className="bg-slate-900/90 text-slate-50"
          bordered={false}
        >
          <Statistic
            title={<span className="text-slate-100/90">Doanh thu combo</span>}
            value={stats.comboRevenue}
            suffix="đ"
            formatter={(value) => Number(value).toLocaleString('vi-VN')}
            valueStyle={{ color: '#fbbf24' }}
          />
        </Card>
        <Card
          loading={loading}
          className="bg-slate-900/90 text-slate-50"
          bordered={false}
        >
          <Statistic
            title={<span className="text-slate-100/90">Đơn hàng</span>}
            value={stats.ordersCount}
            valueStyle={{ color: '#c4b5fd' }}
          />
        </Card>
      </div>
    </div>
  );
}

export default AdminDashboard;
