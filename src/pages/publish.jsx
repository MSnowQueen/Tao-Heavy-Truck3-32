// @ts-ignore;
import React, { useState } from 'react';
// @ts-ignore;
import { Camera, X, Plus, Upload } from 'lucide-react';
// @ts-ignore;
import { useToast } from '@/components/ui';

export default function Publish(props) {
  const {
    $w
  } = props;
  const [formData, setFormData] = useState({
    brand_model: '',
    city: '',
    registration_year: '',
    mileage: '',
    price: '',
    description: '',
    images: []
  });
  const [uploadingImages, setUploadingImages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState({});
  const {
    toast
  } = useToast();

  // 处理表单输入
  const handleInputChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  // 处理图片选择
  const handleImageSelect = async e => {
    const files = Array.from(e.target.files);
    if (files.length + formData.images.length > 9) {
      toast({
        title: '上传限制',
        description: '最多只能上传9张图片',
        variant: 'destructive'
      });
      return;
    }
    for (const file of files) {
      if (file.size > 5 * 1024 * 1024) {
        toast({
          title: '文件过大',
          description: '单张图片不能超过5MB',
          variant: 'destructive'
        });
        continue;
      }
      const tempId = Date.now() + Math.random();
      setUploadingImages(prev => [...prev, {
        id: tempId,
        file,
        name: file.name
      }]);
      try {
        // 上传到云存储
        const uploadResult = await uploadToCloudStorage(file);
        if (uploadResult.fileID) {
          // 调用云函数处理图片
          const cloudResult = await $w.cloud.callFunction({
            name: 'uploadVehicleImages',
            data: {
              fileID: uploadResult.fileID
            }
          });
          if (cloudResult.result.code === 0) {
            setFormData(prev => ({
              ...prev,
              images: [...prev.images, cloudResult.result.data.url]
            }));
          } else {
            throw new Error(cloudResult.result.message);
          }
        }
      } catch (error) {
        toast({
          title: '上传失败',
          description: error.message || '图片上传失败',
          variant: 'destructive'
        });
      } finally {
        setUploadingImages(prev => prev.filter(item => item.id !== tempId));
      }
    }
  };

  // 上传到云存储
  const uploadToCloudStorage = file => {
    return new Promise((resolve, reject) => {
      const cloud = $w.cloud.getCloudInstance();
      const fileName = `vehicle_${Date.now()}_${file.name}`;
      cloud.uploadFile({
        cloudPath: `vehicles/${fileName}`,
        filePath: file,
        success: resolve,
        fail: reject
      });
    });
  };

  // 删除图片
  const removeImage = index => {
    setFormData(prev => ({
      ...prev,
      images: prev.images.filter((_, i) => i !== index)
    }));
  };

  // 提交表单
  const handleSubmit = async () => {
    // 验证必填字段
    const requiredFields = ['brand_model', 'city', 'registration_year', 'mileage', 'price'];
    const missingFields = requiredFields.filter(field => !formData[field]);
    if (missingFields.length > 0) {
      toast({
        title: '信息不完整',
        description: '请填写所有必填字段',
        variant: 'destructive'
      });
      return;
    }
    if (uploadingImages.length > 0) {
      toast({
        title: '请等待',
        description: '图片上传中，请稍后再试',
        variant: 'destructive'
      });
      return;
    }
    setLoading(true);
    try {
      // 获取用户信息
      const userInfo = $w.auth.currentUser;
      if (!userInfo) {
        toast({
          title: '请先登录',
          description: '发布车辆需要先登录',
          variant: 'destructive'
        });
        $w.utils.navigateTo({
          pageId: 'my',
          params: {}
        });
        return;
      }

      // 提交车辆信息
      const result = await $w.cloud.callDataSource({
        dataSourceName: 'vehicle',
        methodName: 'wedaCreateV2',
        params: {
          data: {
            brand_model: formData.brand_model,
            city: formData.city,
            registration_year: parseInt(formData.registration_year),
            mileage: parseFloat(formData.mileage),
            price: parseFloat(formData.price),
            description: formData.description,
            images: formData.images,
            seller_id: userInfo.userId,
            publish_time: new Date().getTime(),
            created_at: new Date().getTime(),
            updated_at: new Date().getTime()
          }
        }
      });
      toast({
        title: '发布成功',
        description: '车辆信息已发布成功'
      });

      // 跳转到首页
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
  return <div className="min-h-screen bg-gray-50">
      {/* 顶部导航 */}
      <div className="bg-white shadow-sm sticky top-0 z-10">
        <div className="p-4 flex items-center">
          <button onClick={() => $w.utils.navigateBack()} className="p-2">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
          </button>
          <h1 className="flex-1 text-lg font-semibold text-center">发布车辆</h1>
          <div className="w-10"></div>
        </div>
      </div>

      <div className="p-4 space-y-4">
        {/* 图片上传区域 */}
        <div className="bg-white rounded-lg p-4">
          <h3 className="font-semibold mb-3">车辆图片</h3>
          <div className="grid grid-cols-3 gap-2">
            {/* 已上传图片预览 */}
            {formData.images.map((image, index) => <div key={index} className="relative aspect-square">
                <img src={image} alt={`车辆图片${index + 1}`} className="w-full h-full object-cover rounded-lg" />
                <button onClick={() => removeImage(index)} className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1">
                  <X size={16} />
                </button>
              </div>)}
            
            {/* 上传按钮 */}
            {formData.images.length < 9 && <label className="aspect-square border-2 border-dashed border-gray-300 rounded-lg flex flex-col items-center justify-center cursor-pointer hover:border-blue-500">
                <input type="file" multiple accept="image/*" className="hidden" onChange={handleImageSelect} />
                <Camera size={24} className="text-gray-400 mb-1" />
                <span className="text-xs text-gray-500">上传图片</span>
              </label>}
          </div>
          
          {/* 上传进度 */}
          {uploadingImages.length > 0 && <div className="mt-3 space-y-2">
              {uploadingImages.map(item => <div key={item.id} className="flex items-center text-sm text-gray-600">
                  <Upload size={16} className="mr-2 animate-spin" />
                  <span>正在上传: {item.name}</span>
                </div>)}
            </div>}
          
          <p className="text-xs text-gray-500 mt-2">
            最多可上传9张图片，单张不超过5MB
          </p>
        </div>

        {/* 基本信息 */}
        <div className="bg-white rounded-lg p-4 space-y-4">
          <h3 className="font-semibold">基本信息</h3>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              品牌型号 *
            </label>
            <input type="text" value={formData.brand_model} onChange={e => handleInputChange('brand_model', e.target.value)} placeholder="例如：解放J6P 420马力" className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              所在城市 *
            </label>
            <input type="text" value={formData.city} onChange={e => handleInputChange('city', e.target.value)} placeholder="例如：北京" className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              上牌年份 *
            </label>
            <input type="number" value={formData.registration_year} onChange={e => handleInputChange('registration_year', e.target.value)} placeholder="例如：2020" className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              行驶里程(万公里) *
            </label>
            <input type="number" step="0.1" value={formData.mileage} onChange={e => handleInputChange('mileage', e.target.value)} placeholder="例如：15.5" className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              价格(万元) *
            </label>
            <input type="number" step="0.1" value={formData.price} onChange={e => handleInputChange('price', e.target.value)} placeholder="例如：25.8" className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              车辆描述
            </label>
            <textarea value={formData.description} onChange={e => handleInputChange('description', e.target.value)} placeholder="请描述车辆的基本情况、车况、配置等信息" rows={4} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" />
          </div>
        </div>

        {/* 提交按钮 */}
        <button onClick={handleSubmit} disabled={loading || uploadingImages.length > 0} className="w-full bg-orange-600 text-white py-3 rounded-lg font-medium disabled:opacity-50">
          {loading ? '发布中...' : '发布车辆'}
        </button>
      </div>
    </div>;
}