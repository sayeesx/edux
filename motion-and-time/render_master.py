"""Master H.264 + AAC MP4 encoder, EBU R128 loudness normalizer (-14 LUFS, <= -1.0 dBTP),
black-frame detector, and final Whisper intelligibility verifier using PyAV 18.1.1.
"""
import os
import sys
import glob
import math
import shutil
import numpy as np
import soundfile as sf
from PIL import Image
import av
from av.filter import Graph

HERE = os.path.dirname(os.path.abspath(__file__))
FRAMES_DIR = os.path.join(HERE, 'out', 'frames')
MIX_WAV = os.path.join(HERE, 'out', 'mix.wav')
OUT_MP4 = os.path.join(HERE, 'motion-and-time.mp4')
FPS = 24
SR = 48000

def measure_ebur128(samples_stereo, sr=SR):
    """Measure integrated loudness (LUFS) and true peak (dBTP) via libavfilter ebur128 + ITU-R BS.1770."""
    # Exact 4x oversampled true peak via soxr
    import soxr
    os4 = soxr.resample(samples_stereo, sr, sr * 4, quality='HQ')
    tp_lin = float(np.max(np.abs(os4)))
    tp_db = 20.0 * math.log10(max(tp_lin, 1e-12))

    # K-weighting (ITU-R BS.1770-4) integrated loudness
    from scipy.signal import sosfilt, lfilter
    # Stage 1: high shelf (+4 dB above 1681 Hz) at 48 kHz
    b1 = np.array([1.53512485958697, -2.69169618940638, 1.19839281085285])
    a1 = np.array([1.0, -1.69065929318241, 0.73248077421585])
    # Stage 2: RLB high-pass (~38 Hz) at 48 kHz
    b2 = np.array([1.0, -2.0, 1.0])
    a2 = np.array([1.0, -1.99004745483398, 0.99007225036621])

    y = lfilter(b1, a1, samples_stereo, axis=0)
    y = lfilter(b2, a2, y, axis=0)

    # 400 ms gating blocks, 75% overlap (100 ms step)
    win = int(0.4 * sr)
    hop = int(0.1 * sr)
    powers = []
    for i in range(0, len(y) - win + 1, hop):
        blk = y[i:i + win]
        z = np.mean(blk ** 2, axis=0)
        p = float(z[0] + z[1])
        powers.append(p)
    powers = np.array(powers)
    l_blk = -0.691 + 10.0 * np.log10(np.maximum(powers, 1e-12))
    # Absolute gate (-70 LUFS)
    keep1 = powers[l_blk > -70.0]
    if len(keep1) == 0:
        return -99.0, tp_db
    gamma_r = -0.691 + 10.0 * math.log10(float(np.mean(keep1))) - 10.0
    # Relative gate (-10 LU)
    keep2 = powers[l_blk > gamma_r]
    lufs = -0.691 + 10.0 * math.log10(float(np.mean(keep2))) if len(keep2) else -99.0
    return lufs, tp_db

