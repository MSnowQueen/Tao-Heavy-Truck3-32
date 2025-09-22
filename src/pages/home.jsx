// @ts-ignore;
import React, { useState, useEffect } from 'react';
// @ts-ignore;
import { Search, Filter, MapPin, Calendar, Gauge } from 'lucide-react';
// @ts-ignore;
import { useToast } from '@/components/ui';

import { TabBar } from '@/components/TabBar';
import { VehicleCard } from '@/components/VehicleCard';
export default function Home(props) {
  const {
    $w
  } = props;
  const [vehicles, setVehicles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterCity, setFilterCity] = useState('');
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const {
    toast
  } = useToast();
  useEffect(() => {
    loadVehicles();
  }, []);
  const loadVehicles = async (loadMore = false) => {
    try {
      if (loadMore) {
        setLoadingMore(true);
      } else {
        setLoading(true);
      }
      const result = await $w.cloud.callDataSource({
        dataSourceName: 'vehicle',
        methodName: 'wedaGetRecordsV2',
        params: {
          filter: {
            where: {}
          },
          select: {
            $master: true
          },
          orderBy: [{
            publish_time: 'desc'
          }],
          pageSize: 10,
          pageNumber: loadMore ? page : 1,
          getCount: true
        }
      });
      const vehicleData = result.records.map(vehicle => ({
        id: vehicle._id,
        title: vehicle.brand_model,
        location: vehicle.city,
        year: vehicle.registration_year,
        mileage: vehicle.mileage,
        price: vehicle.price,
        images: vehicle.images || [],
        seller_id: vehicle.seller_id,
        publish_time: vehicle.publish_time
      }));
      if (loadMore) {
        setVehicles(prev => [...prev, ...vehicleData]);
        setHasMore(vehicleData.length === 10);
        setPage(prev => prev + 1);
      } else {
        setVehicles(vehicleData);
        setHasMore(vehicleData.length === 10);
        setPage(2);
      }
    } catch (error) {
      toast({
        title: '加载失败',
        description: '获取车辆列表失败',
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  };
  const handleTabChange = tab => {
    $w.utils.navigateTo({
      pageId: tab,
      params: {}
    });
  };
  const handleVehicleClick = vehicleId => {
    $w.utils.navigateTo({
      pageId: 'detail',
      params: {
        id: vehicleId
      }
    });
  };
  const handleScroll = e => {
    const {
      scrollTop,
      scrollHeight,
      clientHeight
    } = e.target;
    if (scrollHeight - scrollTop - clientHeight < 100 && hasMore && !loadingMore) {
      loadVehicles(true);
    }
  };
  if (loading) {
    return <div className="min-h-screen bg-gray-50 flex items-center justify-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          </div>;
  }
  return <div className="min-h-screen bg-gray-50 pb-16">
          {/* 搜索栏 */}
          <div className="bg-white shadow-sm sticky top-0 z-10">
            <div className="p-4">
              <div className="flex space-x-2">
                <div className="flex-1 relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
                  <input type="text" placeholder="搜索品牌、型号..." value={searchTerm} onChange={e => setSearchTerm(e.target.value)} className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" />
                </div>
                <button className="p-2 border border-gray-300 rounded-lg">
                  <Filter size={20} className="text-gray-600" />
                </button>
              </div>
            </div>
          </div>

          {/* 车辆列表 */}
          <div className="p-4 space-y-4" onScroll={handleScroll}>
            {vehicles.length === 0 ? <div className="text-center py-8">
                <p className="text-gray-500">暂无车辆信息</p>
              </div> : vehicles.map(vehicle => <VehicleCard key={vehicle.id} vehicle={vehicle} onClick={() => handleVehicleClick(vehicle.id)} />)}
            {loadingMore && <div className="text-center py-4">
                <div className="inline-block animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600"></div>
                <p className="text-sm text-gray-500 mt-2">加载更多...</p>
              </div>}
            {!hasMore && vehicles.length > 0 && <div className="text-center py-4">
                <p className="text-sm text-gray-500">已加载全部车辆</p>
              </div>}
          </div>

          <TabBar activeTab="home" onTabChange={handleTabChange} />
        </div>;
}