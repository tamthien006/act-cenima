import React, { useEffect, useMemo, useState } from 'react';
import { Card, Row, Col, Select, Button, Tag, message, Divider, InputNumber, Modal, Space } from 'antd';
import dayjs from 'dayjs';
import { fetchSchedules, fetchScheduleSeats } from '../../services/scheduleApi.js';
import { fetchMovies } from '../../services/movieApi.js';
import { useAuth } from '../../modules/auth/AuthContext.jsx';
import { fetchCombos } from '../../services/comboApi.js';
import { cancelTicket } from '../../services/ticketApi.js';
import http from '../../services/http.js';

const StaffPOS = () => {
  const { user } = useAuth();
  const [schedules, setSchedules] = useState([]);
  const [movies, setMovies] = useState([]);
  const [movieId, setMovieId] = useState(undefined);
  const [selectedSchedule, setSelectedSchedule] = useState(null);
  const [seatMap, setSeatMap] = useState([]);
  const [selectedSeats, setSelectedSeats] = useState([]);
  const [basePrice, setBasePrice] = useState(0);
  const [combos, setCombos] = useState([]);
  const [cartCombos, setCartCombos] = useState([]);
  const [loading, setLoading] = useState(false);

  const loadData = async () => {
    try {
      setLoading(true);
      const [sch, comboRes, mv] = await Promise.all([
        fetchSchedules({ page: 1, limit: 1000, movieId }),
        fetchCombos({ isActive: true }),
        fetchMovies({ page: 1, limit: 1000, isActive: true })
      ]);
      const list = Array.isArray(sch?.data) ? sch.data : (Array.isArray(sch) ? sch : []);
      setSchedules(list);
      const movieList = Array.isArray(mv?.data) ? mv.data : (Array.isArray(mv) ? mv : []);
      setMovies(movieList);
      setCombos(comboRes?.data || comboRes || []);
    } catch (err) {
      message.error(err?.response?.data?.message || 'Không tải được dữ liệu POS');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [movieId]);

  const seatStatus = useMemo(() => {
    const map = new Map();
    (seatMap || []).forEach((s) => map.set(s.code, s.status));
    return map;
  }, [seatMap]);

  const movieMap = useMemo(() => {
    const map = new Map();
    (movies || []).forEach(m => map.set(String(m._id || m.id), m.title || m.name));
    return map;
  }, [movies]);

  const scheduleOptions = useMemo(() => (schedules || []).map(s => {
    const movieTitle = s.movie?.title || s.movieTitle || movieMap.get(String(s.movieId)) || 'Phim';
    const roomLabel = s.room?.name || `P.${String(s.roomId).slice(-4)}`;
    const dt = dayjs(s.startTime).format('DD/MM/YYYY HH:mm');
    return {
      label: `${movieTitle} | ${dt} - ${roomLabel}`,
      value: String(s._id)
    };
  }), [schedules]);

  const loadSeats = async (scheduleId) => {
    try {
      const res = await fetchScheduleSeats(scheduleId);
      const seats = res?.data?.seats || [];
      const priceFromApi = res?.data?.price || res?.price || 0;
      setBasePrice(priceFromApi || 0);
      setSeatMap(seats);
    } catch (err) {
      message.error(err?.response?.data?.message || 'Không tải được sơ đồ ghế');
    }
  };

  const toggleSeat = (seat) => {
    if (seat.status === 'booked') return;
    const exists = selectedSeats.find(s => s.code === seat.code);
    if (exists) {
      setSelectedSeats(prev => prev.filter(s => s.code !== seat.code));
    } else {
      const price = seat.price != null ? seat.price : basePrice;
      setSelectedSeats(prev => [...prev, { ...seat, price }]);
    }
  };

  const addCombo = (combo) => {
    const idx = cartCombos.findIndex(c => c._id === combo._id);
    if (idx >= 0) {
      const next = [...cartCombos];
      next[idx].quantity += 1;
      setCartCombos(next);
    } else {
      setCartCombos(prev => [...prev, { _id: combo._id, name: combo.name, price: combo.price, quantity: 1 }]);
    }
  };

  const updateComboQty = (id, qty) => {
    setCartCombos(prev => prev.map(c => c._id === id ? { ...c, quantity: qty } : c));
  };

  const removeCombo = (id) => setCartCombos(prev => prev.filter(c => c._id !== id));

  const totalSeat = selectedSeats.reduce((sum, s) => sum + (s.price != null ? s.price : basePrice), 0);
  const totalCombo = cartCombos.reduce((sum, c) => sum + c.price * c.quantity, 0);
  const total = totalSeat + totalCombo;

  const book = async () => {
    if (!selectedSchedule) return message.warning('Vui lòng chọn lịch chiếu');
    if (selectedSeats.length === 0) return message.warning('Vui lòng chọn ghế');
    try {
      setLoading(true);
      // Map seats to minimal payload; backend suy ra price theo priceTable nếu không có
      const payload = {
        scheduleId: selectedSchedule,
        seatNumbers: selectedSeats.map(s => s.code),
        payment: { method: 'cash' },
        combos: cartCombos.map(c => ({ comboId: c._id || c.id, name: c.name, price: c.price, quantity: c.quantity }))
      };
      const res = await http.post('/tickets', payload);
      message.success('Đặt vé thành công');
      // refresh seat map
      await loadSeats(selectedSchedule);
      setSelectedSeats([]);
      setCartCombos([]);
    } catch (err) {
      const msg = err?.response?.data?.message || 'Đặt vé thất bại';
      if (err?.response?.data?.conflicts) {
        Modal.error({ title: 'Ghế đã bị giữ/đặt', content: err.response.data.conflicts.join(', ') });
      } else {
        message.error(msg);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-4 space-y-4">
      <Row gutter={[16,16]}>
        <Col span={16}>
          <Card title="Chọn lịch chiếu" loading={loading}>
            <div className="mb-3 flex gap-2">
              <Select
                allowClear
                placeholder="Lọc theo phim"
                value={movieId}
                onChange={(v)=>setMovieId(v)}
                className="w-1/2"
                options={(movies||[]).map(m=>({ label: m.title || m.name, value: String(m._id || m.id) }))}
                showSearch
                filterOption={(input,opt)=> (opt?.label ?? '').toLowerCase().includes(input.toLowerCase())}
              />
            </div>
            <Select
              showSearch
              options={scheduleOptions}
              value={selectedSchedule}
              onChange={(val) => { setSelectedSchedule(val); loadSeats(val); }}
              className="w-full"
              placeholder="Chọn lịch chiếu"
              filterOption={(input, option) => (option?.label ?? '').toLowerCase().includes(input.toLowerCase())}
            />
            <Divider />
            <div className="grid grid-cols-10 gap-2">
              {seatMap.map(seat => (
                <Button
                  key={seat.code}
                  type={selectedSeats.find(s => s.code === seat.code) ? 'primary' : 'default'}
                  danger={seat.status === 'booked'}
                  onClick={() => toggleSeat(seat)}
                  disabled={seat.status === 'booked'}
                  size="small"
                >{seat.code}</Button>
              ))}
            </div>
          </Card>
        </Col>
        <Col span={8}>
          <Card title="Combo bắp nước">
            <Space direction="vertical" className="w-full">
              {(combos?.data || combos || []).map(c => (
                <div key={c._id} className="flex justify-between items-center">
                  <div>
                    <div className="font-medium">{c.name}</div>
                    <div className="text-xs text-gray-500">{c.price?.toLocaleString()} đ</div>
                  </div>
                  <Button onClick={() => addCombo(c)} size="small">Thêm</Button>
                </div>
              ))}
            </Space>
          </Card>
          <Card title="Giỏ hàng" className="mt-4">
            <div className="space-y-2">
              {selectedSeats.length > 0 && (
                <div>
                  <div className="font-medium mb-1">Ghế</div>
                  <div className="flex flex-wrap gap-2">
                    {selectedSeats.map(s => <Tag key={s.code}>{s.code}</Tag>)}
                  </div>
                  <div className="flex justify-between mt-1 text-sm">
                    <div>Giá vé: { (basePrice || selectedSeats[0]?.price || 0).toLocaleString() } đ/vé</div>
                    <div>Số vé: {selectedSeats.length}</div>
                  </div>
                  <div className="text-right">Tạm tính ghế: {totalSeat.toLocaleString()} đ</div>
                </div>
              )}
              {cartCombos.map(c => (
                <div key={c._id} className="flex items-center justify-between gap-2">
                  <div className="flex-1">{c.name}</div>
                  <InputNumber min={1} value={c.quantity} onChange={(v)=>updateComboQty(c._id, v)} />
                  <div>{(c.price * c.quantity).toLocaleString()} đ</div>
                  <Button size="small" onClick={()=>removeCombo(c._id)}>Xóa</Button>
                </div>
              ))}
              {cartCombos.length > 0 && (
                <div className="text-right">Tạm tính combo: {totalCombo.toLocaleString()} đ</div>
              )}
              <Divider className="my-2" />
              <div className="text-right font-semibold">Tổng: {total.toLocaleString()} đ</div>
              <Button type="primary" block onClick={book} loading={loading}>Đặt vé</Button>
            </div>
          </Card>
        </Col>
      </Row>
    </div>
  );
};

export default StaffPOS;