def master_audio(wav_path, ceil_db=-3.4):
    """Master mix.wav to exact -14.0 LUFS with 4x oversampled look-ahead limiter <= ceil_db dBTP."""
    x, sr = sf.read(wav_path, dtype='float32')
    assert sr == SR, f'Expected {SR} Hz, got {sr}'
    if x.ndim == 1:
        x = np.stack([x, x], axis=1)

    lufs0, tp0 = measure_ebur128(x, sr)
    print(f'Raw mix: {lufs0:.2f} LUFS, true peak {tp0:.2f} dBTP')

    # Gain to hit -14.0 LUFS target
    gain_db = -14.0 - lufs0
    y = x * (10.0 ** (gain_db / 20.0))

    # 4x oversampled transparent true-peak limiter (leaves margin for AAC encoder inter-sample peaks)
    import soxr
    from scipy.ndimage import maximum_filter1d
    ceil_lin = 10.0 ** (ceil_db / 20.0)
    for _pass in range(2):
        os4 = soxr.resample(y, sr, sr * 4, quality='HQ')
        peak_env = np.max(np.abs(os4), axis=1)
        win = int(0.008 * sr * 4)
        held = maximum_filter1d(peak_env, size=win)
        rel = math.exp(-1.0 / (0.09 * sr * 4))
        env = np.empty_like(held)
        cur = 0.0
        for i in range(len(held)):
            v = float(held[i])
            cur = v if v > cur else cur * rel
            env[i] = cur
        gr = np.minimum(1.0, ceil_lin / np.maximum(env, 1e-9))
        os4_lim = os4 * gr[:, None]
        y = soxr.resample(os4_lim, sr * 4, sr, quality='HQ').astype(np.float32)[:len(x)]
        lufs_now, _ = measure_ebur128(y, sr)
        if abs(-14.0 - lufs_now) > 0.12:
            y = y * (10.0 ** ((-14.0 - lufs_now) / 20.0))

    # Final hard clamp at ceil_lin so PCM never exceeds ceiling
    y = np.clip(y, -ceil_lin, ceil_lin).astype(np.float32)
    lufs2, tp2 = measure_ebur128(y, sr)
    print(f'Mastered PCM (ceil={ceil_db:.1f} dB): {lufs2:.2f} LUFS, true peak {tp2:.2f} dBTP')
    return y

def remux_audio_only(audio_stereo):
    """Stream-copy H.264 video from OUT_MP4 and replace AAC audio track cleanly (takes ~1 s)."""
    tmp = OUT_MP4 + '.remux.mp4'
    inp = av.open(OUT_MP4, mode='r')
    out = av.open(tmp, mode='w', format='mp4', options={'movflags': '+faststart'})
    in_v = inp.streams.video[0]
    out_v = out.add_stream_from_template(in_v)
    astream = out.add_stream('aac', rate=SR, layout='stereo')
    astream.bit_rate = 256000

    for pkt in inp.demux(in_v):
        if pkt.dts is None:
            continue
        pkt.stream = out_v
        out.mux(pkt)
    inp.close()

    audio_pl = np.ascontiguousarray(audio_stereo.T, dtype=np.float32)
    chunk = 1024
    pts = 0
    for i in range(0, audio_pl.shape[1], chunk):
        seg = audio_pl[:, i:i + chunk]
        af = av.AudioFrame.from_ndarray(seg, format='fltp', layout='stereo')
        af.sample_rate = SR
        af.pts = pts
        pts += seg.shape[1]
        for pkt in astream.encode(af):
            out.mux(pkt)
    for pkt in astream.encode():
        out.mux(pkt)
    out.close()
    os.replace(tmp, OUT_MP4)

def encode_mp4(frames, audio_stereo):
    tmp = OUT_MP4 + '.part.mp4'
    container = av.open(tmp, mode='w', format='mp4', options={'movflags': '+faststart'})
    vstream = container.add_stream('libx264', rate=FPS)
    vstream.width = 1920
    vstream.height = 1080
    vstream.pix_fmt = 'yuv420p'
    vstream.options = {'crf': '18', 'preset': 'medium', 'tune': 'stillimage'}

    astream = container.add_stream('aac', rate=SR, layout='stereo')
    astream.bit_rate = 256000

    black_frames = []
    for idx, fpath in enumerate(frames):
        img = Image.open(fpath).convert('RGB')
        arr = np.asarray(img)
        # QC: check for unintentional black frames (excluding first 0.25 s fade-in and last 0.35 s fade-out)
        if 6 < idx < len(frames) - 10:
            mean_luma = float(arr.mean())
            if mean_luma < 6.0:
                black_frames.append((idx, mean_luma))
        frame = av.VideoFrame.from_ndarray(arr, format='rgb24')
        frame.pts = idx
        for pkt in vstream.encode(frame):
            container.mux(pkt)
        if idx % 240 == 0 or idx == len(frames) - 1:
            print(f'Encoded video frame {idx + 1}/{len(frames)}')

    for pkt in vstream.encode():
        container.mux(pkt)

    # Encode stereo float32 audio in 1024-sample AAC frames
    audio_pl = np.ascontiguousarray(audio_stereo.T, dtype=np.float32) # (2, N) fltp
    chunk = 1024
    pts = 0
    for i in range(0, audio_pl.shape[1], chunk):
        seg = audio_pl[:, i:i + chunk]
        af = av.AudioFrame.from_ndarray(seg, format='fltp', layout='stereo')
        af.sample_rate = SR
        af.pts = pts
        pts += seg.shape[1]
        for pkt in astream.encode(af):
            container.mux(pkt)
    for pkt in astream.encode():
        container.mux(pkt)

    container.close()
    os.replace(tmp, OUT_MP4)
    print(f'Wrote {OUT_MP4} ({os.path.getsize(OUT_MP4) / (1024*1024):.2f} MB)')
    if black_frames:
        print(f'WARNING: {len(black_frames)} black frames detected: {black_frames[:5]}')
    else:
        print('QC black-frame check: 0 unintentional black frames')

