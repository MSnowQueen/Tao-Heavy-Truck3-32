// @ts-ignore;
import React, { useState, useEffect } from 'react';
// @ts-ignore;
import { User, ChevronRight, Truck, Heart, ShoppingCart, CreditCard } from 'lucide-react';
// @ts-ignore;
import { useToast } from '@/components/ui';

import { TabBar } from '@/components/TabBar';
export default function My(props) {
  const {
    $w
  } = props;
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [userInfo, setUserInfo] = useState(null);
  const [agreed, setAgreed] = useState(false);
  const [loading, setLoading] = useState(false);
  const {
    toast
  } = useToast();
  useEffect(() => {
    checkLoginStatus();
  }, []);
  const checkLoginStatus = async () => {
    try {
      // 从本地存储获取用户信息
      const storedUser = localStorage.getItem('userInfo');
      if (storedUser) {
        const userData = JSON.parse(storedUser);
        setIsLoggedIn(true);
        setUserInfo(userData);
        return;
      }

      // 检查是否有登录token
      const token = localStorage.getItem('authToken');
      if (token) {
        // 验证token并获取用户信息
        const result = await $w.cloud.callDataSource({
          dataSourceName: 'user',
          methodName: 'wedaGetRecordsV2',
          params: {
            filter: {
              where: {
                user_id: {
                  $eq: token
                }
              }
            },
            select: {
              $master: true
            }
          }
        });
        if (result.records.length > 0) {
          const user = result.records[0];
          const userData = {
            id: user._id,
            avatar: user.avatar || 'https://via.placeholder.com/100',
            nickname: user.nickname || '微信用户',
            phone: user.phone ? maskPhone(user.phone) : '未绑定'
          };
          setIsLoggedIn(true);
          setUserInfo(userData);
          localStorage.setItem('userInfo', JSON.stringify(userData));
        }
      }
    } catch (error) {
      console.error('检查登录状态失败:', error);
    }
  };
  const maskPhone = phone => {
    if (!phone) return '未绑定';
    return phone.replace(/(\d{3})\d{4}(\d{4})/, '$1****$2');
  };
  const handleLogin = async () => {
    if (!agreed) {
      toast({
        title: '请先同意协议',
        description: '需要同意用户协议与隐私政策才能继续',
        variant: 'destructive'
      });
      return;
    }
    setLoading(true);
    try {
      // 模拟微信登录流程
      // 1. 获取微信用户信息
      const wxUserInfo = {
        avatar: 'https://via.placeholder.com/100',
        nickname: '微信用户' + Math.floor(Math.random() * 1000),
        openid: 'wx_' + Date.now()
      };

      // 2. 检查用户是否已存在
      const existingUser = await $w.cloud.callDataSource({
        dataSourceName: 'user',
        methodName: 'wedaGetRecordsV2',
        params: {
          filter: {
            where: {
              user_id: {
                $eq: wxUserInfo.openid
              }
            }
          },
          select: {
            $master: true
          }
        }
      });
      let userData;
      if (existingUser.records.length > 0) {
        // 用户已存在，更新信息
        const user = existingUser.records[0];
        userData = {
          id: user._id,
          avatar: user.avatar || wxUserInfo.avatar,
          nickname: user.nickname || wxUserInfo.nickname,
          phone: user.phone ? maskPhone(user.phone) : '未绑定'
        };
      } else {
        // 创建新用户
        const newUser = await $w.cloud.callDataSource({
          dataSourceName: 'user',
          methodName: 'wedaCreateV2',
          params: {
            data: {
              user_id: wxUserInfo.openid,
              avatar: wxUserInfo.avatar,
              nickname: wxUserInfo.nickname,
              phone: '',
              registration_time: new Date().getTime(),
              phone_authorized: false
            }
          }
        });
        userData = {
          id: newUser.id,
          avatar: wxUserInfo.avatar,
          nickname: wxUserInfo.nickname,
          phone: '未绑定'
        };
      }

      // 3. 获取手机号授权
      // 这里需要集成微信获取手机号API
      toast({
        title: '手机号授权',
        description: '需要获取您的手机号以完成注册'
      });

      // 模拟手机号授权
      const phoneNumber = '138' + Math.floor(Math.random() * 100000000);
      await $w.cloud.callDataSource({
        dataSourceName: 'user',
        methodName: 'wedaUpdateV2',
        params: {
          data: {
            phone: phoneNumber,
            phone_authorized: true
          },
          filter: {
            where: {
              _id: {
                $eq: userData.id
              }
            }
          }
        }
      });
      userData.phone = maskPhone(phoneNumber);

      // 4. 保存登录状态
      setIsLoggedIn(true);
      setUserInfo(userData);
      localStorage.setItem('authToken', wxUserInfo.openid);
      localStorage.setItem('userInfo', JSON.stringify(userData));
      toast({
        title: '登录成功',
        description: '欢迎回来'
      });
    } catch (error) {
      toast({
        title: '登录失败',
        description: error.message || '请重试',
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
    }
  };
  const handleLogout = async () => {
    try {
      // 清除本地存储
      localStorage.removeItem('authToken');
      localStorage.removeItem('userInfo');
      setIsLoggedIn(false);
      setUserInfo(null);
      toast({
        title: '已退出登录',
        description: '期待您的再次光临'
      });
    } catch (error) {
      toast({
        title: '退出失败',
        description: error.message || '请重试',
        variant: 'destructive'
      });
    }
  };
  const handleTabChange = tab => {
    $w.utils.navigateTo({
      pageId: tab,
      params: {}
    });
  };
  const menuItems = [{
    icon: Truck,
    label: '我发布的',
    page: 'my-posts'
  }, {
    icon: Heart,
    label: '我收藏的',
    page: 'my-favorites'
  }, {
    icon: ShoppingCart,
    label: '我购买的',
    page: 'my-purchases'
  }, {
    icon: CreditCard,
    label: '支付记录',
    page: 'payment-records'
  }];
  if (!isLoggedIn) {
    return <div className="min-h-screen bg-gray-50 pb-16">
            <div className="bg-white">
              <div className="p-8 text-center">
                <div className="w-20 h-20 bg-gray-200 rounded-full mx-auto mb-4 flex items-center justify-center">
                  <User size={40} className="text-gray-400" />
                </div>
                <h2 className="text-lg font-semibold text-gray-900 mb-2">未登录</h2>
                <p className="text-sm text-gray-600 mb-6">登录后享受更多服务</p>

                <div className="space-y-4">
                  <div className="flex items-start space-x-2">
                    <input type="checkbox" id="agreement" checked={agreed} onChange={e => setAgreed(e.target.checked)} className="mt-1" />
                    <label htmlFor="agreement" className="text-sm text-gray-600">
                      我已阅读并同意
                      <a href="#" className="text-blue-600">《用户协议与隐私政策》</a>
                    </label>
                  </div>

                  <button onClick={handleLogin} disabled={loading} className="w-full bg-blue-600 text-white py-3 rounded-lg font-medium disabled:opacity-50">
                    {loading ? '登录中...' : '微信用户一键登录'}
                  </button>
                </div>
              </div>
            </div>

            <TabBar activeTab="my" onTabChange={handleTabChange} />
          </div>;
  }
  return <div className="min-h-screen bg-gray-50 pb-16">
          {/* 用户信息 */}
          <div className="bg-white">
            <div className="p-6">
              <div className="flex items-center space-x-4">
                <img src={userInfo?.avatar || 'https://via.placeholder.com/100'} alt="头像" className="w-16 h-16 rounded-full" />
                <div>
                  <h3 className="text-lg font-semibold">{userInfo?.nickname || '用户'}</h3>
                  <p className="text-sm text-gray-600">{userInfo?.phone || '未绑定'}</p>
                </div>
              </div>
            </div>
          </div>

          {/* 功能菜单 */}
          <div className="mt-4 bg-white">
            {menuItems.map((item, index) => <div key={item.page}>
                <button onClick={() => $w.utils.navigateTo({
          pageId: item.page,
          params: {}
        })} className="w-full flex items-center justify-between p-4 hover:bg-gray-50">
                  <div className="flex items-center space-x-3">
                    <item.icon size={20} className="text-gray-600" />
                    <span className="text-gray-900">{item.label}</span>
                  </div>
                  <ChevronRight size={20} className="text-gray-400" />
                </button>
                {index < menuItems.length - 1 && <div className="border-b border-gray-100 mx-4" />}
              </div>)}
          </div>

          {/* 退出登录 */}
          <div className="mt-4 px-4">
            <button onClick={handleLogout} className="w-full bg-white text-red-600 py-3 rounded-lg border border-gray-200">
              退出登录
            </button>
          </div>

          <TabBar activeTab="my" onTabChange={handleTabChange} />
        </div>;
}