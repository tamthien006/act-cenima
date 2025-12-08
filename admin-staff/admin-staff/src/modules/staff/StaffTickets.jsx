import React, { useEffect, useMemo, useState } from 'react';
import { Card, Table, Tag, Space, Button, DatePicker, Select, Modal, message } from 'antd';
import dayjs from 'dayjs';
import { fetchTickets, cancelTicket, changeTicketSeats, markTicketPaid } from '../../services/ticketApi.js';
import { fetchSchedules } from '../../services/scheduleApi.js';

const { RangePicker } = DatePicker;

const StaffTickets = () => {
  const [loading, setLoading] = useState(false);
  const [tickets, setTickets] = useState([]);
  const [range, setRange] = useState([dayjs().startOf('day'), dayjs().endOf('day')]);
  const [status, setStatus] = useState('all');
  const [scheduleId, setScheduleId] = useState();
  const [schedules, setSchedules] = useState([]);

  const loadSchedules = async () => {
    try {
      const today = dayjs().format('YYYY-MM-DD');
      const res = await fetchSchedules({ date: today });
      const data = res?.data || res?.schedules || res || [];
      setSchedules(Array.isArray(data) ? data : []);
    } catch (e) {/* ignore */}
  };


  const onMarkPaid = async (record) => {
    try {
      await markTicketPaid(record._id || record.id, 'cash');
      message.success('Đã cập nhật thanh toán');
      loadTickets();
    } catch (err) {
      message.error(err?.response?.data?.message || 'Cập nhật thanh toán thất bại');
    }
  };

  const loadTickets = async () => {
    try {
      setLoading(true);
      const params = {};
      if (status !== 'all') params.status = status;
      if (range?.[0]) params.fromDate = range[0].format('YYYY-MM-DD');
      if (range?.[1]) params.toDate = range[1].format('YYYY-MM-DD');
      if (scheduleId) params.scheduleId = scheduleId;
      const res = await fetchTickets(params);
      const list = res?.data || res?.tickets || [];
      setTickets(list);
    } catch (err) {
      message.error(err?.response?.data?.message || 'Không tải được danh sách vé');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadSchedules(); }, []);
  useEffect(() => { loadTickets(); }, [status, scheduleId, range?.[0], range?.[1]]);

  const columns = useMemo(() => ([
    { title: 'Mã vé', dataIndex: 'qrCode', key: 'qrCode' },
    { title: 'Phim', dataIndex: ['movie','title'], key: 'movie', render: (_,r)=> r.movie?.title || r.movieTitle || '-' },
    { title: 'Giờ chiếu', dataIndex: ['scheduleId','startTime'], key: 'startTime', render: (v,r)=> (r.scheduleId?.startTime || r.showTime) ? dayjs(r.scheduleId?.startTime || r.showTime).format('HH:mm DD/MM') : '-' },
    { title: 'Ghế', dataIndex: 'seats', key: 'seats', render: (seats)=> (seats||[]).map(s=> <Tag key={s.code}>{s.code}</Tag>) },
    { title: 'Combo', dataIndex: 'combos', key: 'combos', render: (list)=> {
        const combos = Array.isArray(list) ? list : [];
        if (combos.length === 0) return '-';
        const subtotal = combos.reduce((sum, c)=> sum + (c.price||0) * (c.quantity||c.qty||0), 0);
        return (
          <div>
            <div className="flex flex-wrap gap-1">
              {combos.map((c,idx)=> <Tag key={idx}>{(c.name||'Combo')} x {(c.quantity||c.qty||0)}</Tag>)}
            </div>
            <div className="text-xs text-gray-500">Tạm tính: {subtotal.toLocaleString()} đ</div>
          </div>
        );
      }
    },
    { title: 'Tổng', dataIndex: 'totalAmount', key: 'totalAmount', render: (v)=> (v||0).toLocaleString() + ' đ' },
    { title: 'Trạng thái', dataIndex: 'status', key: 'status', render: (s)=> <Tag color={s==='confirmed'?'green': s==='cancelled'?'red':'blue'}>{s}</Tag> },
    {
      title: 'Thao tác', key: 'actions', render: (_, record) => (
        <Space>
          <Button size="small" danger disabled={record.status==='cancelled'} onClick={() => onCancel(record)}>Hủy</Button>
          <Button size="small" onClick={() => onChangeSeats(record)} disabled={record.status==='cancelled'}>Đổi ghế</Button>
          {record.paymentStatus !== 'completed' && (
            <Button size="small" type="primary" onClick={() => onMarkPaid(record)}>Đã thanh toán</Button>
          )}
        </Space>
      )
    }
  ]), []);

  const onCancel = (record) => {
    Modal.confirm({
      title: 'Hủy vé',
      content: `Bạn muốn hủy vé ${record.qrCode}?`,
      okText: 'Hủy vé', okType: 'danger',
      async onOk() {
        try {
          await cancelTicket(record._id || record.id);
          message.success('Đã hủy vé');
          loadTickets();
        } catch (err) {
          message.error(err?.response?.data?.message || 'Hủy vé thất bại');
        }
      }
    });
  };

  const onChangeSeats = (record) => {
    let inputEl;
    Modal.confirm({
      title: 'Đổi ghế',
      content: (
        <div>
          Nhập danh sách ghế mới (ví dụ: A1,A2):
          <input ref={(el)=>inputEl=el} className="border p-1 w-full mt-2" />
        </div>
      ),
      async onOk() {
        try {
          const val = inputEl?.value || '';
          const seats = val.split(',').map(s=>s.trim()).filter(Boolean);
          await changeTicketSeats(record._id || record.id, seats);
          message.success('Đổi ghế thành công');
          loadTickets();
        } catch (err) {
          message.error(err?.response?.data?.message || 'Đổi ghế thất bại');
        }
      }
    });
  };

  return (
    <div className="p-4 space-y-3">
      <Card>
        <Space wrap>
          <span>Khoảng ngày:</span>
          <RangePicker value={range} onChange={setRange} format="YYYY-MM-DD" />
          <Select
            value={status}
            onChange={setStatus}
            options={[{value:'all',label:'Tất cả'},{value:'pending',label:'Chờ'},{value:'confirmed',label:'Xác nhận'},{value:'cancelled',label:'Đã hủy'}]}
            style={{ minWidth: 160 }}
          />
          <Select
            allowClear
            placeholder="Lọc theo lịch chiếu"
            value={scheduleId}
            onChange={setScheduleId}
            style={{ minWidth: 260 }}
            options={(schedules||[]).map(s=>({ value: String(s._id||s.id), label: dayjs(s.startTime).format('HH:mm DD/MM') }))}
          />
          <Button onClick={loadTickets}>Tải lại</Button>
        </Space>
      </Card>

      <Card>
        <Table rowKey={r=>r._id||r.id} columns={columns} dataSource={tickets} loading={loading} pagination={{ pageSize: 10 }} />
      </Card>

    </div>
  );
};

export default StaffTickets;
