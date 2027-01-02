#!/usr/bin/env python3
"""Tạo giọng đọc: đọc cách phát âm trong giong-doc.json, nhờ VOICEVOX đọc, gói thành audio/NN-mã.mp3 và js/data/am-thanh.js.

Cần: VOICEVOX Engine đang chạy (https://github.com/VOICEVOX/voicevox_engine, mặc định cổng 50021), ffmpeg, node.
Sửa hay thêm câu: sửa js/data/the.js, bo.js, thoai.js, thoai-bo.js hoặc de-hon.js, rồi sửa dòng cùng mã trong giong-doc.json. Cách ghi:
kana katakana, ' sau âm cuối cùng còn cao, / ngắt cụm, 、 nghỉ hơi, _ trước nguyên âm câm.

  python3 tools/giong-doc.py                # làm lại tất cả
  python3 tools/giong-doc.py --only 3,7     # chỉ các tầng 3 và 7 (mục lục của tầng khác giữ nguyên)
Tầng 16 tới 35 là lời thoại trong truyện: câu chính đọc có cảm xúc, ghi trong thoai-giong.json (vui, buon, gian, thuong; thêm nu là nữ nói).
  python3 tools/giong-doc.py --out /tmp/x   # ghi ra chỗ khác để nghe thử

Giọng: VOICEVOX:No.7, VOICEVOX:猫使アル, VOICEVOX:玄野武宏. Phải ghi nguồn khi phát hành.
Riêng No.7 chỉ cho cá nhân dùng phi thương mại; muốn bán app thì phải xin phép hoặc đổi giọng.
"""
import argparse
import array
import concurrent.futures
import hashlib
import io
import json
import math
import pathlib
import re
import subprocess
import tempfile
import urllib.parse
import urllib.request
import wave

HERE = pathlib.Path(__file__).resolve().parent
APP = HERE.parent
# Hai giọng nữ, mỗi người đọc loại câu mình tự nhiên nhất (chọn từ 35 giọng bằng điểm UTMOS): 猫使アル đọc từ, No.7 đọc cụm và câu.
AL, NO7, TAKE = 56, 30, 11
MOOD = {'thuong': TAKE, 'vui': 39, 'gian': 40, 'buon': 41}  # các kiểu nói của 玄野武宏
NO7_TALK = 29  # No.7 nói chuyện thường, cho lời thoại
SPEED = {AL: 0.91, NO7: 0.82, NO7_TALK: 0.82, TAKE: 0.86, 39: 0.82, 40: 0.83, 41: 0.95}  # đưa các giọng về cùng một nhịp nói, 7 tới 8 âm mỗi giây
SMALL = 'ャュョァィゥェォヮ'

args = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
args.add_argument('--engine', default='http://127.0.0.1:50021')
args.add_argument('--only', default='', help='các tầng cần làm lại, cách nhau bằng dấu phẩy')
args.add_argument('--out', default=str(APP), help='thư mục nhận audio/ và js/data/am-thanh.js')
args = args.parse_args()
opener = urllib.request.build_opener(urllib.request.ProxyHandler({}))


def post(path, params, body=None, raw=False):
    url = f'{args.engine}{path}?{urllib.parse.urlencode(params)}'
    req = urllib.request.Request(url, data=json.dumps(body).encode() if body is not None else b'', headers={'Content-Type': 'application/json'}, method='POST')
    with opener.open(req, timeout=120) as r:
        data = r.read()
    return data if raw else json.loads(data)


def app_data():
    """Đọc dữ liệu thẻ thẳng từ các module JS của app."""
    code = """
      import { CARDS, SETS, easyOf, floorsBy } from './js/cards.js';
      console.log(JSON.stringify({ cards: CARDS.map((c) => ({ ...c, easy: easyOf(c.n)?.jp })), sets: SETS, floors: floorsBy('mix') }));
    """
    return json.loads(subprocess.run(['node', '--input-type=module', '-e', code], cwd=APP, check=True, capture_output=True, text=True).stdout)


