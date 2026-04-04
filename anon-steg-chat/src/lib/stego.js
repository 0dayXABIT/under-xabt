// Security Filter for Dangerous Files
export const sanitizeFile = (file) => {
  const dangerousExtensions = ['html', 'htm', 'js', 'php', 'exe', 'sh', 'bat', 'py', 'svg', 'bin'];
  const ext = file.name.split('.').pop().toLowerCase();
  
  if (dangerousExtensions.includes(ext)) {
    return {
      isDangerous: true,
      wasSanitized: true,
      originalExt: ext,
      newName: file.name.replace(`.${ext}`, '.txt'),
      type: 'text/plain'
    };
  }
  return { isDangerous: false, wasSanitized: false, newName: file.name, type: file.type };
};

// Hide Message in PNG Pixels
export const encodeMessage = (canvas, message) => {
  const ctx = canvas.getContext('2d');
  const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const data = imgData.data;
  
  const binaryMsg = btoa(message).split('').map(char => 
    char.charCodeAt(0).toString(2).padStart(8, '0')
  ).join('') + '00000000';

  for (let i = 0; i < Math.min(binaryMsg.length, data.length / 4); i++) {
    data[i * 4] = (data[i * 4] & 0xFE) | parseInt(binaryMsg[i]);
  }
  
  ctx.putImageData(imgData, 0, 0);
  return canvas.toDataURL('image/png');
};

// Extract Message from PNG Pixels
export const decodeMessage = (imageSrc) => {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "Anonymous";
    img.onload = () => {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      canvas.width = img.width; canvas.height = img.height;
      ctx.drawImage(img, 0, 0);
      const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
      let binary = "";
      for (let i = 0; i < data.length; i += 4) { binary += (data[i] & 1).toString(); }
      const bytes = binary.match(/.{1,8}/g);
      let chars = "";
      for (let byte of bytes) {
        if (byte === "00000000") break;
        chars += String.fromCharCode(parseInt(byte, 2));
      }
      try { resolve(atob(chars) || "No valid hidden payload found."); } catch { resolve("Payload corrupted."); }
    };
    img.src = imageSrc;
  });
};