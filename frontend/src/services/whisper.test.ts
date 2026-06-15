import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import axios from 'axios';
import { transcribeAudio } from './whisper';

vi.mock('axios', () => ({ default: { post: vi.fn() } }));
const mockedPost = vi.mocked(axios.post);

// Blob falso con readAsDataURL via stub de FileReader (jsdom lo trae, pero forzamos
// un resultado determinista para no depender de su implementacion).
const fakeBlob = (type = 'audio/webm') => new Blob(['fake-bytes'], { type });

describe('transcribeAudio (con axios mockeado)', () => {
  beforeEach(() => {
    vi.stubEnv('VITE_GEMINI_API_KEY', 'test-key');
    mockedPost.mockReset();
  });
  afterEach(() => vi.unstubAllEnvs());

  it('devuelve la transcripcion trimmeada', async () => {
    mockedPost.mockResolvedValueOnce({
      data: { candidates: [{ content: { parts: [{ text: '  hola mundo  ' }] } }] },
    });
    const texto = await transcribeAudio(fakeBlob());
    expect(texto).toBe('hola mundo');
    expect(mockedPost).toHaveBeenCalledTimes(1);
  });

  it('devuelve string vacio si no hay texto', async () => {
    mockedPost.mockResolvedValueOnce({
      data: { candidates: [{ content: { parts: [{}] } }] },
    });
    expect(await transcribeAudio(fakeBlob())).toBe('');
  });

  it('lanza error legible si la API falla', async () => {
    mockedPost.mockRejectedValueOnce(new Error('boom'));
    await expect(transcribeAudio(fakeBlob())).rejects.toThrow(/Error al transcribir el audio/);
  });

  it('lanza si no hay candidates', async () => {
    mockedPost.mockResolvedValueOnce({ data: { candidates: [] } });
    await expect(transcribeAudio(fakeBlob())).rejects.toThrow();
  });
});
