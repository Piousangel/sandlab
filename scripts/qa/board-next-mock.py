"""
카드 #297(D-1209-01) — 다음 렌더 후보 2안의 오프라인 시안·측정. src 변경 0(prepro 관문: 시안 채점 통과 전 코드 금지).

  pnpm run build:prod && npx tsx scripts/qa/owner-packet-frames.mts --out <dir>   # 현행 1-3 Run 프레임 + 배경 마스크
  python3 scripts/qa/board-next-mock.py <dir> <outdir>

입력: <dir>/frame-a-current.png(390 dpr2 보드 640×960), <dir>/frame-c-diff-mask.png(흰색 = 배경 픽셀).
출력: <outdir>/mock-now.png · mock-a-water.png · mock-b-bgc.png · mock-side.png, report.json.
픽셀 분류는 색으로 한다(배경 = 마스크, 물 = 파랑, 흙 = 주황, 돌·벽 = 저채도 청회색). 실제 렌더 구현은 slice 카드에서 플래그 뒤로.
"""
import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image

src, outdir = Path(sys.argv[1]), Path(sys.argv[2])
outdir.mkdir(parents=True, exist_ok=True)
img = np.asarray(Image.open(src / 'frame-a-current.png').convert('RGB')).astype(np.float64)
bgmask = np.asarray(Image.open(src / 'frame-c-diff-mask.png').convert('L')) > 127
H, W, _ = img.shape
S = W // 160  # 셀당 기기 픽셀


# ---------- 색 공간 ----------
def lin(c):
    c = c / 255.0
    return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)


def enc(v):
    v = np.clip(v, 0, 1)
    return np.round(np.where(v <= 0.0031308, v * 12.92, 1.055 * v ** (1 / 2.4) - 0.055) * 255)


M_RGB2XYZ = np.array([[0.4124, 0.3576, 0.1805], [0.2126, 0.7152, 0.0722], [0.0193, 0.1192, 0.9505]])
WP = np.array([0.95047, 1.0, 1.08883])


def rgb2lab(rgb):
    xyz = lin(rgb) @ M_RGB2XYZ.T / WP
    f = np.where(xyz > 216 / 24389, np.cbrt(xyz), (24389 / 27 * xyz + 16) / 116)
    return np.stack([116 * f[..., 1] - 16, 500 * (f[..., 0] - f[..., 1]), 200 * (f[..., 1] - f[..., 2])], -1)


def lab2rgb(lab):
    fy = (lab[..., 0] + 16) / 116
    fx, fz = fy + lab[..., 1] / 500, fy - lab[..., 2] / 200
    inv = lambda f: np.where(f ** 3 > 216 / 24389, f ** 3, (116 * f - 16) / (24389 / 27))
    xyz = np.stack([inv(fx), inv(fy), inv(fz)], -1) * WP
    return enc(xyz @ np.linalg.inv(M_RGB2XYZ).T)


def de2000(l1, l2):
    L1, a1, b1 = l1[..., 0], l1[..., 1], l1[..., 2]
    L2, a2, b2 = l2[..., 0], l2[..., 1], l2[..., 2]
    C1, C2 = np.hypot(a1, b1), np.hypot(a2, b2)
    Cm = (C1 + C2) / 2
    G = 0.5 * (1 - np.sqrt(Cm ** 7 / (Cm ** 7 + 25 ** 7)))
    a1p, a2p = a1 * (1 + G), a2 * (1 + G)
    C1p, C2p = np.hypot(a1p, b1), np.hypot(a2p, b2)
    h1p, h2p = np.degrees(np.arctan2(b1, a1p)) % 360, np.degrees(np.arctan2(b2, a2p)) % 360
    dLp, dCp = L2 - L1, C2p - C1p
    dh = h2p - h1p
    dh = np.where(dh > 180, dh - 360, np.where(dh < -180, dh + 360, dh))
    dHp = 2 * np.sqrt(C1p * C2p) * np.sin(np.radians(dh / 2))
    Lm, Cmp = (L1 + L2) / 2, (C1p + C2p) / 2
    hs = h1p + h2p
    hm = np.where(np.abs(h1p - h2p) > 180, (hs + 360) / 2, hs / 2)
    T = 1 - 0.17 * np.cos(np.radians(hm - 30)) + 0.24 * np.cos(np.radians(2 * hm)) + 0.32 * np.cos(np.radians(3 * hm + 6)) - 0.2 * np.cos(np.radians(4 * hm - 63))
    dT = 30 * np.exp(-(((hm - 275) / 25) ** 2))
    RC = 2 * np.sqrt(Cmp ** 7 / (Cmp ** 7 + 25 ** 7))
    SL = 1 + 0.015 * (Lm - 50) ** 2 / np.sqrt(20 + (Lm - 50) ** 2)
    SC, SH = 1 + 0.045 * Cmp, 1 + 0.015 * Cmp * T
    RT = -np.sin(np.radians(2 * dT)) * RC
    return np.sqrt((dLp / SL) ** 2 + (dCp / SC) ** 2 + (dHp / SH) ** 2 + RT * (dCp / SC) * (dHp / SH))


