// @ts-ignore;
import React from 'react';
// @ts-ignore;
import { Home, PlusCircle, User } from 'lucide-react';

export function TabBar({
  activeTab,
  onTabChange
}) {
  const tabs = [{
    id: 'home',
    label: '首页',
    icon: Home
  }, {
    id: 'publish',
    label: '发布',
    icon: PlusCircle
  }, {
    id: 'my',
    label: '我的',
    icon: User
  }];
  return <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200">
          <div className="flex">
            {tabs.map(tab => {
        const Icon = tab.icon;
        const isActive = activeTab === tab.id;
        return <button key={tab.id} onClick={() => onTabChange(tab.id)} className={`flex-1 flex flex-col items-center py-2 px-1 ${isActive ? 'text-blue-600' : 'text-gray-500'}`}>
                  <Icon size={24} />
                  <span className="text-xs mt-1">{tab.label}</span>
                </button>;
      })}
          </div>
        </div>;
}