
export interface UploadVehicleImagesEvent {
  fileID: string;
  vehicleId?: string;
}

export interface UploadVehicleImagesResult {
  code: number;
  message: string;
  data?: {
    url: string;
    fileID: string;
  };
  error?: string;
}
