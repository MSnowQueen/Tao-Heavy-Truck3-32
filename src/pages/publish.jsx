// @ts-ignore;
import React, { useState } from 'react';
// @ts-ignore;
import { Camera, MapPin, Calendar, Gauge, X } from 'lucide-react';
// @ts-ignore;
import { useToast } from '@/components/ui';

import { TabBar } from '@/components/TabBar';
export default function Publish(props) {
  const {
    $w
  } = props;
  const [formData, setFormData] = useState({
    brand: '',
    model: '',
    year: '',
    mileage: '',
    price: '',
    location: '',
    description: '',
    images: []
  });
  const [loading, setLoading] = useState(false);
  const [uploadingImages, setUploadingImages] = useState(false);
  const [uploadProgress, setUploadProgress] = useState({});
  const {
    toast
  } = useToast();
  const handleInputChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };
  const handleImageUpload = async () => {
    try {
      // 检查是否在微信环境中
      if (typeof wx === 'undefined') {
        toast({
          title: '环境提示',
          description: '当前环境不支持微信图片上传，将使用模拟图片',
          variant: 'destructive'
        });
        // 模拟图片上传
        const mockImage = `https://images.unsplash.com/photo-${1600000000000 + Math.floor(Math.random() * 1000000000)}?w=400&h=300&fit=crop`;
        setFormData(prev => ({
          ...prev,
          images: [...prev.images, mockImage]
        }));
        return;
      }
      // 选择图片
      wx.chooseImage({
        count: 9 - formData.images.length,
        sizeType: ['original', 'compressed'],
        sourceType: ['album', 'camera'],
        success: async res => {
          const tempFilePaths = res.tempFilePaths;
          setUploadingImages(true);
          // 批量上传图片
          for (let i = 0; i < tempFilePaths.length; i++) {
            const tempFilePath = tempFilePaths[i];
            const fileName = `vehicle_${Date.now()}_${i}.jpg`;
            try {
              // 上传到云存储
              const cloudInstance = await $w.cloud.getCloudInstance();
              const uploadResult = await cloudInstance.uploadFile({
                cloudPath: `vehicles/${fileName}`,
                filePath: tempFilePath
              });
              // 获取图片URL
              const fileUrl = await cloudInstance.getTempFileURL({
                fileList: [uploadResult.fileID]
              });
              if (fileUrl.fileList && fileUrl.fileList[0] && fileUrl.fileList[0].tempFileURL) {
                setFormData(prev => ({
                  ...prev,
                  images: [...prev.images, fileUrl.fileList[0].tempFileURL]
                }));
              }
            } catch (uploadError) {
              console.error('图片上传失败:', uploadError);
              toast({
                title: '上传失败',
                description: `第${i + 1}张图片上传失败`,
                variant: 'destructive'
              });
            }
          }
          setUploadingImages(false);
        },
        fail: error => {
          toast({
            title: '选择图片失败',
            description: error.errMsg || '无法选择图片',
            variant: 'destructive'
          });
        }
      });
    } catch (error) {
      toast({
        title: '图片上传失败',
        description: error.message || '请重试',
        variant: 'destructive'
      });
      setUploadingImages(false);
    }
  };
  const removeImage = index => {
    setFormData(prev => ({
      ...prev,
      images: prev.images.filter((_, i) => i !== index)
    }));
  };
  const handlePublish = async () => {
    // 表单验证
    if (!formData.brand || !formData.model || !formData.year || !formData.price) {
      toast({
        title: '信息不完整',
        description: '请填写必要信息（品牌、型号、年份、价格）',
        variant: 'destructive'
      });
      return;
    }
    setLoading(true);
    try {
      // 1. 获取当前用户信息
      const authToken = localStorage.getItem('authToken');
      if (!authToken) {
        toast({
          title: '请先登录',
          description: '发布车源需要先登录',
          variant: 'destructive'
        });
        $w.utils.navigateTo({
          pageId: 'my',
          params: {}
        });
        return;
      }

      // 2. 创建支付订单
      const orderResult = await $w.cloud.callDataSource({
        dataSourceName: 'payment_order',
        methodName: 'wedaCreateV2',
        params: {
          data: {
            order_id: 'PUB_' + Date.now(),
            user_id: authToken,
            vehicle_id: '',
            order_type: 'publish',
            amount: 1,
            payment_status: 'pending',
            created_time: new Date().getTime(),
            payment_time: null,
            wx_order_no: ''
          }
        }
      });

      // 3. 模拟微信支付流程
      toast({
        title: '支付确认',
        description: '正在调起微信支付...'
      });

      // 模拟支付成功
      await new Promise(resolve => setTimeout(resolve, 2000));

      // 4. 更新支付订单状态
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

      // 5. 保存车辆信息
      const vehicleResult = await $w.cloud.callDataSource({
        dataSourceName: 'vehicle',
        methodName: 'wedaCreateV2',
        params: {
          data: {
            brand_model: `${formData.brand} ${formData.model}`,
            registration_year: parseInt(formData.year),
            mileage: parseFloat(formData.mileage) || 0,
            price: parseFloat(formData.price),
            city: formData.location,
            images: formData.images,
            seller_id: authToken,
            payment_status: 'paid',
            publish_time: new Date().getTime()
          }
        }
      });

      // 6. 更新订单关联车辆ID
      await $w.cloud.callDataSource({
        dataSourceName: 'payment_order',
        methodName: 'wedaUpdateV2',
        params: {
          data: {
            vehicle_id: vehicleResult.id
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
      toast({
        title: '发布成功',
        description: '车源信息已发布，支付已完成'
      });
      $w.utils.navigateTo({
        pageId: 'home',
        params: {}
      });
    } catch (error) {
      toast({
        title: '发布失败',
        description: error.message || '请重试',
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
    }
  };
  const handleTabChange = tab => {
    $w.utils.navigateTo({
      pageId: tab,
      params: {}
    });
  };
  return <div className="min-h-screen bg-gray-50 pb-16">
          <div className="bg-white">
            <div className="p-4 border-b">
              <h1 className="text-xl font-semibold text-center">发布车源</h1>
            </div>

            <div className="p-4 space-y-4">
              {/* 基本信息 */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">车辆品牌型号</label>
                <div className="grid grid-cols-2 gap-3">
                  <input type="text" placeholder="品牌" value={formData.brand} onChange={e => handleInputChange('brand', e.target.value)} className="border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500" />
                  <input type="text" placeholder="型号" value={formData.model} onChange={e => handleInputChange('model', e.target.value)} className="border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500" />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">上牌年份</label>
                  <input type="number" placeholder="2020" value={formData.year} onChange={e => handleInputChange('year', e.target.value)} className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">行驶里程(万公里)</label>
                  <input type="number" placeholder="15.8" step="0.1" value={formData.mileage} onChange={e => handleInputChange('mileage', e.target.value)} className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500" />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">期望售价(万元)</label>
                <input type="number" placeholder="28.5" step="0.1" value={formData.price} onChange={e => handleInputChange('price', e.target.value)} className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">车辆所在地</label>
                <input type="text" placeholder="山东济南" value={formData.location} onChange={e => handleInputChange('location', e.target.value)} className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>

              {/* 图片上传 */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">车辆照片</label>
                <div className="grid grid-cols-3 gap-2">
                  {formData.images.map((img, index) => <div key={index} className="relative aspect-square bg-gray-100 rounded-lg overflow-hidden">
                      <img src={img} alt={`车辆图片${index + 1}`} className="w-full h-full object-cover" />
                      <button onClick={() => removeImage(index)} className="absolute top-1 right-1 bg-red-500 text-white rounded-full p-1">
                        <X size={12} />
                      </button>
                    </div>)}
                  {formData.images.length < 9 && <button onClick={handleImageUpload} disabled={uploadingImages} className="aspect-square border-2 border-dashed border-gray-300 rounded-lg flex items-center justify-center hover:border-blue-500 disabled:opacity-50">
                      {uploadingImages ? <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600"></div> : <Camera size={24} className="text-gray-400" />}
                    </button>}
                </div>
                <p className="text-xs text-gray-500 mt-1">最多可上传9张图片</p>
                {uploadingImages && <p className="text-xs text-blue-600 mt-1">正在上传图片...</p>}
              </div>

              {/* 描述 */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">车辆描述</label>
                <textarea placeholder="详细描述车辆状况、配置等信息..." value={formData.description} onChange={e => handleInputChange('description', e.target.value)} rows={4} className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>

              {/* 发布按钮 */}
              <button onClick={handlePublish} disabled={loading || uploadingImages} className="w-full bg-blue-600 text-white py-3 rounded-lg font-medium disabled:opacity-50">
                {loading ? '处理中...' : '支付¥1.00并发布'}
              </button>

              <div className="text-center">
                <p className="text-xs text-gray-500">支付1元发布费，确保信息真实有效</p>
                <p className="text-xs text-gray-400 mt-1">支付成功后，您的车源将展示给所有用户</p>
              </div>
            </div>
          </div>

          <TabBar activeTab="publish" onTabChange={handleTabChange} />
        </div>;
}