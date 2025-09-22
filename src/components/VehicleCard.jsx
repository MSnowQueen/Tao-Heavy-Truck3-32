// @ts-ignore;
import React from 'react';
// @ts-ignore;
import { MapPin, Calendar, Gauge } from 'lucide-react';

export function VehicleCard({
  vehicle,
  onClick
}) {
  const formatPrice = price => {
    return `¥${price}万`;
  };
  const formatMileage = mileage => {
    return `${mileage}万公里`;
  };
  const getCoverImage = images => {
    if (images && images.length > 0) {
      return images[0];
    }
    return 'https://images.unsplash.com/photo-1601584115197-04ecc0da31d7?w=400&h=300&fit=crop';
  };
  return <div onClick={onClick} className="bg-white rounded-lg shadow-sm overflow-hidden cursor-pointer hover:shadow-md transition-shadow">
      <div className="aspect-video bg-gray-100 relative">
        <img src={getCoverImage(vehicle.images)} alt={vehicle.title} className="w-full h-full object-cover" />
        <div className="absolute top-2 right-2 bg-orange-600 text-white px-2 py-1 rounded text-sm font-semibold">
          {formatPrice(vehicle.price)}
        </div>
      </div>

      <div className="p-4">
        <h3 className="font-semibold text-gray-900 mb-2 line-clamp-1">{vehicle.title}</h3>

        <div className="space-y-1 text-sm text-gray-600">
          <div className="flex items-center">
            <MapPin size={14} className="mr-1" />
            <span>{vehicle.location}</span>
          </div>
          <div className="flex items-center">
            <Calendar size={14} className="mr-1" />
            <span>{vehicle.year}年上牌</span>
          </div>
          <div className="flex items-center">
            <Gauge size={14} className="mr-1" />
            <span>{formatMileage(vehicle.mileage)}</span>
          </div>
        </div>
      </div>
    </div>;
}