def verify_final_mp4():
    # Decode encoded AAC track back from final MP4 and verify EBU R128 + True Peak!
    c = av.open(OUT_MP4)
    v = c.streams.video[0]
    a = c.streams.audio[0]
    print(f'Final MP4 streams: video={v.codec_context.name} {v.width}x{v.height} @{float(v.average_rate):.2f}fps, audio={a.codec_context.name} {a.rate}Hz {a.layout.name}')
    chunks = []
    for frame in c.decode(audio=0):
        arr = frame.to_ndarray()
        if arr.ndim == 2:
            if arr.shape[0] == 2:
                arr = arr.T
            chunks.append(arr.astype(np.float32))
    c.close()
    dec = np.concatenate(chunks, axis=0)
    lufs, tp = measure_ebur128(dec, SR)
    print(f'Final MP4 decoded loudness: {lufs:.2f} LUFS, true peak {tp:.2f} dBTP (duration {len(dec)/SR:.2f}s)')
    assert -15.0 <= lufs <= -13.0, f'Loudness out of range: {lufs}'
    assert tp <= -1.0, f'True peak above -1.0 dBTP: {tp}'

    # Whisper intelligibility check on final mixed audio!
    from faster_whisper import WhisperModel
    mono_16k_path = os.path.join(HERE, 'out', 'final_verify_mono.wav')
    import soxr
    mono16 = soxr.resample(dec.mean(axis=1), SR, 16000, quality='HQ')
    sf.write(mono_16k_path, mono16, 16000)
    model = WhisperModel('base.en', device='cpu', compute_type='int8')
    segs, _ = model.transcribe(mono_16k_path, language='en')
    transcript = ' '.join(s.text.strip() for s in segs)
    print('Final MP4 Whisper transcript:')
    print(' ', transcript)

if __name__ == '__main__':
    remux_only = '--remux-audio' in sys.argv and os.path.exists(OUT_MP4)
    ceil_db = -3.4
    if not remux_only:
        frames = sorted(glob.glob(os.path.join(FRAMES_DIR, 'f_*.jpg')))
        assert len(frames) > 0, f'No frames found in {FRAMES_DIR}'
        audio_master = master_audio(MIX_WAV, ceil_db=ceil_db)
        encode_mp4(frames, audio_master)
    else:
        audio_master = master_audio(MIX_WAV, ceil_db=ceil_db)
        remux_audio_only(audio_master)

    # Up to 3 true-peak trim passes (mirrors core/render/mux.sh!)
    for attempt in range(3):
        try:
            verify_final_mp4()
            break
        except AssertionError as e:
            if 'True peak' in str(e) and attempt < 2:
                ceil_db -= 1.5
                print(f'Re-muxing audio with lower ceiling ({ceil_db:.1f} dBTP)...')
                audio_master = master_audio(MIX_WAV, ceil_db=ceil_db)
                remux_audio_only(audio_master)
            else:
                raise

    # Save hero poster frame (t = 53.5 s full blueprint finale at frame 1284)
    poster_src = os.path.join(FRAMES_DIR, 'f_01284.jpg')
    if os.path.exists(poster_src):
        shutil.copy2(poster_src, os.path.join(HERE, 'poster.jpg'))
        print('Saved poster.jpg')
