const uploadToImgbb = async (buffer) => {
  const API_KEY = process.env.IMGBB_API_KEY;
  const API_URL = process.env.IMGBB_API_URL;
  if (!API_KEY) {
    throw new Error('IMGBB_API_KEY is missing in environment variables');
  }
  if (!API_URL) {
    throw new Error('IMGBB_API_URL is missing in environment variables');
  }

  const base64Image = buffer.toString('base64');
  const params = new URLSearchParams();
  params.append('image', base64Image);

  try {
    const response = await fetch(`${API_URL}?key=${API_KEY}`, {
      method: 'POST',
      body: params,
    });
    const data = await response.json();
    if (data && data.success) {
      return data.data.url;
    } else {
      console.error('ImgBB Error:', data);
      throw new Error(data?.error?.message || 'ImgBB upload failed');
    }
  } catch (error) {
    console.error('Error uploading to ImgBB:', error);
    throw new Error('Image upload failed');
  }
};

module.exports = { uploadToImgbb };