relY = lambda rgb: lin(rgb) @ np.array([0.2126, 0.7152, 0.0722])
wcag = lambda ya, yb: (np.maximum(ya, yb) + 0.05) / (np.minimum(ya, yb) + 0.05)
luma709 = lambda rgb: rgb @ np.array([0.2126, 0.7152, 0.0722])

# ---------- 분류 ----------
lab0 = rgb2lab(img)
r, g, b = img[..., 0], img[..., 1], img[..., 2]
C0 = np.hypot(lab0[..., 1], lab0[..., 2])
water = (~bgmask) & (b > r + 50) & (b > g + 15)
dirt = (~bgmask) & (r > b + 60) & (g > b + 25) & (lab0[..., 0] > 55)
stone = (~bgmask) & ~water & ~dirt & (C0 < 22) & (lab0[..., 0] > 25) & (lab0[..., 0] < 72) & (b >= r - 4)
yy = np.arange(H)[:, None] * np.ones((1, W))
xx = np.ones((H, 1)) * np.arange(W)[None, :]
# 1-3 프레임: 위 상자(셀 행 < 46, 열 > 31) 물 = 고인 물, 그 밖 = 떨어지는 물
still = water & (yy < 46 * S) & (xx > 31 * S)
falling = water & ~still


def metrics(rgb, name):
    lab = rgb2lab(rgb)
    L, C = lab[..., 0], np.hypot(lab[..., 1], lab[..., 2])
    Y = relY(rgb)
    bgY = Y[bgmask]
    wallY = Y[stone]
    lum = luma709(rgb)
    med = lambda m: float(np.median(lum[m]))
    steps = sorted([('empty', med(bgmask)), ('wall', med(stone)), ('water', med(water)), ('dirt', med(dirt))], key=lambda t: t[1])
    st = [{'pair': f'{a[0]}<{b_[0]}', 'ratio': round(b_[1] / max(a[1], 1e-6), 2), 'delta': round(b_[1] - a[1], 1)} for a, b_ in zip(steps, steps[1:])]
    labS = np.median(lab[still], 0)
    labF = np.median(lab[falling], 0)
    # 고인 물 안 표면 흰빛 등 '물 안 색 퍼짐' — 물 픽셀 L* p10~p90
    return {
        'name': name,
        'boardL_lt20': round(float((L < 20).mean()), 3),
        'boardC_ge20': round(float((C >= 20).mean()), 3),
        'bgL_median': round(float(np.median(L[bgmask])), 1),
        'bgL_p99': round(float(np.percentile(L[bgmask], 99)), 1),
        'bgC_median': round(float(np.median(C[bgmask])), 1),
        'wallL_median': round(float(np.median(L[stone])), 1),
        # 프레임 대리값: 돌·벽 픽셀 휘도 중앙값 vs 배경 p99(가장 밝은 배경). 단위 테스트(board-v2 '3:1')는 팔레트 8단 전부를 잰다
        'wall_median_vs_bg_p99_wcag': round(float(wcag(np.median(wallY), np.percentile(bgY, 99))), 2),
        'luma_steps': st,
        'luma_steps_ok': all(s['ratio'] >= 1.25 and s['delta'] >= 30 for s in st),
        'water_still_vs_falling_dE2000_median': round(float(de2000(labS, labF)), 2),
        'waterL_p10_p90': [round(float(np.percentile(L[water], q)), 1) for q in (10, 90)],
        'water_hi_share': round(float((L[water] > np.median(L[falling]) + 8).mean()), 3),
    }


def shift_lab(lab, mask, Lfn=None, cgain=1.0, cmin=None):
    out = lab.copy()
    sub = out[mask]
    if Lfn is not None:
        sub[:, 0] = Lfn(sub[:, 0])
    a, bb = sub[:, 1], sub[:, 2]
    C = np.hypot(a, bb)
    k = np.full_like(C, cgain)
    if cmin is not None:
        k = np.maximum(k, cmin / np.maximum(C, 1e-6))
    sub[:, 1], sub[:, 2] = a * k, bb * k
    out[mask] = sub
    return out