def count_moras(markup):
    """Số âm (mora) của một đoạn có furigana, để biết mỗi mảnh câu dài tới đâu."""
    k = re.sub(r'\{([^|}]*)\|([^}]*)\}', r'\2', markup).replace('OK', 'オーケー').replace('B', 'ビー').replace('A', 'エー')
    k = ''.join(chr(ord(c) + 0x60) if 'ぁ' <= c <= 'ゖ' else c for c in k)
    return sum(1 for c in re.sub(r'[^ァ-ヶー]', '', k) if c not in SMALL)


def pieces(cid, data):
    """Các mảnh của câu mà app tô sáng khi đọc; None nếu câu đọc liền."""
    kind, n = cid[0], int(re.match(r'[a-z](\d+)', cid)[1])
    if kind == 'b':
        return [t for _, t in data['sets'][n - 1]['combo']['sj']]
    c = data['cards'][n - 1]
    if kind == 's':
        return [t for _, t in c['sj']] if c['k'] == 'p' else c['ex'][0].split('*')
    if kind == 'a':
        return c['alt'][int(cid[-1])][0].split('*')
    if kind == 'd':
        return c['easy'].split('*')
    return None


moods = json.loads((HERE / 'thoai-giong.json').read_text(encoding='utf8'))


def text_of(cid, data):
    """Câu tiếng Nhật của một mã, còn nguyên furigana."""
    kind, n = cid[0], int(re.match(r'[a-z](\d+)', cid)[1])
    if kind in 'sabd':
        return ''.join(pieces(cid, data))
    c = data['cards'][n - 1]
    return c['jp'] if kind == 'h' else c['ant'][0] if kind == 'o' else c['col'][int(cid[-1])][0]


MEN = {'c178_1', 'c263_1', 'c296_1'}  # lời con trai mà trong câu không có chữ 僕


def voice(cid, data):
    """Thẻ nào cũng có cả giọng nam và giọng nữ: người này đọc từ thì người kia đọc câu, câu phụ thay nhau. Tai không quen một giọng.
    Riêng lời con trai (tự xưng 僕, hoặc có tên trong MEN) thì luôn để giọng nam đọc."""
    if cid in MEN or '僕' in text_of(cid, data):
        return TAKE
    kind, n = cid[0], int(re.match(r'[a-z](\d+)', cid)[1])
    if (mood := moods.get(str(n))) and kind in 'sh':  # lời thoại trong truyện
        woman = 'nu' in mood
        return (NO7_TALK if woman else MOOD[mood[0]]) if kind == 's' else (TAKE if woman else AL)
    turn = n + (int(cid[-1]) if '_' in cid else 0) + (kind == 's')
    return TAKE if turn % 2 == 0 else AL if kind in 'ho' else NO7


def speak(cid, reading, data):
    v = voice(cid, data)
    q = post('/audio_query', {'speaker': v, 'text': 'あ'})
    q['accent_phrases'] = post('/accent_phrases', {'speaker': v, 'text': reading, 'is_kana': 'true'})
    q.update(speedScale=SPEED[v], prePhonemeLength=0.06, postPhonemeLength=0.12, outputSamplingRate=24000, outputStereo=False)
    with wave.open(io.BytesIO(post('/synthesis', {'speaker': v}, q, raw=True))) as f:
        rate = f.getframerate()
        pcm = array.array('h', f.readframes(f.getnframes()))

    t, start, end = q['prePhonemeLength'], [], []
    for phrase in q['accent_phrases']:
        for m in phrase['moras']:
            start.append(t)
            t += (m['consonant_length'] or 0) + m['vowel_length']
            end.append(t)
        if phrase['pause_mora']:
            t += phrase['pause_mora']['vowel_length']
    marks, parts = None, pieces(cid, data)
    if parts is not None:
        sizes = [count_moras(p) for p in parts]
        if sum(sizes) != len(start):
            raise SystemExit(f'{cid}: giong-doc.json đọc {len(start)} âm nhưng câu trong app có {sum(sizes)} âm')
        marks, i = [], 0
        for size in sizes:
            marks.append([round(start[i] / SPEED[v] * 1000), round(end[i + size - 1] / SPEED[v] * 1000)] if size else 0)
            i += size

    # Đưa mọi câu về cùng độ to
    loud = [x for x in pcm if abs(x) > 327]
    gain = min(0.13 / math.sqrt(sum(x * x for x in loud) / len(loud)) * 32768, 0.97 * 32768 / max(abs(x) for x in pcm))
    out = array.array('h', (max(-32767, min(32767, int(x / 32768 * gain * 32767))) for x in pcm))
    with tempfile.NamedTemporaryFile(suffix='.mp3') as tmp:  # ghi ra file để ffmpeg quay lại điền khung Info ở đầu
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 's16le', '-ar', '24000', '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '40k', '-map_metadata', '-1', '-id3v2_version', '0', '-write_id3v1', '0', tmp.name], input=out.tobytes(), check=True)
        mp3 = pathlib.Path(tmp.name).read_bytes()
    return cid, round(len(pcm) / rate * 1000), marks, mp3


