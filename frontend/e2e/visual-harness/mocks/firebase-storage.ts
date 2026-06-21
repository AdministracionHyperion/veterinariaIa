export const ref = () => ({ fullPath: 'visual-harness/audio.webm' });

export const uploadBytes = async () => ({
  ref: { fullPath: 'visual-harness/audio.webm' },
});

export const getDownloadURL = async () => 'visual-harness://audio.webm';