# ---------- 안 ㉮ 물 문법 ----------
# 물 픽셀을 하나의 몸통색(색도 = 떨어지는 물 중앙값)으로 모으고 결(L* 편차)만 1/3로 남긴다. 고인 물 맨 윗 1 기기 px만 하이라이트(L* +14).
labA = lab0.copy()
body = np.median(lab0[falling], 0)
wsub = labA[water]
dev = wsub[:, 0] - np.median(lab0[water][:, 0])
# 몸통 L* = 지금 물 전체 중앙값(표면 흰빛을 걷어낸 만큼 몸통 휘도가 내려가 wall<물 단이 줄지 않게)
wsub[:, 0] = np.median(lab0[water][:, 0]) + np.clip(dev, -9, 9) / 3
wsub[:, 1], wsub[:, 2] = body[1], body[2]
labA[water] = wsub
top = still & ~np.vstack([np.zeros((1, W), bool), still[:-1]])  # 위가 물이 아닌 고인 물 픽셀 = 표면 1px
labA[top, 0] = np.minimum(labA[top, 0] + 14, 92)
labA[top, 1:] *= 0.7
imgA = lab2rgb(labA)
imgA[~water] = img[~water]

# ---------- 안 ㉯ 배경 + C(+흙판 채도) ----------
# 배경: L* 20~22로 좁히고(밝은 끝 상한 22 → 벽 3:1 계산의 분모), 색조 유지·C* ≥ 20. 벽(돌) L* +8로 3:1 복구,
# 휘도 4단 서열(이웃 비 ≥ 1.25·차 ≥ 30)을 지키려면 물 L* +10·흙 L* +8도 따라 올라가야 한다.
# 이 조합은 격자 탐색(배경 3밴드 × 벽 4 × 물 5 × 흙 3 = 180조합)에서 3:1과 4단을 함께 통과한 **유일한** 조합이다(#297 문서).
BG_LO, BG_HI = 20.0, 22.0
bgL = lab0[..., 0][bgmask]
lo, hi = np.percentile(bgL, 2), np.percentile(bgL, 99.5)
# 명도 폭이 2 L*뿐이라 지층 결이 사라진다 → 결을 채도로 옮긴다(C* 20 + 지금 명도 위치 × 12, 색조 유지)
labB = lab0.copy()
sub = labB[bgmask]
t = (np.clip(sub[:, 0], lo, hi) - lo) / (hi - lo)
sub[:, 0] = BG_LO + t * (BG_HI - BG_LO)
Cb = np.maximum(np.hypot(sub[:, 1], sub[:, 2]), 1e-6)
k = (20 + 12 * t) / Cb
sub[:, 1] *= k
sub[:, 2] *= k
labB[bgmask] = sub
labB = shift_lab(labB, stone, Lfn=lambda L: L + 8)
labB = shift_lab(labB, water, Lfn=lambda L: L + 10)
labB = shift_lab(labB, dirt, Lfn=lambda L: np.minimum(L + 8, 95), cgain=1.1)
imgB = lab2rgb(labB)
keep = ~(bgmask | stone | water | dirt)
imgB[keep] = img[keep]

rep = [metrics(img, 'now'), metrics(imgA, 'a_water_grammar'), metrics(imgB, 'b_bg_c')]
rep_px = {'size': f'{W}x{H}', 'share': {k: round(float(m.mean()), 3) for k, m in [('bg', bgmask), ('water', water), ('still', still), ('falling', falling), ('stone', stone), ('dirt', dirt)]}}
for name, arr in [('mock-now.png', img), ('mock-a-water.png', imgA), ('mock-b-bgc.png', imgB)]:
    Image.fromarray(arr.astype(np.uint8)).save(outdir / name)
side = np.concatenate([img, np.full((H, 12, 3), 255.0), imgA, np.full((H, 12, 3), 255.0), imgB], 1)
Image.fromarray(side.astype(np.uint8)).save(outdir / 'mock-side.png')
(outdir / 'report.json').write_text(json.dumps({'pixels': rep_px, 'variants': rep}, ensure_ascii=False, indent=2) + '\n')
print(json.dumps({'pixels': rep_px, 'variants': rep}, ensure_ascii=False, indent=1))
