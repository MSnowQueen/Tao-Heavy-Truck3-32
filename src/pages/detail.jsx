// @ts-ignore;
import React, { useState, useEffect } from 'react';
// @ts-ignore;
import { MapPin, Calendar, Gauge, Phone, Eye, ChevronLeft, ChevronRight } from 'lucide-react';
// @ts-ignore;
import { useToast } from '@/components/ui';

export default function Detail(props) {
  const {
    $w
  } = props;
  const vehicleId = props.$w.page.dataset.params?.id;
  const [vehicle, setVehicle] = useState(null);
  const [sellerInfo, setSellerInfo] = useState(null);
  const [showContact, setShowContact] = useState(false);
  const [loading, setLoading] = useState(false);
  const [checkingPayment, setCheckingPayment] = useState(true);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const {
    toast
  } = useToast();
  useEffect(() => {
    if (vehicleId) {
      loadVehicleDetail();
      checkContactPermission();
    }
  }, [vehicleId]);

  // 加载车辆详情
  const loadVehicleDetail = async () => {
    try {
      const result = await $w.cloud.callDataSource({
        dataSourceName: 'vehicle',
        methodName: 'wedaGetItemV2',
        params: {
          filter: {
            where: {
              _id: {
                $eq: vehicleId
              }
            }
          },
          select: {
            $master: true
          }
        }
      });
      if (result) {
        setVehicle({
          id: result._id,
          title: result.brand_model,
          location: result.city,
          year: result.registration_year,
          mileage: result.mileage,
          price: result.price,
          description: '车况精品，无事故，定期保养，手续齐全，支持分期付款。',
          images: result.images && result.images.length > 0 ? result.images : ['https://images.unsplash.com/photo-1601584115197-04ecc0da31d7?w=400&h=300&fit=crop'],
          seller_id: result.seller_id
        });
        // 加载卖家信息
        loadSellerInfo(result.seller_id);
      }
    } catch (error) {
      toast({
        title: '加载失败',
        description: '获取车辆详情失败',
        variant: 'destructive'
      });
    }
  };

  // 加载卖家信息
  const loadSellerInfo = async sellerId => {
    try {
      const result = await $w.cloud.callDataSource({
        dataSourceName: 'user',
        methodName: 'wedaGetItemV2',
        params: {
          filter: {
            where: {
              user_id: {
                $eq: sellerId
              }
            }
          },
          select: {
            $master: true
          }
        }
      });
      if (result) {
        setSellerInfo({
          phone: result.phone,
          nickname: result.nickname,
          avatar: result.avatar
        });
      }
    } catch (error) {
      console.error('加载卖家信息失败:', error);
    }
  };

  // 检查是否已支付查看联系方式
  const checkContactPermission = async () => {
    const authToken = localStorage.getItem('authToken');
    if (!authToken) {
      setCheckingPayment(false);
      return;
    }
    try {
      const result = await $w.cloud.callDataSource({
        dataSourceName: 'payment_order',
        methodName: 'wedaGetRecordsV2',
        params: {
          filter: {
            where: {
              $and: [{
                user_id: {
                  $eq: authToken
                }
              }, {
                vehicle_id: {
                  $eq: vehicleId
                }
              }, {
                order_type: {
                  $eq: 'contact'
                }
              }, {
                payment_status: {
                  $eq: 'paid'
                }
              }]
            }
          },
          select: {
            $master: true
          }
        }
      });
      setShowContact(result.records.length > 0);
    } catch (error) {
      console.error('检查支付状态失败:', error);
    } finally {
      setCheckingPayment(false);
    }
  };

  // 处理联系卖家支付
  const handleContactSeller = async () => {
    const authToken = localStorage.getItem('authToken');
    if (!authToken) {
      toast({
        title: '请先登录',
        description: '查看联系方式需要先登录',
        variant: 'destructive'
      });
      $w.utils.navigateTo({
        pageId: 'my',
        params: {}
      });
      return;
    }
    setLoading(true);
    try {
      // 1. 创建联系支付订单
      const orderResult = await $w.cloud.callDataSource({
        dataSourceName: 'payment_order',
        methodName: 'wedaCreateV2',
        params: {
          data: {
            order_id: 'CONTACT_' + Date.now(),
            user_id: authToken,
            vehicle_id: vehicleId,
            order_type: 'contact',
            amount: 1,
            payment_status: 'pending',
            created_time: new Date().getTime(),
            payment_time: null,
            wx_order_no: ''
          }
        }
      });

      // 2. 模拟微信支付流程
      toast({
        title: '支付确认',
        description: '正在调起微信支付...'
      });

      // 模拟支付处理
      await new Promise(resolve => setTimeout(resolve, 2000));

      // 3. 更新支付订单状态
      await $w.cloud.callDataSource({
        dataSourceName: 'payment_order',
        methodName: 'wedaUpdateV2',
        params: {
          data: {
            payment_status: 'paid',
            payment_time: new Date().getTime(),
            wx_order_no: 'WX_' + Date.now()
          },
          filter: {
            where: {
              _id: {
                $eq: orderResult.id
              }
            }
          }
        }
      });

      // 4. 显示联系方式
      setShowContact(true);
      toast({
        title: '支付成功',
        description: '现在可以联系卖家了'
      });
    } catch (error) {
      toast({
        title: '支付失败',
        description: error.message || '请重试',
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
    }
  };

  // 轮播图控制
  const nextImage = () => {
    if (vehicle) {
      setCurrentImageIndex(prev => (prev + 1) % vehicle.images.length);
    }
  };
  const prevImage = () => {
    if (vehicle) {
      setCurrentImageIndex(prev => (prev - 1 + vehicle.images.length) % vehicle.images.length);
    }
  };
  const goToImage = index => {
    setCurrentImageIndex(index);
  };
  if (!vehicle) {
    return <div className="min-h-screen bg-gray-50 flex items-center justify-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          </div>;
  }
  return <div className="min-h-screen bg-gray-50">
          {/* 顶部导航 */}
          <div className="bg-white shadow-sm sticky top-0 z-10">
            <div className="p-4 flex items-center">
              <button onClick={() => $w.utils.navigateBack()} className="p-2">
                <ChevronLeft size={24} className="text-gray-700" />
              </button>
              <h1 className="flex-1 text-lg font-semibold text-center">车辆详情</h1>
              <div className="w-10"></div>
            </div>
          </div>

          {/* 图片轮播 */}
          <div className="relative bg-black">
            <div className="aspect-video relative overflow-hidden">
              <img src={vehicle.images[currentImageIndex]} alt={`${vehicle.title} - 图片${currentImageIndex + 1}`} className="w-full h-full object-contain" />
              
              {/* 左右切换按钮 */}
              {vehicle.images.length > 1 && <>
                  <button onClick={prevImage} className="absolute left-4 top-1/2 -translate-y-1/2 bg-black bg-opacity-50 text-white p-2 rounded-full">
                    <ChevronLeft size={24} />
                  </button>
                  <button onClick={nextImage} className="absolute right-4 top-1/2 -translate-y-1/2 bg-black bg-opacity-50 text-white p-2 rounded-full">
                    <ChevronRight size={24} />
                  </button>
                </>}
            </div>

            {/* 图片指示器 */}
            {vehicle.images.length > 1 && <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex space-x-2">
                {vehicle.images.map((_, index) => <button key={index} onClick={() => goToImage(index)} className={`w-2 h-2 rounded-full transition-all ${index === currentImageIndex ? 'bg-white w-6' : 'bg-white bg-opacity-50'}`} />)}
              </div>}

            {/* 图片计数 */}
            <div className="absolute top-4 right-4 bg-black bg-opacity-50 text-white px-2 py-1 rounded text-sm">
              {currentImageIndex + 1} / {vehicle.images.length}
            </div>
          </div>

          {/* 车辆信息 */}
          <div className="bg-white p-4">
            <h1 className="text-xl font-bold text-gray-900 mb-2">{vehicle.title}</h1>
            <div className="text-2xl font-bold text-orange-600 mb-4">
              ¥{vehicle.price}万元
            </div>

            <div className="grid grid-cols-3 gap-4 text-center py-4 border-y">
              <div>
                <div className="text-sm text-gray-600">上牌年份</div>
                <div className="font-semibold">{vehicle.year}年</div>
              </div>
              <div>
                <div className="text-sm text-gray-600">行驶里程</div>
                <div className="font-semibold">{vehicle.mileage}万公里</div>
              </div>
              <div>
                <div className="text-sm text-gray-600">车辆位置</div>
                <div className="font-semibold">{vehicle.location}</div>
              </div>
            </div>

            <div className="py-4">
              <h3 className="font-semibold mb-2">车辆描述</h3>
              <p className="text-gray-600 text-sm leading-relaxed">{vehicle.description}</p>
            </div>

            {/* 卖家信息 */}
            {sellerInfo && <div className="py-4 border-t">
                <h3 className="font-semibold mb-2">卖家信息</h3>
                <div className="flex items-center space-x-3">
                  <img src={sellerInfo.avatar || 'https://via.placeholder.com/40'} alt="卖家头像" className="w-10 h-10 rounded-full" />
                  <div>
                    <p className="font-medium">{sellerInfo.nickname}</p>
                    <p className="text-sm text-gray-600">已实名认证</p>
                  </div>
                </div>
              </div>}
          </div>

          {/* 底部操作栏 */}
          <div className="fixed bottom-0 left-0 right-0 bg-white border-t p-4">
            {checkingPayment ? <div className="text-center py-2">
                <div className="inline-block animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600"></div>
                <p className="text-sm text-gray-500">检查权限中...</p>
              </div> : showContact ? <div className="text-center">
                <p className="text-sm text-gray-600 mb-2">卖家联系方式</p>
                <a href={`tel:${sellerInfo?.phone}`} className="text-xl font-bold text-blue-600">
                  {sellerInfo?.phone}
                </a>
                <p className="text-xs text-gray-500 mt-1">点击号码可直接拨打</p>
              </div> : <button onClick={handleContactSeller} disabled={loading} className="w-full bg-orange-600 text-white py-3 rounded-lg font-medium disabled:opacity-50">
                {loading ? '处理中...' : '支付¥1.00查看联系方式'}
              </button>}
          </div>
        </div>;
}