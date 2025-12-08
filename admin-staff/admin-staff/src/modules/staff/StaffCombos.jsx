import React, { useEffect, useState } from 'react';
import { Card, List, Button, Tag, message } from 'antd';
import { fetchCombos } from '../../services/comboApi.js';

const StaffCombos = ({ onAdd }) => {
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState([]);

  const load = async () => {
    try {
      setLoading(true);
      const res = await fetchCombos({ isActive: true });
      setData(res?.data || res || []);
    } catch (err) {
      message.error(err?.response?.data?.message || 'Không tải được combos');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  return (
    <Card title="Combo bắp nước" loading={loading}>
      <List
        dataSource={data}
        renderItem={(item) => (
          <List.Item
            actions={[<Button key="add" onClick={() => onAdd && onAdd(item)}>Thêm</Button>]}
          >
            <List.Item.Meta
              title={<span>{item.name} <Tag>{(item.price||0).toLocaleString()} đ</Tag></span>}
              description={item.shortDescription || item.description}
            />
          </List.Item>
        )}
      />
    </Card>
  );
};

export default StaffCombos;
