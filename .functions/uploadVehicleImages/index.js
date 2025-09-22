
const cloud = require('wx-server-sdk')

// 初始化云开发
cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

const db = cloud.database()
const _ = db.command

exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext()
  const { fileID, vehicleId } = event
  
  try {
    // 验证参数
    if (!fileID) {
      return {
        code: 400,
        message: '缺少文件ID'
      }
    }

    // 获取云存储实例
    const fileList = [fileID]
    
    // 获取临时文件URL
    const tempFileURL = await cloud.getTempFileURL({
      fileList: fileList
    })

    if (!tempFileURL.fileList || tempFileURL.fileList.length === 0) {
      return {
        code: 404,
        message: '文件不存在'
      }
    }

    const imageUrl = tempFileURL.fileList[0].tempFileURL

    // 如果提供了vehicleId，更新车辆图片
    if (vehicleId) {
      const vehicle = await db.collection('vehicle').doc(vehicleId).get()
      
      if (!vehicle.data) {
        return {
          code: 404,
          message: '车辆不存在'
        }
      }

      // 更新车辆图片数组
      const currentImages = vehicle.data.images || []
      const updatedImages = [...currentImages, imageUrl]

      await db.collection('vehicle').doc(vehicleId).update({
        data: {
          images: updatedImages,
          updatedAt: new Date()
        }
      })
    }

    return {
      code: 0,
      message: '上传成功',
      data: {
        url: imageUrl,
        fileID: fileID
      }
    }

  } catch (error) {
    console.error('上传失败:', error)
    return {
      code: 500,
      message: '上传失败',
      error: error.message
    }
  }
}