def floor_ids(floor, cards):
    ids = []
    for n in floor['cards']:
        c = cards[n - 1]
        ids += [f'h{n}', f's{n}']
        if c['k'] == 'p':
            ids += [f'a{n}_{i}' for i in range(len(c['alt']))]
        else:
            ids += [f'c{n}_{i}' for i in range(len(c['col']))] + ([f'o{n}'] if c.get('ant') else [])
        if c.get('easy'):
            ids.append(f'd{n}')
    return ids + [f"b{floor['combo']}"]


HEAD = """// Mục lục giọng đọc (file do tools/giong-doc.py tạo, đừng sửa tay).
// Mỗi tầng một file mp3 gồm nhiều câu nối nhau, cắt ra theo vị trí. Đuôi tên file là mã nội dung: đọc lại thì tên đổi theo.
export const PACKS = [%s];
// mã: [tầng, vị trí byte, số byte, độ dài ms, mốc]
// Mã: h = thẻ, s = câu chính, a = thay ruột, c = hay đi với, o = ngược lại, d = nói dễ hơn, b = câu ghép của bộ.
// Mốc: [bắt đầu, kết thúc] tính bằng ms của từng mảnh câu, 0 = mảnh chỉ có dấu câu. Với câu có *phần nhấn*, mảnh chia theo dấu *.
export const CLIPS = {
"""


def main():
    data = app_data()
    readings = json.loads((HERE / 'giong-doc.json').read_text(encoding='utf8'))
    only = {int(x) for x in args.only.split(',') if x}
    old = {}
    index = (APP / 'js/data/am-thanh.js').read_text(encoding='utf8')
    for line in index.splitlines():
        if m := re.match(r'  (\w+): \[(\d+),', line):
            old.setdefault(int(m[2]), []).append(line)
    packs = re.findall(r"'(\d\d-\w+)'", index)
    out = pathlib.Path(args.out)
    (out / 'audio').mkdir(parents=True, exist_ok=True)
    (out / 'js/data').mkdir(parents=True, exist_ok=True)
    lines = []
    for no, floor in enumerate(data['floors'], 1):
        if only and no not in only:
            lines += old.get(no, [])
            continue
        ids = floor_ids(floor, data['cards'])
        with concurrent.futures.ThreadPoolExecutor(4) as pool:
            clips = list(pool.map(lambda cid: speak(cid, readings[cid], data), ids))
        pack = b''
        for cid, ms, marks, mp3 in clips:
            tail = f', {json.dumps(marks)}' if marks else ''
            lines.append(f'  {cid}: [{no}, {len(pack)}, {len(mp3)}, {ms}{tail}],')
            pack += mp3
        name = f'{no:02}-{hashlib.sha256(pack).hexdigest()[:8]}'
        for f in (out / 'audio').glob(f'{no:02}-*.mp3'):
            f.unlink()  # bản đọc trước của tầng này
        (out / f'audio/{name}.mp3').write_bytes(pack)
        packs[no - 1:no] = [name]  # tầng mới thì nối vào cuối
        print(f'✓ tầng {no}: {len(ids)} câu, {len(pack) // 1024} KB', flush=True)
    (out / 'js/data/am-thanh.js').write_text(HEAD % ', '.join(f"'{x}'" for x in packs) + '\n'.join(lines) + '\n};\n', encoding='utf8')


if __name__ == '__main__':
    main()
